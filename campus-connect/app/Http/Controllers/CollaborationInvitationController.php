<?php

namespace App\Http\Controllers;

use App\Models\CollaborationInvitation;
use App\Models\CollaborationPost;
use App\Models\CollaborationRequest;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CollaborationInvitationController extends Controller
{
    // The post owner invites a student (by Student ID) to an open post
    public function store(Request $request, CollaborationPost $collaborationPost)
    {
        abort_if((int) $collaborationPost->user_id !== (int) $request->user()->id, 403);

        $validated = $request->validate([
            'student_id' => 'required|string|max:20',
        ]);

        if ($collaborationPost->status !== 'open') {
            return back()->withErrors(['collab' => 'You can only invite students to an open post.']);
        }

        $student = User::where('student_id', trim($validated['student_id']))->first();

        if (! $student) {
            return back()->withErrors(['collab' => 'No student found with this Student ID.']);
        }

        if ((int) $student->id === (int) $request->user()->id) {
            return back()->withErrors(['collab' => 'You cannot invite yourself.']);
        }

        $existingRequest = CollaborationRequest::where('collaboration_post_id', $collaborationPost->id)
            ->where('user_id', $student->id)
            ->first();

        if ($existingRequest?->status === 'accepted') {
            return back()->withErrors(['collab' => $student->name.' is already in your team.']);
        }

        if ($existingRequest?->status === 'pending') {
            return back()->withErrors(['collab' => $student->name.' has already asked to join. Accept their request instead.']);
        }

        $existingInvitation = CollaborationInvitation::where('collaboration_post_id', $collaborationPost->id)
            ->where('user_id', $student->id)
            ->first();

        if ($existingInvitation?->status === 'pending') {
            return back()->withErrors(['collab' => $student->name.' already has a pending invitation.']);
        }

        // A declined invitation can be sent again
        CollaborationInvitation::updateOrCreate(
            ['collaboration_post_id' => $collaborationPost->id, 'user_id' => $student->id],
            ['status' => 'pending'],
        );

        return back();
    }

    // The invited student accepts and becomes a team member
    public function accept(Request $request, CollaborationInvitation $collaborationInvitation)
    {
        abort_if((int) $collaborationInvitation->user_id !== (int) $request->user()->id, 403);

        // Lock the post so the team cannot grow past its limit
        $error = DB::transaction(function () use ($collaborationInvitation) {
            $post = CollaborationPost::lockForUpdate()->findOrFail($collaborationInvitation->collaboration_post_id);
            $invitation = CollaborationInvitation::lockForUpdate()->findOrFail($collaborationInvitation->id);

            if ($invitation->status !== 'pending') {
                return 'This invitation has already been answered.';
            }

            if ($post->status !== 'open' || $post->isFull()) {
                return 'This team is no longer taking new members.';
            }

            $invitation->update(['status' => 'accepted']);

            // Team membership is stored as an accepted request (one row per student per post).
            // If the student already sent a request, it is reused and keeps their message.
            $membership = CollaborationRequest::firstOrNew([
                'collaboration_post_id' => $post->id,
                'user_id' => $invitation->user_id,
            ]);

            if (! $membership->exists) {
                $membership->message = 'Joined by invitation';
            }

            $membership->status = 'accepted';
            $membership->save();

            $post->refreshStatus();

            return null;
        });

        return $error
            ? back()->withErrors(['collab' => $error])
            : to_route('collaboration.index', ['view' => 'mine']);
    }

    public function decline(Request $request, CollaborationInvitation $collaborationInvitation)
    {
        abort_if((int) $collaborationInvitation->user_id !== (int) $request->user()->id, 403);

        if ($collaborationInvitation->status !== 'pending') {
            return back()->withErrors(['collab' => 'This invitation has already been answered.']);
        }

        $collaborationInvitation->update(['status' => 'declined']);

        return back();
    }
}
