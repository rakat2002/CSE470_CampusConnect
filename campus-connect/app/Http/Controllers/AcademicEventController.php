<?php

namespace App\Http\Controllers;

use App\Models\AcademicEvent;
use App\Notifications\AcademicEventUpdated;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class AcademicEventController extends Controller
{
    public function index(Request $request)
    {
        $user = Auth::user();

        $events = AcademicEvent::whereIn('status', ['published', 'updated'])
            ->where(function ($query) use ($user) {
                $query->whereNull('department')
                    ->orWhere('department', $user->department);
            })
            ->when($request->filled('event_type'), function ($query) use ($request) {
                $query->where('event_type', $request->event_type);
            })
            ->when($request->filled('academic_session'), function ($query) use ($request) {
                $query->where('academic_session', $request->academic_session);
            })
            ->when($request->filled('semester'), function ($query) use ($request) {
                $query->where('semester', $request->semester);
            })
            ->orderBy('event_date')
            ->get();

        return Inertia::render('AcademicEvents/Index', [
            'events' => $events,
            'filters' => [
                'event_type' => $request->event_type,
                'academic_session' => $request->academic_session,
                'semester' => $request->semester,
            ],
            'notifications' => $user->unreadNotifications()
                ->where('type', AcademicEventUpdated::class)
                ->latest()
                ->take(10)
                ->get(),
        ]);
    }
}

