<?php

namespace App\Http\Controllers;

use App\Models\CollaborationInvitation;
use App\Models\CollaborationPost;
use App\Models\CollaborationRequest;
use App\Models\ContentReport;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class CollaborationPostController extends Controller
{
    // One page with three tabs: browse (default), mine, invitations
    public function index(Request $request)
    {
        $userId = (int) $request->user()->id;
        // An admin is also a student: same tabs, plus a Reports tab
        $isAdmin = $request->user()->isAdmin();
        $view = in_array($request->query('view'), ['mine', 'invitations'], true) ? $request->query('view') : 'browse';
        $filters = array_filter($request->only(['search', 'activity', 'department', 'sort']));

        return inertia('Collaboration/Index', [
            'view' => $view,
            'posts' => match ($view) {
                'browse' => $this->browsePosts($userId, $filters),
                'mine' => $this->myPosts($userId),
                default => [],
            },
            'myRequests' => $view === 'mine' ? $this->myRequests($userId) : [],
            'invitations' => $view === 'invitations' ? $this->myInvitations($userId) : [],
            'filters' => (object) $filters,
            'isAdmin' => $isAdmin,
            'counts' => [
                'reports' => $isAdmin ? ContentReport::where('reportable_type', CollaborationPost::class)->where('status', 'pending')->count() : 0,
                'invitations' => $this->pendingInvitationsQuery($userId)->count(),
                'pending_requests' => CollaborationRequest::where('status', 'pending')
                    ->whereHas('collaborationPost', fn ($q) => $q->where('user_id', $userId)->whereIn('status', ['open', 'full']))
                    ->count(),
            ],
            'activityTypes' => CollaborationPost::ACTIVITY_TYPES,
            'departments' => CollaborationPost::DEPARTMENTS,
            'sectionRequiredFor' => CollaborationPost::SECTION_REQUIRED_FOR,
            'maxTeammates' => CollaborationPost::MAX_TEAMMATES,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $this->validatedPost($request);

        $request->user()->collaborationPosts()->create($validated + ['status' => 'open']);

        return to_route('collaboration.index', ['view' => 'mine']);
    }

    // Edit an open or full post. Raising the team size reopens a full post.
    public function update(Request $request, CollaborationPost $collaborationPost)
    {
        abort_if((int) $collaborationPost->user_id !== (int) $request->user()->id, 403);

        if ($collaborationPost->isFinished()) {
            return back()->withErrors(['collab' => 'A closed post cannot be edited.']);
        }

        $validated = $this->validatedPost($request);

        if ($validated['teammates_needed'] < $collaborationPost->acceptedCount()) {
            return back()->withErrors([
                'teammates_needed' => 'The number cannot be less than your current team members ('.$collaborationPost->acceptedCount().').',
            ]);
        }

        $collaborationPost->update($validated);
        $collaborationPost->refreshStatus();

        return back();
    }

    // Close a post. Pending requests are rejected, because nobody can join a closed post.
    public function close(Request $request, CollaborationPost $collaborationPost)
    {
        abort_if((int) $collaborationPost->user_id !== (int) $request->user()->id, 403);

        if ($collaborationPost->isFinished()) {
            return back()->withErrors(['collab' => 'This post is already closed.']);
        }

        DB::transaction(function () use ($collaborationPost) {
            $collaborationPost->update(['status' => 'closed']);
            $collaborationPost->collaborationRequests()->where('status', 'pending')->update(['status' => 'rejected']);
        });

        return back();
    }

    public function sendRequest(Request $request, CollaborationPost $collaborationPost)
    {
        $userId = (int) $request->user()->id;

        $validated = $request->validate([
            'message' => 'nullable|string|max:500',
        ]);

        if ((int) $collaborationPost->user_id === $userId) {
            return back()->withErrors(['collab' => 'You cannot request to join your own post.']);
        }

        if ($collaborationPost->status !== 'open') {
            return back()->withErrors(['collab' => 'This post is not accepting requests.']);
        }

        $hasInvitation = CollaborationInvitation::where('collaboration_post_id', $collaborationPost->id)
            ->where('user_id', $userId)
            ->where('status', 'pending')
            ->exists();

        if ($hasInvitation) {
            return back()->withErrors(['collab' => 'You are already invited to this team. Accept the invitation in the Invitations tab.']);
        }

        $existing = CollaborationRequest::where('collaboration_post_id', $collaborationPost->id)
            ->where('user_id', $userId)
            ->first();

        // A cancelled request can be sent again. Any other request blocks a second one.
        if ($existing && $existing->status !== 'cancelled') {
            return back()->withErrors(['collab' => match ($existing->status) {
                'accepted' => 'You are already in this team.',
                'rejected' => 'The post owner has already rejected your request.',
                default => 'You have already requested to join this post.',
            }]);
        }

        CollaborationRequest::updateOrCreate(
            ['collaboration_post_id' => $collaborationPost->id, 'user_id' => $userId],
            ['message' => $validated['message'] ?? null, 'status' => 'pending'],
        );

        return back();
    }

    // The student who sent a request can cancel it while it is pending
    public function cancelRequest(Request $request, CollaborationRequest $collaborationRequest)
    {
        abort_if((int) $collaborationRequest->user_id !== (int) $request->user()->id, 403);

        if ($collaborationRequest->status !== 'pending') {
            return back()->withErrors(['collab' => 'Only pending requests can be cancelled.']);
        }

        $collaborationRequest->update(['status' => 'cancelled']);

        return back();
    }

    // The post owner accepts or rejects a join request
    public function updateRequestStatus(Request $request, CollaborationRequest $collaborationRequest)
    {
        abort_if((int) $collaborationRequest->collaborationPost->user_id !== (int) $request->user()->id, 403);

        $validated = $request->validate([
            'status' => 'required|in:accepted,rejected',
        ]);

        // Lock the post so two quick clicks cannot accept more members than needed
        $error = DB::transaction(function () use ($collaborationRequest, $validated) {
            $post = CollaborationPost::lockForUpdate()->findOrFail($collaborationRequest->collaboration_post_id);
            $joinRequest = CollaborationRequest::lockForUpdate()->findOrFail($collaborationRequest->id);

            if ($joinRequest->status !== 'pending') {
                return 'This request has already been answered.';
            }

            if ($post->isFinished()) {
                return 'This post is closed.';
            }

            if ($validated['status'] === 'accepted' && $post->isFull()) {
                return 'Your team is already full. Raise the number of teammates first.';
            }

            $joinRequest->update(['status' => $validated['status']]);

            if ($validated['status'] === 'accepted') {
                // A pending invitation for the same student is no longer needed
                CollaborationInvitation::where('collaboration_post_id', $post->id)
                    ->where('user_id', $joinRequest->user_id)
                    ->where('status', 'pending')
                    ->update(['status' => 'accepted']);
            }

            // Becomes Full automatically when the limit is reached
            $post->refreshStatus();

            return null;
        });

        return $error ? back()->withErrors(['collab' => $error]) : back();
    }

    // ===== Data for the page =====

    // Open posts that match the search and filters
    private function browsePosts(int $userId, array $filters): array
    {
        $query = CollaborationPost::with(['user:id,name,department', 'acceptedRequests.user:id,name,department'])
            ->where('status', 'open');

        if ($search = trim($filters['search'] ?? '')) {
            $query->where(function ($q) use ($search) {
                foreach (['title', 'required_skills', 'department', 'course_code'] as $column) {
                    $q->orWhere($column, 'like', "%{$search}%");
                }
            });
        }

        if (in_array($filters['activity'] ?? null, CollaborationPost::ACTIVITY_TYPES, true)) {
            $query->where('activity_type', $filters['activity']);
        }

        if (in_array($filters['department'] ?? null, CollaborationPost::DEPARTMENTS, true)) {
            $query->where('department', $filters['department']);
        }

        $direction = ($filters['sort'] ?? null) === 'oldest' ? 'asc' : 'desc';
        $posts = $query->orderBy('created_at', $direction)->orderBy('id', $direction)->get();

        $myRequests = CollaborationRequest::where('user_id', $userId)
            ->whereIn('collaboration_post_id', $posts->pluck('id'))
            ->get()
            ->keyBy('collaboration_post_id');

        $invitedTo = $this->pendingInvitationsQuery($userId)->pluck('collaboration_post_id')->map(fn ($id) => (int) $id)->all();

        return $posts->map(function (CollaborationPost $post) use ($userId, $myRequests, $invitedTo) {
            $myRequest = $myRequests->get($post->id);
            $isMine = (int) $post->user_id === $userId;
            $isInvited = in_array((int) $post->id, $invitedTo, true);

            return $this->postCard($post) + [
                'is_mine' => $isMine,
                'is_invited' => $isInvited,
                'my_request' => $myRequest && $myRequest->status !== 'cancelled'
                    ? ['id' => $myRequest->id, 'status' => $myRequest->status]
                    : null,
                'can_request' => ! $isMine && ! $isInvited && (! $myRequest || $myRequest->status === 'cancelled'),
            ];
        })->all();
    }

    // Posts I created and teams I joined, with contact details for team members
    private function myPosts(int $userId): array
    {
        $posts = CollaborationPost::with([
            'user:id,name,department,email',
            'acceptedRequests.user:id,name,department,email',
            'collaborationRequests' => fn ($q) => $q->whereIn('status', ['pending', 'rejected'])->with('user:id,name,student_id,department')->latest(),
            'invitations' => fn ($q) => $q->where('status', '!=', 'accepted')->with('user:id,name,student_id')->latest(),
        ])
            ->where(function ($q) use ($userId) {
                $q->where('user_id', $userId)
                    ->orWhereHas('acceptedRequests', fn ($r) => $r->where('user_id', $userId));
            })
            ->latest()
            ->latest('id')
            ->get();

        return $posts->map(function (CollaborationPost $post) use ($userId) {
            $isOwner = (int) $post->user_id === $userId;

            return $this->postCard($post, withEmail: true) + [
                'is_mine' => $isOwner,
                'owner_email' => $post->user?->email,
                // Only the owner sees join requests and invitations
                'requests' => $isOwner ? $post->collaborationRequests->map(fn ($r) => [
                    'id' => $r->id,
                    'status' => $r->status,
                    'message' => $r->message,
                    'name' => $r->user?->name,
                    'student_id' => $r->user?->student_id,
                    'department' => $r->user?->department,
                    'created_at' => $r->created_at?->toIso8601String(),
                ])->values()->all() : [],
                'invitations' => $isOwner ? $post->invitations->map(fn ($i) => [
                    'id' => $i->id,
                    'status' => $i->status,
                    'name' => $i->user?->name,
                    'student_id' => $i->user?->student_id,
                ])->values()->all() : [],
            ];
        })->all();
    }

    // Join requests I sent that are still waiting or were rejected
    private function myRequests(int $userId): array
    {
        return CollaborationRequest::with('collaborationPost.user:id,name')
            ->where('user_id', $userId)
            ->whereIn('status', ['pending', 'rejected'])
            ->latest()
            ->get()
            ->filter(fn ($r) => $r->collaborationPost && $r->collaborationPost->status !== 'removed')
            ->map(fn ($r) => [
                'id' => $r->id,
                'status' => $r->status,
                'message' => $r->message,
                'post_title' => $r->collaborationPost->title,
                'post_status' => $r->collaborationPost->status,
                'activity_type' => $r->collaborationPost->activity_type,
                'owner_name' => $r->collaborationPost->user?->name,
                'created_at' => $r->created_at?->toIso8601String(),
            ])
            ->values()
            ->all();
    }

    // Invitations I have not answered, for posts that are still open
    private function myInvitations(int $userId): array
    {
        return $this->pendingInvitationsQuery($userId)
            ->with(['collaborationPost.user:id,name,department', 'collaborationPost.acceptedRequests.user:id,name,department'])
            ->latest()
            ->get()
            ->map(fn (CollaborationInvitation $invitation) => [
                'id' => $invitation->id,
                'created_at' => $invitation->created_at?->toIso8601String(),
                'post' => $this->postCard($invitation->collaborationPost),
            ])
            ->all();
    }

    private function pendingInvitationsQuery(int $userId)
    {
        return CollaborationInvitation::where('user_id', $userId)
            ->where('status', 'pending')
            ->whereHas('collaborationPost', fn ($q) => $q->where('status', 'open'));
    }

    // The public details of a post. Emails are added only for the owner and team members.
    private function postCard(CollaborationPost $post, bool $withEmail = false): array
    {
        return [
            'id' => $post->id,
            'title' => $post->title,
            'description' => $post->description,
            'activity_type' => $post->activity_type,
            'required_skills' => $post->required_skills,
            'department' => $post->department,
            'course_code' => $post->course_code,
            'section' => $post->section,
            'teammates_needed' => $post->teammates_needed,
            'accepted_count' => $post->acceptedRequests->count(),
            'status' => $post->status,
            'created_at' => $post->created_at?->toIso8601String(),
            'owner_name' => $post->user?->name,
            'owner_department' => $post->user?->department,
            'members' => $post->acceptedRequests->map(fn ($member) => [
                'id' => $member->user_id,
                'name' => $member->user?->name,
                'department' => $member->user?->department,
                'email' => $withEmail ? $member->user?->email : null,
            ])->values()->all(),
        ];
    }


    // Validation shared by create and edit
    private function validatedPost(Request $request): array
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'required|string|max:2000',
            'activity_type' => ['required', Rule::in(CollaborationPost::ACTIVITY_TYPES)],
            'required_skills' => 'required|string|max:255',
            'department' => ['required', Rule::in(CollaborationPost::DEPARTMENTS)],
            'course_code' => 'nullable|string|max:20',
            'section' => ['nullable', 'string', 'max:10', Rule::requiredIf(in_array($request->input('activity_type'), CollaborationPost::SECTION_REQUIRED_FOR, true))],
            'teammates_needed' => 'required|integer|min:1|max:'.CollaborationPost::MAX_TEAMMATES,
        ]);

        // "cse 470" and "CSE470" are the same course
        $validated['course_code'] = filled($validated['course_code'] ?? null)
            ? strtoupper(str_replace(' ', '', $validated['course_code']))
            : null;

        // Section only matters for Assignment and Course Project posts
        if (! in_array($validated['activity_type'], CollaborationPost::SECTION_REQUIRED_FOR, true)) {
            $validated['section'] = null;
        }

        return $validated;
    }
}
