<?php

namespace App\Http\Controllers;

use App\Models\Ride;
use App\Models\SeatRequest;
use App\Notifications\SimpleAlertNotification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SeatRequestController extends Controller
{
    public function store(Request $request, Ride $ride)
    {
        $user = $request->user();

        if ((int) $ride->driver_id === (int) $user->id) {
            return back()->withErrors(['ride' => 'You cannot request a seat on your own ride.']);
        }
        if ($ride->is_hidden || $ride->status !== 'open') {
            return back()->withErrors(['ride' => 'This ride is not accepting seat requests.']);
        }

        $validated = $request->validate([
            'seats_requested' => 'required|integer|min:1|max:'.max(1, $ride->available_seats),
            'message' => 'nullable|string|max:500',
        ]);

        $alreadyActive = SeatRequest::where('ride_id', $ride->id)
            ->where('passenger_id', $user->id)
            ->whereIn('status', ['pending', 'accepted'])
            ->exists();

        if ($alreadyActive) {
            return back()->withErrors(['ride' => 'You already have an active request for this ride.']);
        }

        SeatRequest::create([
            'ride_id' => $ride->id,
            'passenger_id' => $user->id,
            'seats_requested' => $validated['seats_requested'],
            'message' => $validated['message'] ?? null,
            'status' => 'pending',
        ]);

        $ride->driver?->notify(new SimpleAlertNotification(
            'New Seat Request',
            "{$user->name} requested {$validated['seats_requested']} seat(s) for {$ride->origin} → {$ride->destination}.",
            "/rides/{$ride->id}",
        ));

        return back()->with('success', 'Seat request sent.');
    }

    public function accept(Request $request, SeatRequest $seatRequest)
    {
        abort_unless((int) $seatRequest->ride->driver_id === (int) $request->user()->id, 403);

        $rejectedPassengers = collect();
        $error = null;

        DB::transaction(function () use ($seatRequest, &$rejectedPassengers, &$error) {
            $ride = Ride::whereKey($seatRequest->ride_id)->lockForUpdate()->firstOrFail();
            $req = SeatRequest::whereKey($seatRequest->id)->lockForUpdate()->firstOrFail();

            if ($req->status !== 'pending' || $ride->status !== 'open') {
                $error = 'This request or ride is no longer open.';

                return;
            }
            if ($ride->available_seats < $req->seats_requested) {
                $error = 'Not enough available seats left for this request.';

                return;
            }

            $req->update(['status' => 'accepted']);
            $ride->available_seats -= $req->seats_requested;

            if ($ride->available_seats === 0) {
                $ride->status = 'full';
                $others = $ride->seatRequests()->with('passenger')->where('status', 'pending')->get();
                $rejectedPassengers = $others->pluck('passenger')->filter();
                $ride->seatRequests()->where('status', 'pending')->update(['status' => 'rejected']);
            }

            $ride->save();
        });

        if ($error) {
            return back()->withErrors(['ride' => $error]);
        }

        $seatRequest->passenger?->notify(new SimpleAlertNotification(
            'Seat Request Accepted',
            "Your seat request for {$seatRequest->ride->origin} → {$seatRequest->ride->destination} was accepted! Contact details are now visible.",
            "/rides/{$seatRequest->ride_id}",
        ));

        foreach ($rejectedPassengers as $passenger) {
            $passenger->notify(new SimpleAlertNotification(
                'Ride Now Full',
                "The ride {$seatRequest->ride->origin} → {$seatRequest->ride->destination} is now full, so your pending request was declined.",
                '/rides/my-rides',
            ));
        }

        return back()->with('success', 'Seat request accepted.');
    }

    public function reject(Request $request, SeatRequest $seatRequest)
    {
        abort_unless((int) $seatRequest->ride->driver_id === (int) $request->user()->id, 403);

        if ($seatRequest->status !== 'pending') {
            return back()->withErrors(['ride' => 'Only pending requests can be rejected.']);
        }

        $seatRequest->update(['status' => 'rejected']);

        $seatRequest->passenger?->notify(new SimpleAlertNotification(
            'Seat Request Rejected',
            "Your seat request for {$seatRequest->ride->origin} → {$seatRequest->ride->destination} was declined.",
            '/rides/my-rides',
        ));

        return back()->with('success', 'Seat request rejected.');
    }

    public function cancel(Request $request, SeatRequest $seatRequest)
    {
        abort_unless((int) $seatRequest->passenger_id === (int) $request->user()->id, 403);

        $error = null;

        DB::transaction(function () use ($seatRequest, &$error) {
            $ride = Ride::whereKey($seatRequest->ride_id)->lockForUpdate()->firstOrFail();
            $req = SeatRequest::whereKey($seatRequest->id)->lockForUpdate()->firstOrFail();

            if (! in_array($req->status, ['pending', 'accepted'], true)) {
                $error = 'This seat request cannot be cancelled.';

                return;
            }

            $wasAccepted = $req->status === 'accepted';
            $req->update(['status' => 'cancelled']);

            if ($wasAccepted && in_array($ride->status, ['open', 'full'], true)) {
                $ride->available_seats += $req->seats_requested;
                $ride->status = 'open';
                $ride->save();
            }
        });

        if ($error) {
            return back()->withErrors(['ride' => $error]);
        }

        $seatRequest->ride->driver?->notify(new SimpleAlertNotification(
            'Seat Cancelled',
            "{$request->user()->name} cancelled their seat request for {$seatRequest->ride->origin} → {$seatRequest->ride->destination}.",
            "/rides/{$seatRequest->ride_id}",
        ));

        return back()->with('success', 'Seat request cancelled.');
    }
}
