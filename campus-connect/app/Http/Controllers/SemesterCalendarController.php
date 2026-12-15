<?php

namespace App\Http\Controllers;

use App\Models\SemesterCalendar;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class SemesterCalendarController extends Controller
{
    public function index(Request $request)
    {
        $user = Auth::user();

        $calendars = SemesterCalendar::where('status', '!=', 'draft')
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

        return Inertia::render('SemesterInformation/Calendar', [
            'calendars' => $calendars,
            'filters' => [
                'academic_session' => $request->academic_session,
                'semester' => $request->semester,
            ],
        ]);
    }
}
