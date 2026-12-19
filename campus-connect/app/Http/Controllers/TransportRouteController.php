<?php

namespace App\Http\Controllers;

use App\Models\RouteStop;
use App\Models\TransportNotice;
use App\Models\TransportRoute;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class TransportRouteController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $filters = $request->only(['search', 'day_type', 'direction', 'saved', 'stop', 'after_time']);

        $favoriteIds = DB::table('transport_favorites')
            ->where('user_id', $user->id)
            ->pluck('transport_route_id')
            ->map(fn ($id) => (int) $id)
            ->all();

        $routes = TransportRoute::with(['stops', 'notices' => fn ($q) => $q->where('is_active', true)->latest()])
            ->when($filters['search'] ?? null, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('route_name', 'like', "%{$search}%")
                        ->orWhereHas('stops', fn ($s) => $s->where('stop_name', 'like', "%{$search}%"));
                });
            })
            ->when($filters['day_type'] ?? null, fn ($q, $v) => $q->where('day_type', $v))
            ->when($filters['direction'] ?? null, fn ($q, $v) => $q->where('direction', $v))
            ->when(($filters['saved'] ?? null) === '1', fn ($q) => $q->whereIn('id', $favoriteIds ?: [0]))
            ->orderBy('route_name')
            ->get()
            ->map(fn (TransportRoute $route) => [
                'id' => $route->id,
                'route_name' => $route->route_name,
                'day_type' => $route->day_type,
                'direction' => $route->direction,
                'is_saved' => in_array((int) $route->id, $favoriteIds, true),
                'stops' => $route->stops->map(fn (RouteStop $s) => [
                    'id' => $s->id,
                    'stop_name' => $s->stop_name,
                    'stop_order' => $s->stop_order,
                    'arrival_time' => substr((string) $s->arrival_time, 0, 5),
                ]),
                'notices' => $route->notices->map(fn (TransportNotice $n) => [
                    'id' => $n->id,
                    'notice_type' => $n->notice_type,
                    'message' => $n->message,
                    'created_at' => $n->created_at?->toISOString(),
                ]),
            ]);

        // Global notices (not tied to a single route)
        $globalNotices = TransportNotice::whereNull('transport_route_id')
            ->where('is_active', true)
            ->latest()
            ->get()
            ->map(fn (TransportNotice $n) => [
                'id' => $n->id,
                'notice_type' => $n->notice_type,
                'message' => $n->message,
                'created_at' => $n->created_at?->toISOString(),
            ]);

        // Next bus finder: matching stops at or after a chosen time
        $nextBuses = [];
        if (! empty($filters['stop'])) {
            $afterTime = ! empty($filters['after_time']) ? $filters['after_time'].':00' : now()->format('H:i:s');
            $nextBuses = RouteStop::with('route')
                ->where('stop_name', 'like', "%{$filters['stop']}%")
                ->where('arrival_time', '>=', $afterTime)
                ->when($filters['day_type'] ?? null, fn ($q, $v) => $q->whereHas('route', fn ($r) => $r->where('day_type', $v)))
                ->when($filters['direction'] ?? null, fn ($q, $v) => $q->whereHas('route', fn ($r) => $r->where('direction', $v)))
                ->orderBy('arrival_time')
                ->limit(10)
                ->get()
                ->map(fn (RouteStop $s) => [
                    'stop_id' => $s->id,
                    'stop_name' => $s->stop_name,
                    'arrival_time' => substr((string) $s->arrival_time, 0, 5),
                    'route_id' => $s->transport_route_id,
                    'route_name' => $s->route?->route_name,
                    'day_type' => $s->route?->day_type,
                    'direction' => $s->route?->direction,
                ]);
        }

        $dayTypes = TransportRoute::distinct()->orderBy('day_type')->pluck('day_type');
        $directions = TransportRoute::distinct()->orderBy('direction')->pluck('direction');
        $allStops = RouteStop::distinct()->orderBy('stop_name')->pluck('stop_name');

        return Inertia::render('transport/index', [
            'routes' => $routes,
            'globalNotices' => $globalNotices,
            'nextBuses' => $nextBuses,
            'dayTypes' => $dayTypes,
            'directions' => $directions,
            'allStops' => $allStops,
            'filters' => $filters,
            'isAdmin' => $user->isAdmin(),
        ]);
    }

    public function toggleFavorite(Request $request, TransportRoute $transportRoute)
    {
        $userId = $request->user()->id;

        $exists = DB::table('transport_favorites')
            ->where('user_id', $userId)
            ->where('transport_route_id', $transportRoute->id)
            ->exists();

        if ($exists) {
            DB::table('transport_favorites')
                ->where('user_id', $userId)
                ->where('transport_route_id', $transportRoute->id)
                ->delete();
        } else {
            DB::table('transport_favorites')->insert([
                'user_id' => $userId,
                'transport_route_id' => $transportRoute->id,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        return back();
    }

    // Admin: create a bus route
    public function store(Request $request)
    {
        $validated = $request->validate([
            'route_name' => 'required|string|max:150',
            'day_type' => 'required|string|max:50',
            'direction' => 'required|string|max:100',
        ]);

        TransportRoute::create($validated);

        return back()->with('success', 'Route created.');
    }

    // Admin: delete a bus route
    public function destroy(TransportRoute $transportRoute)
    {
        $transportRoute->delete();

        return back()->with('success', 'Route deleted.');
    }

    // Admin: add an ordered stop to a route
    public function storeStop(Request $request, TransportRoute $transportRoute)
    {
        $validated = $request->validate([
            'stop_name' => 'required|string|max:150',
            'stop_order' => 'required|integer|min:1',
            'arrival_time' => 'required|date_format:H:i',
        ]);

        $transportRoute->stops()->create($validated);

        return back()->with('success', 'Stop added.');
    }

    // Admin: remove a stop
    public function destroyStop(RouteStop $routeStop)
    {
        $routeStop->delete();

        return back()->with('success', 'Stop removed.');
    }
}
