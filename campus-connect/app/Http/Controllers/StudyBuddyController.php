<?php

namespace App\Http\Controllers;

use App\Models\StudyBuddyConnection;
use App\Models\StudyBuddyPost;
use App\Models\StudyBuddyRequest;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class StudyBuddyController extends Controller
{
    /**
     * Study Buddy dashboard.
     */
    public function index()
    {
        /** @var User $user */
        $user = Auth::user();

        // Only approved posts from other students appear in Discover.
        $posts = StudyBuddyPost::with(
            'user:id,name,student_id,department,profile_picture'
        )
            ->where('status', 'approved')
            ->whereHas('user', function ($query) {
                $query->where('role', 'student');
            })
            ->where('user_id', '!=', $user->id)
            ->latest()
            ->get();

        // The current student's own posts, including pending and rejected.
        $myPosts = StudyBuddyPost::where('user_id', $user->id)
            ->latest()
            ->get();

        // Incoming and outgoing requests.
        $requests = StudyBuddyRequest::with([
            'post:id,user_id,title,course',
            'sender:id,name,student_id,department,profile_picture',
            'receiver:id,name,student_id,department,profile_picture',
        ])
            ->where(function ($query) use ($user) {
                $query->where('sender_id', $user->id)
                    ->orWhere('receiver_id', $user->id);
            })
            ->latest()
            ->get();

        // Existing connections are retained for private chat.
        $connections = StudyBuddyConnection::with([
            'userOne:id,name,student_id,department,profile_picture',
            'userTwo:id,name,student_id,department,profile_picture',
        ])
            ->where(function ($query) use ($user) {
                $query->where('user_one_id', $user->id)
                    ->orWhere('user_two_id', $user->id);
            })
            ->latest()
            ->get();

        return Inertia::render('StudyBuddy/index', [
            'posts' => $posts,
            'myPosts' => $myPosts,
            'requests' => $requests,
            'connections' => $connections,
            'currentUserId' => $user->id,
        ]);
    }

    /**
     * Create a new Study Buddy post.
     */
    public function storePost(Request $request)
    {
        /** @var User $user */
        $user = Auth::user();

        abort_unless($user->role === 'student', 403);

        $validated = $request->validate([
            'title' => 'required|string|max:150',
            'course' => 'required|string|max:80',
            'description' => 'required|string|max:2000',
            'partner_type' => 'required|in:one_to_one,group',
            'study_preference' => 'required|in:online,in_person,flexible',
            'availability' => 'nullable|string|max:150',
            'partners_needed' => 'required|integer|min:1|max:10',
        ]);

        $user->studyBuddyPosts()->create([
            ...$validated,
            'status' => 'pending',
            'rejection_reason' => null,
        ]);

        return redirect()
            ->route('study-buddy.index')
            ->with('success', 'Your post has been submitted for admin approval.');
    }

    /**
     * Update an existing post.
     * Every edited post must be approved again.
     */
    public function updatePost(
        Request $request,
        StudyBuddyPost $studyBuddyPost
    ) {
        /** @var User $user */
        $user = Auth::user();

        abort_unless($studyBuddyPost->user_id === $user->id, 403);

        $validated = $request->validate([
            'title' => 'required|string|max:150',
            'course' => 'required|string|max:80',
            'description' => 'required|string|max:2000',
            'partner_type' => 'required|in:one_to_one,group',
            'study_preference' => 'required|in:online,in_person,flexible',
            'availability' => 'nullable|string|max:150',
            'partners_needed' => 'required|integer|min:1|max:10',
        ]);

        $studyBuddyPost->update([
            ...$validated,
            'status' => 'pending',
            'rejection_reason' => null,
        ]);

        return redirect()
            ->route('study-buddy.index')
            ->with('success', 'Your updated post has been submitted for approval.');
    }

    /**
     * Delete one of the current student's posts.
     */
    public function destroyPost(StudyBuddyPost $studyBuddyPost)
    {
        abort_unless($studyBuddyPost->user_id === Auth::id(), 403);

        $studyBuddyPost->delete();

        return redirect()
            ->route('study-buddy.index')
            ->with('success', 'Your Study Buddy post has been deleted.');
    }

    /**
     * Send a request for a specific approved post.
     */
    public function sendRequest(
        Request $request,
        StudyBuddyPost $studyBuddyPost
    ) {
        /** @var User $sender */
        $sender = Auth::user();

        abort_unless($sender->role === 'student', 403);

        if ($studyBuddyPost->status !== 'approved') {
            abort(404);
        }

        $receiver = $studyBuddyPost->user;

        if (!$receiver || $receiver->role !== 'student') {
            abort(404);
        }

        if ($sender->id === $receiver->id) {
            throw ValidationException::withMessages([
                'request' => 'You cannot send a request to your own post.',
            ]);
        }

        $validated = $request->validate([
            'message' => 'nullable|string|max:300',
        ]);

        $firstUser = min($sender->id, $receiver->id);
        $secondUser = max($sender->id, $receiver->id);

        $connectionExists = StudyBuddyConnection::where([
            ['user_one_id', $firstUser],
            ['user_two_id', $secondUser],
        ])->exists();

        if ($connectionExists) {
            throw ValidationException::withMessages([
                'request' => 'You are already connected with this student.',
            ]);
        }

        // Prevent duplicate pending requests between the same two students.
        $pendingExists = StudyBuddyRequest::where('status', 'pending')
            ->where(function ($query) use ($sender, $receiver) {
                $query->where(function ($q) use ($sender, $receiver) {
                    $q->where('sender_id', $sender->id)
                        ->where('receiver_id', $receiver->id);
                })->orWhere(function ($q) use ($sender, $receiver) {
                    $q->where('sender_id', $receiver->id)
                        ->where('receiver_id', $sender->id);
                });
            })
            ->exists();

        if ($pendingExists) {
            throw ValidationException::withMessages([
                'request' => 'A pending request already exists between you.',
            ]);
        }

        StudyBuddyRequest::create([
            'study_buddy_post_id' => $studyBuddyPost->id,
            'sender_id' => $sender->id,
            'receiver_id' => $receiver->id,
            'status' => 'pending',
            'message' => $validated['message'] ?? null,
        ]);

        return redirect()
            ->route('study-buddy.index')
            ->with('success', 'Study Buddy request sent successfully!');
    }

    /**
     * Accept or reject an incoming request.
     */
    public function updateRequestStatus(
        Request $request,
        StudyBuddyRequest $studyBuddyRequest
    ) {
        /** @var User $user */
        $user = Auth::user();

        abort_unless(
            $studyBuddyRequest->receiver_id === $user->id,
            403
        );

        $validated = $request->validate([
            'status' => 'required|in:accepted,rejected',
        ]);

        DB::transaction(function () use (
            $studyBuddyRequest,
            $validated,
            $user
        ) {
            $lockedRequest = StudyBuddyRequest::whereKey(
                $studyBuddyRequest->id
            )->lockForUpdate()->firstOrFail();

            abort_unless($lockedRequest->receiver_id === $user->id, 403);

            if ($lockedRequest->status !== 'pending') {
                throw ValidationException::withMessages([
                    'request' => 'This request has already been processed.',
                ]);
            }

            $lockedRequest->update([
                'status' => $validated['status'],
            ]);

            if ($validated['status'] === 'accepted') {
                $firstUser = min(
                    $lockedRequest->sender_id,
                    $lockedRequest->receiver_id
                );

                $secondUser = max(
                    $lockedRequest->sender_id,
                    $lockedRequest->receiver_id
                );

                StudyBuddyConnection::firstOrCreate([
                    'user_one_id' => $firstUser,
                    'user_two_id' => $secondUser,
                ]);
            }
        });

        $message = $validated['status'] === 'accepted'
            ? 'Study Buddy request accepted!'
            : 'Study Buddy request rejected.';

        return redirect()
            ->route('study-buddy.index')
            ->with('success', $message);
    }

    /**
     * Cancel an outgoing pending request.
     */
    public function cancelRequest(StudyBuddyRequest $studyBuddyRequest)
    {
        abort_unless(
            $studyBuddyRequest->sender_id === Auth::id(),
            403
        );

        abort_unless(
            $studyBuddyRequest->status === 'pending',
            403
        );

        $studyBuddyRequest->delete();

        return redirect()
            ->route('study-buddy.index')
            ->with('success', 'Study Buddy request cancelled.');
    }
}
