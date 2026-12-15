<?php

namespace App\Http\Controllers;

use App\Models\SemesterCalendar;
use App\Models\AcademicEvent;
use App\Notifications\AcademicEventUpdated;
use App\Notifications\AcademicDeadlineReminder;
use App\Notifications\SemesterCalendarUpdated;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class SemesterCalendarController extends Controller
{
    public function index(Request $request)
    {
        $user = Auth::user();

        $calendars = SemesterCalendar::whereIn('status', ['published', 'updated'])
            ->where(function ($query) use ($user) {
                $query->whereNull('department')
                    ->orWhere('department', $user->department);
            })
            ->when($request->filled('academic_session'), function ($query) use ($request) {
                $query->where('academic_session', $request->academic_session);
            })
            ->when($request->filled('semester'), function ($query) use ($request) {
                $query->where('semester', $request->semester);
            })
            ->orderBy('start_date')
            ->get();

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

        $notifications = $user->unreadNotifications()
            ->where(function ($query) {
                $query->where('type', AcademicEventUpdated::class)
                    ->orWhere('type', AcademicDeadlineReminder::class)
                    ->orWhere(function ($query) {
                        $query->where('type', SemesterCalendarUpdated::class)
                            ->whereNotNull('data->start_date');
                    });
            })
            ->latest()
            ->take(10)
            ->get();

        return Inertia::render('SemesterInformation/Calendar', [
            'calendars' => $calendars,
            'events' => $events,
            'filters' => [
                'event_type' => $request->event_type,
                'academic_session' => $request->academic_session,
                'semester' => $request->semester,
            ],
            'notifications' => $notifications,
        ]);
    }
}
