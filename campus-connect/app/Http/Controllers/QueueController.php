<?php

namespace App\Http\Controllers;

use App\Models\QueueService;
use App\Models\QueueToken;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

// Student side of the Smart Campus Queue: see services, take a token, cancel it
class QueueController extends Controller
{
    public function index(Request $request)
    {
        QueueToken::expireOldTokens();

        $user = $request->user();
        $averages = [];

        $services = QueueService::orderBy('name')->get()->map(function (QueueService $service) use (&$averages) {
            $average = $service->averageServiceMinutes();
            $averages[$service->id] = $average;
            $waiting = $service->waitingCount();

            return [
                'id' => $service->id,
                'name' => $service->name,
                'location' => $service->location,
                'description' => $service->description,
                'opens_at' => substr($service->opens_at, 0, 5),
                'closes_at' => substr($service->closes_at, 0, 5),
                'availability' => $service->availability(),
                'waiting_count' => $waiting,
                'now_serving' => $service->calledToken()?->number,
                'average_minutes' => $average,
                // A new token would join at the end of the line
                'estimated_wait_for_new' => ($waiting + 1) * $average,
            ];
        });

        $myTokens = QueueToken::with('service:id,name,location')
            ->where('user_id', $user->id)
            ->where('token_date', QueueService::today())
            ->orderByRaw("case when status in ('waiting', 'called') then 0 else 1 end")
            ->latest()
            ->get()
            ->map(fn (QueueToken $token) => [
                'id' => $token->id,
                'number' => $token->number,
                'status' => $token->status,
                'service_id' => $token->queue_service_id,
                'purpose' => $token->purpose,
                'service_name' => $token->service->name,
                'service_location' => $token->service->location,
                'position' => $token->position(),
                'estimated_wait' => $token->estimatedWaitMinutes($averages[$token->queue_service_id] ?? null),
                'created_at' => $token->created_at,
            ]);

        return inertia('Queue/Index', [
            'services' => $services,
            'myTokens' => $myTokens,
            'isAdmin' => $user->role === 'admin',
        ]);
    }

    // Take a token for a service
    public function store(Request $request, QueueService $queueService)
    {
        $validated = $request->validate([
            'purpose' => 'nullable|string|max:150',
        ]);

        if ($queueService->availability() === 'paused') {
            return back()->withErrors(['queue' => "{$queueService->name} is paused right now. Please try again later."]);
        }

        if ($queueService->availability() === 'closed') {
            $hours = substr($queueService->opens_at, 0, 5).' to '.substr($queueService->closes_at, 0, 5);

            return back()->withErrors(['queue' => "{$queueService->name} gives tokens only from {$hours}."]);
        }

        $userId = (int) $request->user()->id;
        $today = QueueService::today();

        // Lock the service row so two students never get the same number
        $result = DB::transaction(function () use ($queueService, $userId, $today, $validated) {
            QueueService::whereKey($queueService->id)->lockForUpdate()->first();

            $existing = QueueToken::where('queue_service_id', $queueService->id)
                ->where('user_id', $userId)
                ->where('token_date', $today)
                ->whereIn('status', QueueToken::ACTIVE_STATUSES)
                ->first();

            if ($existing) {
                return "You already have token #{$existing->number} for {$queueService->name}.";
            }

            $lastNumber = QueueToken::where('queue_service_id', $queueService->id)
                ->where('token_date', $today)
                ->max('number');

            QueueToken::create([
                'queue_service_id' => $queueService->id,
                'user_id' => $userId,
                'token_date' => $today,
                'number' => ($lastNumber ?? 0) + 1,
                'purpose' => $validated['purpose'] ?? null,
                'status' => 'waiting',
            ]);

            return null;
        });

        if ($result) {
            return back()->withErrors(['queue' => $result]);
        }

        return back();
    }

    // A student leaves the line
    public function cancel(Request $request, QueueToken $queueToken)
    {
        abort_if((int) $queueToken->user_id !== (int) $request->user()->id, 403);

        if ($queueToken->status !== 'waiting') {
            return back()->withErrors(['queue' => 'Only a waiting token can be cancelled.']);
        }

        $queueToken->update([
            'status' => 'cancelled',
            'finished_at' => now(),
        ]);

        return back();
    }
}
