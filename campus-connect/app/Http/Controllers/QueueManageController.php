<?php

namespace App\Http\Controllers;

use App\Models\QueueService;
use App\Models\QueueToken;
use Illuminate\Http\Request;

// Admin side of the Smart Campus Queue: manage services and run the counter.
// Every route here uses the team's "admin" middleware.
class QueueManageController extends Controller
{
    public function index()
    {
        QueueToken::expireOldTokens();

        $services = QueueService::orderBy('name')->get()->map(function (QueueService $service) {
            $today = $service->todayTokens()->with('user:id,name,student_id')->orderBy('number')->get();
            $called = $today->firstWhere('status', 'called');

            $tokenData = fn (QueueToken $token) => [
                'id' => $token->id,
                'number' => $token->number,
                'purpose' => $token->purpose,
                'student_name' => $token->user?->name,
                'student_id' => $token->user?->student_id,
                'created_at' => $token->created_at,
            ];

            return [
                'id' => $service->id,
                'name' => $service->name,
                'location' => $service->location,
                'description' => $service->description,
                'default_service_minutes' => $service->default_service_minutes,
                'opens_at' => substr($service->opens_at, 0, 5),
                'closes_at' => substr($service->closes_at, 0, 5),
                'status' => $service->status,
                'availability' => $service->availability(),
                'average_minutes' => $service->averageServiceMinutes(),
                'called' => $called ? $tokenData($called) : null,
                'waiting' => $today->where('status', 'waiting')->values()->map($tokenData),
                'stats' => [
                    'issued' => $today->count(),
                    'served' => $today->where('status', 'served')->count(),
                    'no_show' => $today->where('status', 'no_show')->count(),
                    'cancelled' => $today->where('status', 'cancelled')->count(),
                ],
            ];
        });

        return inertia('Queue/Manage', [
            'services' => $services,
        ]);
    }

    public function store(Request $request)
    {
        QueueService::create($this->validateService($request) + ['status' => 'open']);

        return back();
    }

    public function update(Request $request, QueueService $queueService)
    {
        $queueService->update($this->validateService($request));

        return back();
    }

    // A service can be removed only when nobody is in its line
    public function destroy(QueueService $queueService)
    {
        if ($queueService->todayTokens()->whereIn('status', QueueToken::ACTIVE_STATUSES)->exists()) {
            return back()->withErrors(['queue' => "{$queueService->name} still has students in line. Serve or pause it first."]);
        }

        $queueService->delete();

        return back();
    }

    // Open <-> Paused. A paused service gives no new tokens, but the line can still be served.
    public function toggle(QueueService $queueService)
    {
        $queueService->update([
            'status' => $queueService->status === 'open' ? 'paused' : 'open',
        ]);

        return back();
    }

    // Call the next student: the waiting token with the smallest number
    public function callNext(QueueService $queueService)
    {
        $current = $queueService->calledToken();

        if ($current) {
            return back()->withErrors(['queue' => "Finish token #{$current->number} first: mark it Served or No-show."]);
        }

        $next = $queueService->todayTokens()->where('status', 'waiting')->orderBy('number')->first();

        if (! $next) {
            return back()->withErrors(['queue' => "No one is waiting for {$queueService->name}."]);
        }

        $next->update([
            'status' => 'called',
            'called_at' => now(),
        ]);

        return back();
    }

    public function served(QueueToken $queueToken)
    {
        return $this->finish($queueToken, 'served');
    }

    public function noShow(QueueToken $queueToken)
    {
        return $this->finish($queueToken, 'no_show');
    }

    // Only the called token can be finished
    private function finish(QueueToken $queueToken, string $status)
    {
        if ($queueToken->status !== 'called') {
            return back()->withErrors(['queue' => "Token #{$queueToken->number} is not at the counter."]);
        }

        $queueToken->update([
            'status' => $status,
            'finished_at' => now(),
        ]);

        return back();
    }

    private function validateService(Request $request): array
    {
        return $request->validate([
            'name' => 'required|string|max:100',
            'location' => 'required|string|max:150',
            'description' => 'nullable|string|max:500',
            'default_service_minutes' => 'required|integer|min:1|max:60',
            'opens_at' => 'required|date_format:H:i',
            'closes_at' => 'required|date_format:H:i|after:opens_at',
        ], [
            'closes_at.after' => 'Closing time must be after opening time.',
        ]);
    }
}
