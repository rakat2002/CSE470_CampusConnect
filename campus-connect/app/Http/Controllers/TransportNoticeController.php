<?php

namespace App\Http\Controllers;

use App\Models\TransportNotice;
use App\Models\TransportRoute;
use App\Notifications\SimpleAlertNotification;
use Illuminate\Http\Request;

class TransportNoticeController extends Controller
{
    public function store(Request $request)
    {
        $validated = $request->validate([
            'transport_route_id' => 'nullable|exists:transport_routes,id',
            'notice_type' => 'required|in:delay,cancellation,route_change',
            'message' => 'required|string|min:5|max:500',
        ]);

        $notice = TransportNotice::create([
            ...$validated,
            'created_by' => $request->user()->id,
            'is_active' => true,
        ]);

        $typeLabel = match ($notice->notice_type) {
            'delay' => 'Bus Delay',
            'cancellation' => 'Bus Cancelled',
            'route_change' => 'Temporary Route Change',
        };

        // Notify students who saved this route
        if ($notice->transport_route_id) {
            $route = TransportRoute::with('favoredBy')->find($notice->transport_route_id);
            foreach ($route?->favoredBy ?? [] as $subscriber) {
                $subscriber->notify(new SimpleAlertNotification(
                    "{$typeLabel}: {$route->route_name}",
                    $notice->message,
                    '/transport?saved=1',
                ));
            }
        }

        return back()->with('success', 'Transport notice posted.');
    }

    public function destroy(TransportNotice $transportNotice)
    {
        $transportNotice->delete();

        return back()->with('success', 'Notice removed.');
    }
}
