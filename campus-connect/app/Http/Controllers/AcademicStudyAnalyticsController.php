<?php

namespace App\Http\Controllers;

use App\Models\AcademicEvent;
use App\Models\StudyPlannerItem;
use Carbon\Carbon;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class AcademicStudyAnalyticsController extends Controller
{
    public function index()
    {
        $user = Auth::user();

        // Admins cannot access individual student analytics.
        abort_if(($user->role ?? null) === 'admin', 403);

        $today = Carbon::today();

        $weekStart = $today->copy()->startOfWeek();
        $weekEnd = $today->copy()->endOfWeek();

        $lastWeekStart = $weekStart->copy()->subWeek();
        $lastWeekEnd = $weekEnd->copy()->subWeek();

        $monthStart = $today->copy()->startOfMonth();
        $monthEnd = $today->copy()->endOfMonth();

        // Retrieve only this student's tasks.
        // Notes are excluded, and note content is never selected.
        $tasks = StudyPlannerItem::where('user_id', $user->id)
            ->where('type', 'task')
            ->select([
                'id',
                'course_code',
                'due_date',
                'is_completed',
                'created_at',
                'completed_at',
            ])
            ->get();

        // Weekly summary
        $weeklySummary = [
            'created' => $tasks->filter(function ($task) use ($weekStart, $weekEnd) {
                return $task->created_at
                    && $task->created_at->between($weekStart, $weekEnd);
            })->count(),

            'completed' => $tasks->filter(function ($task) use ($weekStart, $weekEnd) {
                return $task->completed_at
                    && $task->completed_at->between($weekStart, $weekEnd);
            })->count(),

            'overdue' => $tasks->filter(function ($task) use ($weekStart, $weekEnd, $today) {
                return !$task->is_completed
                    && $task->due_date
                    && $task->due_date->between($weekStart, $weekEnd)
                    && $task->due_date->lt($today);
            })->count(),
        ];

        // Monthly summary
        $monthlySummary = [
            'created' => $tasks->filter(function ($task) use ($monthStart, $monthEnd) {
                return $task->created_at
                    && $task->created_at->between($monthStart, $monthEnd);
            })->count(),

            'completed' => $tasks->filter(function ($task) use ($monthStart, $monthEnd) {
                return $task->completed_at
                    && $task->completed_at->between($monthStart, $monthEnd);
            })->count(),

            'overdue' => $tasks->filter(function ($task) use ($monthStart, $monthEnd, $today) {
                return !$task->is_completed
                    && $task->due_date
                    && $task->due_date->between($monthStart, $monthEnd)
                    && $task->due_date->lt($today);
            })->count(),
        ];

        // Course-wise statistics
        $courseStats = $tasks
            ->filter(fn ($task) => !empty($task->course_code))
            ->groupBy(fn ($task) => strtoupper($task->course_code))
            ->map(function ($courseTasks, $course) {
                $total = $courseTasks->count();

                $completed = $courseTasks->where('is_completed', true)->count();

                $pending = $total - $completed;

                return [
                    'course' => $course,
                    'total' => $total,
                    'completed' => $completed,
                    'pending' => $pending,
                    'completion_rate' => $total > 0
                        ? round(($completed / $total) * 100)
                        : 0,
                ];
            })
            ->values();

        $totalTasks = $tasks->count();

        $completedTasks = $tasks->where('is_completed', true)->count();

        $overallCompletionRate = $totalTasks > 0
            ? round(($completedTasks / $totalTasks) * 100)
            : 0;

        // Compare completed tasks this week and last week.
        $completedThisWeek = $tasks->filter(function ($task) use ($weekStart, $weekEnd) {
            return $task->completed_at
                && $task->completed_at->between($weekStart, $weekEnd);
        })->count();

        $completedLastWeek = $tasks->filter(function ($task) use ($lastWeekStart, $lastWeekEnd) {
            return $task->completed_at
                && $task->completed_at->between($lastWeekStart, $lastWeekEnd);
        })->count();

        $weeklyDifference = $completedThisWeek - $completedLastWeek;

        // Find the course with the most pending tasks.
        $courseWithMostPending = $courseStats
            ->sortByDesc('pending')
            ->first();

        // Published official academic deadlines.
        $deadlinesQuery = AcademicEvent::where('event_type', 'deadline')
            ->whereIn('status', ['published', 'updated']);

        if (!empty($user->department)) {
            $deadlinesQuery->where(function ($query) use ($user) {
                $query->whereNull('department')
                    ->orWhere('department', $user->department);
            });
        } else {
            $deadlinesQuery->whereNull('department');
        }

        $deadlines = $deadlinesQuery
            ->whereBetween('event_date', [
                $weekStart->toDateString(),
                $weekStart->copy()->addWeeks(4)->endOfWeek()->toDateString(),
            ])
            ->get(['id', 'title', 'event_date']);

        // Workload for this week and the next three weeks.
        $workload = [];

        for ($i = 0; $i < 4; $i++) {
            $start = $weekStart->copy()->addWeeks($i);
            $end = $weekEnd->copy()->addWeeks($i);

            $personalTasks = $tasks->filter(function ($task) use ($start, $end) {
                return !$task->is_completed
                    && $task->due_date
                    && $task->due_date->between($start, $end);
            })->count();

            $officialDeadlines = $deadlines->filter(function ($deadline) use ($start, $end) {
                $date = Carbon::parse($deadline->event_date);

                return $date->between($start, $end);
            })->count();

            $workload[] = [
                'week' => $i + 1,
                'start_date' => $start->toDateString(),
                'end_date' => $end->toDateString(),
                'personal_tasks' => $personalTasks,
                'official_deadlines' => $officialDeadlines,
                'total' => $personalTasks + $officialDeadlines,
            ];
        }

        $busiestWeek = collect($workload)->max('total') ?? 0;

        // Fixed-rule insights.
        $insights = [];

        foreach ($courseStats as $course) {
            $pendingThisWeek = $tasks->filter(function ($task) use ($course, $weekStart, $weekEnd) {
                return strtoupper($task->course_code ?? '') === $course['course']
                    && !$task->is_completed
                    && $task->due_date
                    && $task->due_date->between($weekStart, $weekEnd);
            })->count();

            if ($pendingThisWeek > 0) {
                $insights[] = "You have {$pendingThisWeek} pending tasks in {$course['course']} this week.";
            }
        }

        if ($weeklyDifference > 0) {
            $insights[] = "You completed {$weeklyDifference} more tasks than last week.";
        } elseif ($weeklyDifference < 0) {
            $insights[] = "You completed " . abs($weeklyDifference) . " fewer tasks than last week.";
        }

        $nextWeekStart = $weekStart->copy()->addWeek();
        $nextWeekEnd = $weekEnd->copy()->addWeek();

        $nextWeekDeadlines = $deadlines->filter(function ($deadline) use ($nextWeekStart, $nextWeekEnd) {
            return Carbon::parse($deadline->event_date)
                ->between($nextWeekStart, $nextWeekEnd);
        })->count();

        if ($nextWeekDeadlines > 0) {
            $insights[] = "Next week has {$nextWeekDeadlines} deadlines. Plan ahead.";
        }

        $overdueTasks = $tasks->filter(function ($task) use ($today) {
            return !$task->is_completed
                && $task->due_date
                && $task->due_date->lt($today);
        })->count();

        if ($overdueTasks > 0) {
            $insights[] = "{$overdueTasks} tasks are overdue.";
        }

        return Inertia::render('AcademicStudyAnalytics/Index', [
            'weeklySummary' => $weeklySummary,
            'monthlySummary' => $monthlySummary,
            'courseStats' => $courseStats,
            'totalTasks' => $totalTasks,
            'completedTasks' => $completedTasks,
            'overallCompletionRate' => $overallCompletionRate,
            'completedThisWeek' => $completedThisWeek,
            'completedLastWeek' => $completedLastWeek,
            'courseWithMostPending' => $courseWithMostPending,
            'workload' => $workload,
            'busiestWeek' => $busiestWeek,
            'insights' => $insights,
        ]);
    }
}

