<?php

namespace App\Http\Controllers;

use App\Models\AlumniProfile;
use App\Models\MentorshipRequest;
use App\Notifications\SimpleAlertNotification;
use Illuminate\Http\Request;

class MentorshipRequestController extends Controller
{
    public function store(Request $request, AlumniProfile $alumniProfile)
    {
        $user = $request->user();

        if ($alumniProfile->verification_status !== 'verified' || $alumniProfile->is_hidden) {
            return back()->withErrors(['alumni' => 'This alumni profile is not available.']);
        }
        if ((int) $alumniProfile->user_id === (int) $user->id) {
            return back()->withErrors(['alumni' => 'You cannot send a mentorship request to yourself.']);
        }
        if (! $alumniProfile->mentorship_available) {
            return back()->withErrors(['alumni' => 'This alumnus is currently not accepting mentorship requests.']);
        }

        $validated = $request->validate([
            'message' => 'required|string|min:10|max:1000',
        ]);

        $alreadyPending = MentorshipRequest::where('alumni_profile_id', $alumniProfile->id)
            ->where('student_id', $user->id)
            ->whereIn('status', ['pending', 'accepted'])
            ->exists();

        if ($alreadyPending) {
            return back()->withErrors(['alumni' => 'You already have an active mentorship request with this alumnus.']);
        }

        MentorshipRequest::create([
            'alumni_profile_id' => $alumniProfile->id,
            'student_id' => $user->id,
            'message' => $validated['message'],
            'status' => 'pending',
        ]);

        $alumniProfile->user?->notify(new SimpleAlertNotification(
            'New Mentorship Request',
            "{$user->name} sent you a mentorship request.",
            '/alumni/profile',
        ));

        return back()->with('success', 'Mentorship request sent.');
    }

    public function accept(Request $request, MentorshipRequest $mentorshipRequest)
    {
        abort_unless((int) $mentorshipRequest->alumniProfile->user_id === (int) $request->user()->id, 403);

        if ($mentorshipRequest->status !== 'pending') {
            return back()->withErrors(['alumni' => 'Only pending requests can be accepted.']);
        }

        $validated = $request->validate([
            'response_note' => 'nullable|string|max:500',
        ]);

        $mentorshipRequest->update([
            'status' => 'accepted',
            'response_note' => $validated['response_note'] ?? null,
        ]);

        $mentorshipRequest->student?->notify(new SimpleAlertNotification(
            'Mentorship Request Accepted',
            "{$request->user()->name} accepted your mentorship request. Contact details are now visible.",
            "/alumni/{$mentorshipRequest->alumni_profile_id}",
        ));

        return back()->with('success', 'Mentorship request accepted.');
    }

    public function reject(Request $request, MentorshipRequest $mentorshipRequest)
    {
        abort_unless((int) $mentorshipRequest->alumniProfile->user_id === (int) $request->user()->id, 403);

        if ($mentorshipRequest->status !== 'pending') {
            return back()->withErrors(['alumni' => 'Only pending requests can be rejected.']);
        }

        $validated = $request->validate([
            'response_note' => 'nullable|string|max:500',
        ]);

        $mentorshipRequest->update([
            'status' => 'rejected',
            'response_note' => $validated['response_note'] ?? null,
        ]);

        $mentorshipRequest->student?->notify(new SimpleAlertNotification(
            'Mentorship Request Declined',
            "{$request->user()->name} declined your mentorship request.",
            '/alumni/profile',
        ));

        return back()->with('success', 'Mentorship request rejected.');
    }
}
