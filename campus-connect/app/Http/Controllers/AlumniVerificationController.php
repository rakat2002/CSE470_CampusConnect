<?php

namespace App\Http\Controllers;

use App\Models\AlumniProfile;
use App\Notifications\SimpleAlertNotification;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AlumniVerificationController extends Controller
{
    public function index()
    {
        $profiles = AlumniProfile::with('user:id,name,email,student_id,department')
            ->latest()
            ->get()
            ->map(fn (AlumniProfile $profile) => [
                'id' => $profile->id,
                'name' => $profile->user?->name,
                'email' => $profile->user?->email,
                'student_id' => $profile->user?->student_id,
                'department' => $profile->department,
                'graduation_year' => $profile->graduation_year,
                'batch' => $profile->batch,
                'company' => $profile->company,
                'job_title' => $profile->job_title,
                'industry' => $profile->industry,
                'location' => $profile->location,
                'verification_status' => $profile->verification_status,
                'rejection_reason' => $profile->rejection_reason,
                'is_hidden' => $profile->is_hidden,
                'created_at' => $profile->created_at?->toISOString(),
            ]);

        return Inertia::render('admin/alumni', [
            'profiles' => $profiles,
        ]);
    }

    public function verify(Request $request, AlumniProfile $alumniProfile)
    {
        $alumniProfile->update([
            'verification_status' => 'verified',
            'rejection_reason' => null,
            'verified_by' => $request->user()->id,
            'verified_at' => now(),
            'is_hidden' => false,
        ]);

        $alumniProfile->user?->notify(new SimpleAlertNotification(
            'Alumni Profile Verified',
            'Your alumni profile has been verified and is now listed in the Alumni Directory.',
            "/alumni/{$alumniProfile->id}",
        ));

        return back()->with('success', 'Alumni profile verified.');
    }

    public function reject(Request $request, AlumniProfile $alumniProfile)
    {
        $validated = $request->validate([
            'rejection_reason' => 'required|string|min:5|max:500',
        ]);

        $alumniProfile->update([
            'verification_status' => 'rejected',
            'rejection_reason' => $validated['rejection_reason'],
        ]);

        $alumniProfile->user?->notify(new SimpleAlertNotification(
            'Alumni Profile Needs Update',
            "Your alumni profile was rejected: {$validated['rejection_reason']}",
            '/alumni/profile',
        ));

        return back()->with('success', 'Alumni profile rejected.');
    }
}
