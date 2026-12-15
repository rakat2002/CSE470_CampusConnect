<?php

namespace App\Http\Controllers;

use App\Models\Donor;
use App\Models\Listing;
use App\Models\StudyBuddyPost;
use App\Models\LostFoundItem;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminController extends Controller
{
    // Admin dashboard
    public function index(): Response
    {
        // Pending Marketplace listings
        $listings = Listing::with('user:id,name,student_id,department')
            ->where('status', 'pending')
            ->oldest()
            ->get()
            ->map(function ($listing) {
                $listing->image_url = $listing->image
                    ? asset('storage/' . $listing->image)
                    : null;

                return $listing;
            });

        // Pending Study Buddy posts
        $studyBuddyPosts = StudyBuddyPost::with(
            'user:id,name,student_id,department'
        )
            ->where('status', 'pending')
            ->oldest()
            ->get();

        // Pending Lost & Found reports
        $lostFoundItems = LostFoundItem::with(
            'user:id,name,student_id,department'
        )
            ->where('status', 'pending')
            ->oldest()
            ->get()
            ->map(function ($item) {
                $item->image_url = $item->image
                    ? asset('storage/' . $item->image)
                    : null;

                return $item;
            });

        return Inertia::render('admin/dashboard', [
            'stats' => [
                'pendingListings' => Listing::where('status', 'pending')->count(),
                'pendingDonors' => Donor::where('approval_status', 'pending')->count(),
                'liveListings' => Listing::where('status', 'available')->count(),
                'approvedDonors' => Donor::where('approval_status', 'approved')->count(),
                'pendingStudyBuddyPosts' => StudyBuddyPost::where('status', 'pending')->count(),

                // Lost & Found statistics
                'pendingLostFoundItems' => LostFoundItem::where('status', 'pending')->count(),
            ],

            'listings' => $listings,

            'donors' => Donor::with('user:id,name,student_id,department')
                ->where('approval_status', 'pending')
                ->oldest()
                ->get(),

            'studyBuddyPosts' => $studyBuddyPosts,

            // Lost & Found reports only
            'lostFoundItems' => $lostFoundItems,
        ]);
    }

    // Approve marketplace listing
    public function approveListing(Listing $listing): RedirectResponse
    {
        abort_unless(
            $listing->status === 'pending',
            422,
            'Only pending listings can be approved.'
        );

        $listing->update([
            'status' => 'available',
            'rejection_reason' => null,
        ]);

        return back();
    }

    // Reject marketplace listing
    public function rejectListing(Request $request, Listing $listing): RedirectResponse
    {
        $data = $request->validate([
            'reason' => ['required', 'string', 'max:255'],
        ]);

        abort_unless(
            $listing->status === 'pending',
            422,
            'Only pending listings can be rejected.'
        );

        $listing->update([
            'status' => 'rejected',
            'rejection_reason' => $data['reason'],
        ]);

        return back();
    }

    // Approve blood donor
    public function approveDonor(Donor $donor): RedirectResponse
    {
        abort_unless(
            $donor->approval_status === 'pending',
            422,
            'Only pending donors can be approved.'
        );

        $donor->update([
            'approval_status' => 'approved',
            'rejection_reason' => null,
        ]);

        return back();
    }

    // Reject blood donor
    public function rejectDonor(Request $request, Donor $donor): RedirectResponse
    {
        $data = $request->validate([
            'reason' => ['required', 'string', 'max:255'],
        ]);

        abort_unless(
            $donor->approval_status === 'pending',
            422,
            'Only pending donors can be rejected.'
        );

        $donor->update([
            'approval_status' => 'rejected',
            'rejection_reason' => $data['reason'],
        ]);

        return back();
    }

    // Approve Study Buddy post
    public function approveStudyBuddyPost(
        StudyBuddyPost $studyBuddyPost
    ): RedirectResponse {
        abort_unless(
            $studyBuddyPost->status === 'pending',
            422,
            'Only pending Study Buddy posts can be approved.'
        );

        $studyBuddyPost->update([
            'status' => 'approved',
            'rejection_reason' => null,
        ]);

        return back();
    }

    // Reject Study Buddy post
    public function rejectStudyBuddyPost(
        Request $request,
        StudyBuddyPost $studyBuddyPost
    ): RedirectResponse {
        $data = $request->validate([
            'reason' => ['required', 'string', 'max:255'],
        ]);

        abort_unless(
            $studyBuddyPost->status === 'pending',
            422,
            'Only pending Study Buddy posts can be rejected.'
        );

        $studyBuddyPost->update([
            'status' => 'rejected',
            'rejection_reason' => $data['reason'],
        ]);

        return back();
    }

    // Approve Lost & Found report
    public function approveLostFoundItem(LostFoundItem $item): RedirectResponse
    {
        abort_unless($item->status === 'pending', 422);

        $item->update([
            'status' => 'approved',
            'rejection_reason' => null,
        ]);

        return back();
    }

    // Reject Lost & Found report
    public function rejectLostFoundItem(
        Request $request,
        LostFoundItem $item
    ): RedirectResponse {
        $data = $request->validate([
            'reason' => ['required', 'string', 'max:255'],
        ]);

        abort_unless($item->status === 'pending', 422);

        $item->update([
            'status' => 'rejected',
            'rejection_reason' => $data['reason'],
        ]);

        return back();
    }
}
