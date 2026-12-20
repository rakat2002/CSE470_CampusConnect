<?php

namespace App\Http\Controllers;

use App\Models\AlumniProfile;
use App\Models\CollaborationPost;
use App\Models\ContentReport;
use App\Models\CrowdfundingCampaign;
use App\Models\FoodItem;
use App\Models\FoodSeller;
use App\Models\GalleryItem;
use App\Models\HousingPost;
use App\Models\NewsletterArticle;
use App\Models\Question;
use App\Models\Reply;
use App\Models\Ride;
use App\Models\StudyResource;
use App\Models\TransportRoute;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ContentReportController extends Controller
{
    // A student reports a resource, question, reply, gallery item, newsletter article, food seller, dish or collaboration post
    public function store(Request $request)
    {
        $validated = $request->validate([
            'type' => ['required', Rule::in(array_keys(ContentReport::TYPES))],
            'id' => 'required|integer',
            'reason' => 'required|string|min:5|max:500',
        ]);

        $modelClass = ContentReport::TYPES[$validated['type']];
        $target = $modelClass::findOrFail($validated['id']);
        $userId = (int) $request->user()->id;

        if (isset($target->user_id) && (int) $target->user_id === $userId) {
            return back()->withErrors(['report' => 'You cannot report your own content.']);
        }

        $alreadyReported = ContentReport::where('user_id', $userId)
            ->where('reportable_type', $modelClass)
            ->where('reportable_id', $target->id)
            ->where('status', 'pending')
            ->exists();

        if ($alreadyReported) {
            return back()->withErrors(['report' => 'You have already reported this.']);
        }

        $target->reports()->create([
            'user_id' => $userId,
            'reason' => $validated['reason'],
            'status' => 'pending',
        ]);

        return back();
    }

    // Admin: list of pending reports
    public function index(Request $request)
    {
        abort_if($request->user()->role !== 'admin', 403);

        $adminId = (int) $request->user()->id;

        $reports = ContentReport::with(['user:id,name', 'reportable'])
            ->where('status', 'pending')
            ->latest()
            ->get()
            ->map(function (ContentReport $report) use ($adminId) {
                $target = $report->reportable;

                return [
                    'id' => $report->id,
                    'reason' => $report->reason,
                    'reported_by' => $report->user?->name,
                    'created_at' => $report->created_at,
                    'type' => array_search($report->reportable_type, ContentReport::TYPES, true),
                    'target_exists' => $target !== null,
                    // Admins are also students, so another admin must review reports about their own content
                    'is_own_content' => $target !== null && (int) $target->user_id === $adminId,
                    'target_hidden' => match (true) {
                        $target instanceof NewsletterArticle => $target->status === 'rejected',
                        $target instanceof FoodSeller => $target->status === 'suspended',
                        $target instanceof CollaborationPost => $target->status === 'removed',
                        $target instanceof CrowdfundingCampaign => $target->status === 'suspended' || (bool) $target->is_hidden,
                        default => (bool) ($target?->is_hidden),
                    },
                    'target_text' => match (true) {
                        $target instanceof StudyResource => $target->title.' ('.$target->course_code.')',
                        $target instanceof Question => $target->title,
                        $target instanceof Reply => mb_strimwidth($target->content, 0, 120, '...'),
                        $target instanceof GalleryItem => $target->caption,
                        $target instanceof NewsletterArticle => $target->title,
                        $target instanceof FoodSeller => $target->kitchen_name.' (kitchen)',
                        $target instanceof FoodItem => $target->name.' ('.$target->seller?->kitchen_name.')',
                        $target instanceof CollaborationPost => $target->title.' ('.$target->activity_type.')',
                        $target instanceof AlumniProfile => ($target->user?->name ?? 'Alumni').' (alumni profile)',
                        $target instanceof Ride => $target->origin.' → '.$target->destination.' ('.$target->ride_date->format('Y-m-d').')',
                        $target instanceof HousingPost => $target->title.' ('.$target->type.')',
                        $target instanceof TransportRoute => $target->route_name.' (transport route)',
                        $target instanceof CrowdfundingCampaign => $target->title.' ('.$target->category.')',
                        default => 'Deleted content',
                    },
                    'target_link' => match (true) {
                        $target instanceof StudyResource => '/resources',
                        $target instanceof Question => '/questions/'.$target->id,
                        $target instanceof Reply => '/questions/'.$target->question_id,
                        $target instanceof GalleryItem => $target->gallery_album_id ? '/gallery/albums/'.$target->gallery_album_id : '/gallery',
                        $target instanceof NewsletterArticle => '/newsletter/article/'.$target->id,
                        $target instanceof FoodSeller => '/food/sellers/'.$target->id,
                        $target instanceof FoodItem => '/food/sellers/'.$target->food_seller_id,
                        $target instanceof CollaborationPost => '/collaboration',
                        $target instanceof AlumniProfile => '/alumni/'.$target->id,
                        $target instanceof Ride => '/rides/'.$target->id,
                        $target instanceof HousingPost => '/housing/'.$target->id,
                        $target instanceof TransportRoute => '/transport',
                        $target instanceof CrowdfundingCampaign => '/crowdfunding/'.$target->id,
                        default => null,
                    },
                ];
            });

        return inertia('ResourceHub/Reports', [
            'reports' => $reports,
        ]);
    }

    // Admin: hide the reported content and close all its pending reports
    public function hide(Request $request, ContentReport $contentReport)
    {
        abort_if($request->user()->role !== 'admin', 403);

        if ($error = $this->ownContentError($request, $contentReport)) {
            return $error;
        }

        $target = $contentReport->reportable;

        if ($target) {
            if ($target instanceof FoodSeller) {
                // A reported kitchen is suspended: it leaves the menu and cannot accept orders
                $target->update(['status' => 'suspended']);
            } elseif ($target instanceof CollaborationPost) {
                // A removed post disappears from search and nobody can join it
                $target->update(['status' => 'removed']);
                $target->collaborationRequests()->where('status', 'pending')->update(['status' => 'rejected']);
            } elseif ($target instanceof CrowdfundingCampaign) {
                $target->update([
                    'status' => 'suspended',
                    'is_hidden' => true,
                    'admin_feedback' => 'Suspended by an admin after a user report.',
                ]);
            } elseif ($target instanceof NewsletterArticle) {
                // Newsletter articles have no is_hidden column: rejecting them takes them off the newsletter
                $target->update([
                    'status' => 'rejected',
                    'admin_feedback' => 'Removed by an admin after a student report.',
                    'published_at' => null,
                ]);
            } elseif ($target instanceof TransportRoute) {
                // Official bus schedules are reviewed/edited by Admin instead of hidden
            } elseif ($target instanceof Reply && $target->is_accepted) {
                // A hidden accepted answer is no longer the answer: the question opens again
                $target->update(['is_hidden' => true, 'is_accepted' => false]);
                $target->question?->update(['status' => 'open']);
            } else {
                $target->update(['is_hidden' => true]);
            }

            ContentReport::where('reportable_type', $contentReport->reportable_type)
                ->where('reportable_id', $contentReport->reportable_id)
                ->where('status', 'pending')
                ->update(['status' => 'resolved']);
        } else {
            $contentReport->update(['status' => 'resolved']);
        }

        return back();
    }

    // Admin: the report is not valid
    public function dismiss(Request $request, ContentReport $contentReport)
    {
        abort_if($request->user()->role !== 'admin', 403);

        if ($error = $this->ownContentError($request, $contentReport)) {
            return $error;
        }

        $contentReport->update(['status' => 'dismissed']);

        return back();
    }

    // Admins are also students. Nobody may judge a report about their own content.
    private function ownContentError(Request $request, ContentReport $contentReport)
    {
        $target = $contentReport->reportable;

        return $target && (int) $target->user_id === (int) $request->user()->id
            ? back()->withErrors(['report' => 'This report is about your own content. Another admin must review it.'])
            : null;
    }
}
