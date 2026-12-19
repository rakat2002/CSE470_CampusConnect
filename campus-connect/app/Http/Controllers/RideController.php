<?php

namespace App\Http\Controllers;

use App\Models\Ride;
use App\Models\SeatRequest;
use App\Notifications\SimpleAlertNotification;
use Carbon\CarbonInterface;
use Carbon\CarbonPeriod;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class RideController extends Controller
{
    public function index(Request $request)
    {
        $filters = $request->only(['route', 'date', 'time', 'min_seats', 'max_cost']);

        $rides = Ride::with('driver:id,name,department')
            ->where('is_hidden', false)
            ->whereIn('status', ['open', 'full'])
            ->whereDate('ride_date', '>=', now()->toDateString())
            ->when($filters['route'] ?? null, function ($query, $route) {
                $query->where(function ($q) use ($route) {
                    $q->where('origin', 'like', "%{$route}%")
                        ->orWhere('destination', 'like', "%{$route}%");
                });
            })
            ->when($filters['date'] ?? null, fn ($q, $v) => $q->whereDate('ride_date', $v))
            ->when($filters['time'] ?? null, fn ($q, $v) => $q->where('ride_time', '>=', $v))
            ->when($filters['min_seats'] ?? null, fn ($q, $v) => $q->where('available_seats', '>=', (int) $v))
            ->when($filters['max_cost'] ?? null, fn ($q, $v) => $q->where('cost_per_seat', '<=', (float) $v))
            ->orderBy('ride_date')
            ->orderBy('ride_time')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (Ride $ride) => [
                'id' => $ride->id,
                'driver_id' => $ride->driver_id,
                'driver_name' => $ride->driver?->name,
                'driver_department' => $ride->driver?->department,
                'origin' => $ride->origin,
                'destination' => $ride->destination,
                'ride_date' => $ride->ride_date->format('Y-m-d'),
                'ride_time' => substr((string) $ride->ride_time, 0, 5),
                'available_seats' => $ride->available_seats,
                'cost_per_seat' => (float) $ride->cost_per_seat,
                'status' => $ride->status,
            ]);

        return Inertia::render('rides/index', [
            'rides' => $rides,
            'filters' => $filters,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'origin' => 'required|string|max:150',
            'destination' => 'required|string|max:150',
            'ride_date' => 'required|date|after_or_equal:today',
            'ride_time' => 'required|date_format:H:i',
            'available_seats' => 'required|integer|min:1|max:10',
            'cost_per_seat' => 'required|numeric|min:0|max:5000',
            'notes' => 'nullable|string|max:500',
            'repeat_until' => 'nullable|date|after_or_equal:ride_date',
        ]);

        $startDate = $validated['ride_date'];
        $endDate = $validated['repeat_until'] ?? null;
        unset($validated['repeat_until']);

        if ($endDate) {
            $period = CarbonPeriod::create($startDate, $endDate);
            $dates = collect($period)->take(30)->all();
        } else {
            $dates = [$startDate];
        }

        $createdCount = 0;
        foreach ($dates as $date) {
            Ride::create([
                ...$validated,
                'driver_id' => $request->user()->id,
                'ride_date' => $date instanceof CarbonInterface ? $date->toDateString() : $date,
                'status' => 'open',
            ]);
            $createdCount++;
        }

        return redirect('/rides/my-rides')->with(
            'success',
            $createdCount > 1 ? "{$createdCount} recurring rides posted." : 'Ride offer posted.'
        );
    }

    public function show(Request $request, Ride $ride)
    {
        $user = $request->user();
        $isDriver = (int) $ride->driver_id === (int) $user->id;
        $isAdmin = $user->isAdmin();

        abort_if($ride->is_hidden && ! $isDriver && ! $isAdmin, 404);

        $ride->load('driver:id,name,department,phone,email');

        $myRequest = SeatRequest::where('ride_id', $ride->id)
            ->where('passenger_id', $user->id)
            ->latest()
            ->first();

        $canSeeDriverPhone = $isDriver || $isAdmin || $myRequest?->status === 'accepted';

        $requests = $isDriver
            ? $ride->seatRequests()
                ->with('passenger:id,name,department,phone,email')
                ->latest()
                ->get()
                ->map(fn (SeatRequest $sr) => [
                    'id' => $sr->id,
                    'seats_requested' => $sr->seats_requested,
                    'message' => $sr->message,
                    'status' => $sr->status,
                    'created_at' => $sr->created_at?->toISOString(),
                    'passenger' => [
                        'name' => $sr->passenger?->name,
                        'department' => $sr->passenger?->department,
                        'phone' => $sr->status === 'accepted' ? $sr->passenger?->phone : null,
                        'email' => $sr->status === 'accepted' ? $sr->passenger?->email : null,
                    ],
                ])
            : collect();

        return Inertia::render('rides/show', [
            'ride' => [
                'id' => $ride->id,
                'driver_id' => $ride->driver_id,
                'driver_name' => $ride->driver?->name,
                'driver_department' => $ride->driver?->department,
                'driver_phone' => $canSeeDriverPhone ? $ride->driver?->phone : null,
                'driver_email' => $canSeeDriverPhone ? $ride->driver?->email : null,
                'origin' => $ride->origin,
                'destination' => $ride->destination,
                'ride_date' => $ride->ride_date->format('Y-m-d'),
                'ride_time' => substr((string) $ride->ride_time, 0, 5),
                'available_seats' => $ride->available_seats,
                'cost_per_seat' => (float) $ride->cost_per_seat,
                'notes' => $ride->notes,
                'status' => $ride->status,
            ],
            'isDriver' => $isDriver,
            'canSeeDriverPhone' => $canSeeDriverPhone,
            'myRequest' => $myRequest ? [
                'id' => $myRequest->id,
                'seats_requested' => $myRequest->seats_requested,
                'message' => $myRequest->message,
                'status' => $myRequest->status,
            ] : null,
            'requests' => $requests,
        ]);
    }

    public function myRides(Request $request)
    {
        $userId = (int) $request->user()->id;

        $offered = Ride::with(['seatRequests.passenger:id,name,department,phone,email'])
            ->where('driver_id', $userId)
            ->orderByDesc('ride_date')
            ->orderByDesc('ride_time')
            ->get()
            ->map(fn (Ride $ride) => [
                'id' => $ride->id,
                'origin' => $ride->origin,
                'destination' => $ride->destination,
                'ride_date' => $ride->ride_date->format('Y-m-d'),
                'ride_time' => substr((string) $ride->ride_time, 0, 5),
                'available_seats' => $ride->available_seats,
                'cost_per_seat' => (float) $ride->cost_per_seat,
                'status' => $ride->status,
                'seat_requests' => $ride->seatRequests->map(fn (SeatRequest $sr) => [
                    'id' => $sr->id,
                    'seats_requested' => $sr->seats_requested,
                    'message' => $sr->message,
                    'status' => $sr->status,
                    'passenger' => [
                        'name' => $sr->passenger?->name,
                        'department' => $sr->passenger?->department,
                        'phone' => $sr->status === 'accepted' ? $sr->passenger?->phone : null,
                    ],
                ]),
            ]);

        $requested = SeatRequest::with('ride.driver:id,name,phone,email')
            ->where('passenger_id', $userId)
            ->latest()
            ->get()
            ->map(fn (SeatRequest $sr) => [
                'id' => $sr->id,
                'ride_id' => $sr->ride_id,
                'seats_requested' => $sr->seats_requested,
                'message' => $sr->message,
                'status' => $sr->status,
                'ride' => $sr->ride ? [
                    'origin' => $sr->ride->origin,
                    'destination' => $sr->ride->destination,
                    'ride_date' => $sr->ride->ride_date->format('Y-m-d'),
                    'ride_time' => substr((string) $sr->ride->ride_time, 0, 5),
                    'cost_per_seat' => (float) $sr->ride->cost_per_seat,
                    'status' => $sr->ride->status,
                    'driver_name' => $sr->ride->driver?->name,
                    'driver_phone' => $sr->status === 'accepted' ? $sr->ride->driver?->phone : null,
                    'driver_email' => $sr->status === 'accepted' ? $sr->ride->driver?->email : null,
                ] : null,
            ]);

        return Inertia::render('rides/my-rides', [
            'offered' => $offered,
            'requested' => $requested,
        ]);
    }

    public function complete(Request $request, Ride $ride)
    {
        abort_unless((int) $ride->driver_id === (int) $request->user()->id, 403);

        if (! in_array($ride->status, ['open', 'full'], true)) {
            return back()->withErrors(['ride' => 'Only active rides can be marked completed.']);
        }

        $ride->update(['status' => 'completed']);

        return back()->with('success', 'Ride marked as completed.');
    }

    public function cancel(Request $request, Ride $ride)
    {
        abort_unless((int) $ride->driver_id === (int) $request->user()->id, 403);

        if (! in_array($ride->status, ['open', 'full'], true)) {
            return back()->withErrors(['ride' => 'This ride cannot be cancelled.']);
        }

        $passengersToNotify = collect();

        DB::transaction(function () use ($ride, &$passengersToNotify) {
            $lockedRide = Ride::whereKey($ride->id)->lockForUpdate()->firstOrFail();
            $lockedRide->update(['status' => 'cancelled']);

            $activeRequests = $lockedRide->seatRequests()
                ->with('passenger')
                ->whereIn('status', ['pending', 'accepted'])
                ->get();

            $passengersToNotify = $activeRequests->pluck('passenger')->filter();

            $lockedRide->seatRequests()
                ->whereIn('status', ['pending', 'accepted'])
                ->update(['status' => 'cancelled']);
        });

        foreach ($passengersToNotify as $passenger) {
            $passenger->notify(new SimpleAlertNotification(
                'Ride Cancelled',
                "The ride from {$ride->origin} to {$ride->destination} on {$ride->ride_date->format('Y-m-d')} was cancelled by the driver.",
                '/rides/my-rides',
            ));
        }

        return back()->with('success', 'Ride cancelled and passengers notified.');
    }
}
