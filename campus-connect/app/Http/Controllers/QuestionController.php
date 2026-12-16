<?php

namespace App\Http\Controllers;

use App\Models\ContentReport;
use App\Models\Question;
use App\Models\Reply;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class QuestionController extends Controller
{
    // Browse and search questions
    public function index(Request $request)
    {
        $user = $request->user();
        $isAdmin = $user->isAdmin();
        $search = trim((string) $request->input('search', ''));
        $status = in_array($request->input('status'), ['open', 'answered'], true) ? $request->input('status') : '';

        $questions = Question::with('user:id,name')
            ->withCount(['replies' => fn ($q) => $q->where('is_hidden', false)])
            // Hidden questions: only the admin and the author can still see them
            ->when(! $isAdmin, function ($query) use ($user) {
                $query->where(fn ($q) => $q->where('is_hidden', false)->orWhere('user_id', $user->id));
            })
            ->when($search !== '', function ($query) use ($search) {
                $compact = str_replace(' ', '', $search);

                $query->where(function ($q) use ($search, $compact) {
                    $q->where('title', 'like', "%{$search}%")
                        ->orWhere('details', 'like', "%{$search}%")
                        ->orWhere('course_code', 'like', "%{$compact}%")
                        ->orWhere('topic', 'like', "%{$search}%");
                });
            })
            ->when($status !== '', fn ($query) => $query->where('status', $status))
            ->latest()
            ->latest('id')
            ->get()
            ->map(fn (Question $question) => [
                'id' => $question->id,
                'title' => $question->title,
                'course_code' => $question->course_code,
                'topic' => $question->topic,
                'status' => $question->status,
                'is_hidden' => $question->is_hidden,
                'replies_count' => $question->replies_count,
                'created_at' => $question->created_at?->toIso8601String(),
                'owner_name' => $question->user?->name,
                'is_mine' => (int) $question->user_id === (int) $user->id,
            ]);

        return inertia('ResourceHub/Questions', [
            'questions' => $questions,
            'filters' => ['search' => $search, 'status' => $status],
            'isAdmin' => $isAdmin,
            'reportCount' => $isAdmin ? ContentReport::pendingCount() : 0,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'details' => 'required|string|max:5000',
            'course_code' => 'required|string|max:20',
            'topic' => 'nullable|string|max:100',
        ]);

        $question = Question::create([
            'user_id' => $request->user()->id,
            'title' => $validated['title'],
            'details' => $validated['details'],
            'course_code' => strtoupper(str_replace(' ', '', $validated['course_code'])),
            'topic' => $validated['topic'] ?? null,
            'status' => 'open',
        ]);

        return to_route('questions.show', $question);
    }

    // One question with its replies
    public function show(Request $request, Question $question)
    {
        $user = $request->user();
        $userId = (int) $user->id;
        $isAdmin = $user->isAdmin();
        $isOwner = (int) $question->user_id === $userId;

        abort_if($question->is_hidden && ! $isOwner && ! $isAdmin, 404);

        $question->load([
            'user:id,name,department',
            'replies' => function ($q) use ($userId, $isAdmin) {
                // Hidden replies: only the admin and the reply author can see them
                if (! $isAdmin) {
                    $q->where(fn ($r) => $r->where('is_hidden', false)->orWhere('user_id', $userId));
                }
                // Accepted answer first, then oldest first
                $q->orderByDesc('is_accepted')->oldest()->oldest('id')->with('user:id,name,department');
            },
        ]);

        $hasAccepted = $question->replies->contains('is_accepted', true);

        return inertia('ResourceHub/QuestionShow', [
            'question' => [
                'id' => $question->id,
                'title' => $question->title,
                'details' => $question->details,
                'course_code' => $question->course_code,
                'topic' => $question->topic,
                'status' => $question->status,
                'is_hidden' => $question->is_hidden,
                'created_at' => $question->created_at?->toIso8601String(),
                'owner_name' => $question->user?->name,
                'owner_department' => $question->user?->department,
                'is_mine' => $isOwner,
            ],
            'replies' => $question->replies->map(fn (Reply $reply) => [
                'id' => $reply->id,
                'content' => $reply->content,
                'is_accepted' => $reply->is_accepted,
                'is_hidden' => $reply->is_hidden,
                'created_at' => $reply->created_at?->toIso8601String(),
                'author_name' => $reply->user?->name,
                'author_department' => $reply->user?->department,
                'is_mine' => (int) $reply->user_id === $userId,
                // Only the question creator, only once, never their own reply, never a hidden one
                'can_accept' => $isOwner && ! $hasAccepted && (int) $reply->user_id !== $userId && ! $reply->is_hidden,
            ])->values(),
            'isAdmin' => $isAdmin,
            'reportCount' => $isAdmin ? ContentReport::pendingCount() : 0,
        ]);
    }

    public function storeReply(Request $request, Question $question)
    {
        abort_if($question->is_hidden, 404);

        $validated = $request->validate([
            'content' => 'required|string|max:5000',
        ]);

        $question->replies()->create([
            'user_id' => $request->user()->id,
            'content' => $validated['content'],
        ]);

        return back();
    }

    // The question creator marks one reply as the accepted answer
    public function acceptReply(Request $request, Reply $reply)
    {
        $userId = (int) $request->user()->id;

        abort_if((int) $reply->question->user_id !== $userId, 403);

        if ((int) $reply->user_id === $userId) {
            return back()->withErrors(['hub' => 'You cannot accept your own reply.']);
        }

        if ($reply->is_hidden) {
            return back()->withErrors(['hub' => 'A hidden reply cannot be accepted.']);
        }

        // Lock the question so two quick clicks cannot accept two answers
        $error = DB::transaction(function () use ($reply) {
            $question = Question::lockForUpdate()->findOrFail($reply->question_id);

            if ($question->hasAcceptedAnswer()) {
                return 'This question already has an accepted answer.';
            }

            $reply->update(['is_accepted' => true]);
            $question->update(['status' => 'answered']);

            return null;
        });

        return $error ? back()->withErrors(['hub' => $error]) : back();
    }

    // Admin: hide or show again. Admins are also students, so not for their own question.
    public function toggleHidden(Request $request, Question $question)
    {
        abort_if(! $request->user()->isAdmin(), 403);

        if ((int) $question->user_id === (int) $request->user()->id) {
            return back()->withErrors(['hub' => 'This is your own question. Another admin must hide or restore it.']);
        }

        $question->update(['is_hidden' => ! $question->is_hidden]);

        return back();
    }

    public function toggleReplyHidden(Request $request, Reply $reply)
    {
        abort_if(! $request->user()->isAdmin(), 403);

        if ((int) $reply->user_id === (int) $request->user()->id) {
            return back()->withErrors(['hub' => 'This is your own reply. Another admin must hide or restore it.']);
        }

        // An accepted answer that gets hidden is no longer the answer, so the question opens again
        DB::transaction(function () use ($reply) {
            $hide = ! $reply->is_hidden;
            $reply->update(['is_hidden' => $hide] + ($hide && $reply->is_accepted ? ['is_accepted' => false] : []));

            if ($hide && ! $reply->question->hasAcceptedAnswer()) {
                $reply->question->update(['status' => 'open']);
            }
        });

        return back();
    }
}
