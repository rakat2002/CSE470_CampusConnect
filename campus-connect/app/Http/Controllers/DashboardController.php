<?php

namespace App\Http\Controllers;

use App\Models\AcademicEvent;
use App\Models\ChatbotMessage;
use App\Models\ChatbotSetting;
use App\Models\CrowdfundingCampaign;
use App\Models\DummyRoutine;
use App\Models\NewsletterEdition;
use App\Models\StudyPlannerItem;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        // Latest published weekly newsletter edition (required on Dashboard by SRS p.49)
        $latestEdition = NewsletterEdition::with(['articles' => function ($q) {
            $q->where('status', 'approved')->latest('published_at')->limit(3);
        }])
            ->where('status', 'published')
            ->latest('published_at')
            ->first();

        // Featured active crowdfunding campaigns
        $activeCampaigns = CrowdfundingCampaign::with('club:id,name')
            ->withCount(['verifiedDonations as donors_count' => function ($q) {
                $q->select(DB::raw('count(distinct user_id)'));
            }])
            ->where('status', 'approved')
            ->where('is_hidden', false)
            ->whereDate('deadline', '>=', now()->toDateString())
            ->latest()
            ->limit(3)
            ->get()
            ->map(fn (CrowdfundingCampaign $c) => [
                'id' => $c->id,
                'title' => $c->title,
                'category' => $c->category,
                'organizer' => $c->club?->name ?? 'Student Initiative',
                'raised_amount' => (float) $c->raised_amount,
                'target_amount' => (float) $c->target_amount,
                'progress_percent' => $c->progressPercent(),
                'donors_count' => (int) ($c->donors_count ?? 0),
                'deadline' => $c->deadline?->format('M d, Y'),
            ]);

        // Preferred routine summary
        $preferredRoutine = DummyRoutine::with(['items.course.metadata'])
            ->where('user_id', $user->id)
            ->orderByDesc('is_preferred')
            ->latest()
            ->first();

        $routineSummary = $preferredRoutine ? [
            'id' => $preferredRoutine->id,
            'name' => $preferredRoutine->name,
            'semester' => $preferredRoutine->semester,
            'course_count' => $preferredRoutine->items->count(),
            'total_credits' => round((float) $preferredRoutine->items->sum(fn ($it) => (float) ($it->course?->metadata?->credits ?? 3.0)), 1),
            'is_preferred' => $preferredRoutine->is_preferred,
        ] : null;

        // Chatbot daily quota
        $dailyLimit = (int) ChatbotSetting::getValue('daily_question_limit', '20');
        $usedToday = ChatbotMessage::where('role', 'user')
            ->whereHas('conversation', fn ($q) => $q->where('user_id', $user->id))
            ->whereDate('created_at', today())
            ->count();

        // Upcoming published academic events/deadlines
        $upcomingDeadlines = AcademicEvent::where('status', 'published')
            ->whereDate('event_date', '>=', now()->toDateString())
            ->orderBy('event_date')
            ->limit(4)
            ->get(['id', 'title', 'event_type', 'event_date', 'department'])
            ->map(fn ($e) => [
                'id' => $e->id,
                'title' => $e->title,
                'event_type' => $e->event_type,
                'event_date' => $e->event_date?->format('M d, Y'),
                'department' => $e->department,
            ]);

        // Pending personal study tasks
        $pendingTasksCount = StudyPlannerItem::where('user_id', $user->id)
            ->where('is_completed', false)
            ->count();

        return Inertia::render('dashboard', [
            'kpis' => [
                'active_campaigns' => CrowdfundingCampaign::where('status', 'approved')->where('is_hidden', false)->whereDate('deadline', '>=', now()->toDateString())->count(),
                'chatbot_remaining' => max(0, $dailyLimit - $usedToday),
                'chatbot_limit' => $dailyLimit,
                'pending_tasks' => $pendingTasksCount,
            ],
            'latestEdition' => $latestEdition ? [
                'id' => $latestEdition->id,
                'edition_number' => $latestEdition->edition_number,
                'title' => $latestEdition->title,
                'summary' => $latestEdition->summary,
                'published_at' => $latestEdition->published_at?->format('M d, Y'),
                'articles' => $latestEdition->articles->map(fn ($a) => [
                    'id' => $a->id,
                    'title' => $a->title,
                    'category' => $a->category,
                ]),
            ] : null,
            'activeCampaigns' => $activeCampaigns,
            'routineSummary' => $routineSummary,
            'upcomingDeadlines' => $upcomingDeadlines,
        ]);
    }
}
