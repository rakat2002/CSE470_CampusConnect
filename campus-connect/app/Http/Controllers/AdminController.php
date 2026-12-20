<?php

namespace App\Http\Controllers;

use App\Models\Donor;
use App\Models\Event;
use App\Models\EventReport;
use App\Models\Listing;
use App\Models\StudyBuddyPost;
use App\Models\Feedback;
use App\Models\FeedbackReport;
use App\Models\FeedbackCategory;
use App\Models\FeedbackTarget;
use App\Models\LostFoundItem;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Illuminate\Support\Facades\DB;

class AdminController extends Controller
{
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

        // Reported Feedback
        $reportedFeedback = FeedbackReport::with([
            'feedback.user:id,name',
            'user:id,name',
        ])
            ->whereHas('feedback', function ($query) {
                $query->where('status', 'visible');
            })
            ->latest()
            ->get();

        $visibleFeedback = Feedback::where('status', 'visible');

        // Feedback trends (SQLite + MySQL compatible)
        $monthExpr = \Illuminate\Support\Facades\DB::getDriverName() === 'sqlite'
            ? "strftime('%Y-%m', created_at)"
            : "DATE_FORMAT(created_at, '%Y-%m')";

        $feedbackTrends = Feedback::where('status', 'visible')
            ->selectRaw("{$monthExpr} as month")
            ->selectRaw('COUNT(*) as total')
            ->selectRaw('ROUND(AVG(rating), 1) as average_rating')
            ->groupBy('month')
            ->orderBy('month')
            ->get();

        // Feedback ratings by category
        $categoryRatings = Feedback::where('status', 'visible')
            ->select('category')
            ->selectRaw('COUNT(*) as total')
            ->selectRaw('ROUND(AVG(rating), 1) as average_rating')
            ->groupBy('category')
            ->orderBy('category')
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
                'reportedFeedback' => $reportedFeedback->count(),
                'averageRating' => round($visibleFeedback->avg('rating') ?? 0, 1),

                // Lost & Found statistics
                'pendingLostFoundItems' => LostFoundItem::where('status', 'pending')->count(),

                // Campus Events statistics
                'pendingEvents' => Event::where('status', 'pending')->count(),
                'pendingEventReports' => EventReport::where('status', 'pending')->count(),
            ],

            'listings' => $listings,

            'donors' => Donor::with('user:id,name,student_id,department')
                ->where('approval_status', 'pending')
                ->oldest()
                ->get(),

            'studyBuddyPosts' => $studyBuddyPosts,

            // Feedback data
            'reportedFeedback' => $reportedFeedback,

            'feedbackCategories' => FeedbackCategory::with('targets')
                ->orderBy('name')
                ->get(),

            'feedbackTargets' => FeedbackTarget::orderBy('category')
                ->orderBy('name')
                ->get(),

            'feedbackTrends' => $feedbackTrends,

            'categoryRatings' => $categoryRatings,

            // Lost & Found reports
            'lostFoundItems' => $lostFoundItems,
        ]);
    }

    public function approveListing(Listing $listing): RedirectResponse
    {
        abort_unless($listing->status === 'pending', 422);
        $listing->update(['status' => 'available', 'rejection_reason' => null]);
        return back();
    }

    public function rejectListing(Request $request, Listing $listing): RedirectResponse
    {
        $data = $request->validate([
            'reason' => ['required', 'string', 'max:255'],
        ]);

        abort_unless($listing->status === 'pending', 422);
        $listing->update([
            'status' => 'rejected',
            'rejection_reason' => $data['reason'],
        ]);

        return back();
    }

    public function approveDonor(Donor $donor): RedirectResponse
    {
        abort_unless($donor->approval_status === 'pending', 422);
        $donor->update([
            'approval_status' => 'approved',
            'rejection_reason' => null,
        ]);

        return back();
    }

    public function rejectDonor(Request $request, Donor $donor): RedirectResponse
    {
        $data = $request->validate([
            'reason' => ['required', 'string', 'max:255'],
        ]);

        abort_unless($donor->approval_status === 'pending', 422);
        $donor->update([
            'approval_status' => 'rejected',
            'rejection_reason' => $data['reason'],
        ]);

        return back();
    }

    public function approveStudyBuddyPost(StudyBuddyPost $studyBuddyPost): RedirectResponse
    {
        abort_unless($studyBuddyPost->status === 'pending', 422);
        $studyBuddyPost->update([
            'status' => 'approved',
            'rejection_reason' => null,
        ]);

        return back();
    }

    public function rejectStudyBuddyPost(Request $request, StudyBuddyPost $studyBuddyPost): RedirectResponse
    {
        $data = $request->validate([
            'reason' => ['required', 'string', 'max:255'],
        ]);

        abort_unless($studyBuddyPost->status === 'pending', 422);
        $studyBuddyPost->update([
            'status' => 'rejected',
            'rejection_reason' => $data['reason'],
        ]);

        return back();
    }

    // Hide Feedback
    public function hideFeedback(Feedback $feedback): RedirectResponse
    {
        $feedback->update(['status' => 'hidden']);
        return back();
    }

    // Delete Feedback
    public function deleteFeedback(Feedback $feedback): RedirectResponse
    {
        $feedback->delete();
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
