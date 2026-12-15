<?php

namespace App\Http\Controllers;

use App\Models\SemesterCalendar;
use App\Models\AcademicEvent;
use App\Models\User;
use App\Notifications\SemesterCalendarUpdated;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Notification;
use Inertia\Inertia;

class AdminSemesterCalendarController extends Controller
{
    public function index()
    {
        $calendars = SemesterCalendar::orderByDesc('created_at')->get();

        $events = AcademicEvent::latest()->get();

        return Inertia::render('admin/semester-calendars', [
            'calendars' => $calendars,
            'events' => $events,
        ]);
    }

    private function validateCalendar(Request $request): array
    {
        foreach (['class_dates', 'holidays', 'breaks'] as $field) {
            $value = $request->input($field);

            if (is_string($value)) {
                $request->merge([
                    $field => array_values(array_filter(
                        array_map(
                            'trim',
                            preg_split('/\r\n|\r|\n/', $value)
                        ),
                        fn ($item) => $item !== ''
                    )),
                ]);
            }
        }

        return $request->validate([
            'title' => 'required|string|max:255',
            'department' => 'nullable|string|max:255',
            'academic_session' => 'required|string|max:100',
            'semester' => 'required|string|max:100',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
            'class_dates' => 'nullable|array',
            'class_dates.*' => 'string',
            'holidays' => 'nullable|array',
            'holidays.*' => 'string',
            'breaks' => 'nullable|array',
            'breaks.*' => 'string',
        ]);
    }

    public function store(Request $request)
    {
        $data = $this->validateCalendar($request);

        $data['status'] = 'draft';

        SemesterCalendar::create($data);

        return redirect()
            ->route('admin.semester-calendars.index')
            ->with('success', 'Semester calendar saved as draft.');
    }

    public function update(Request $request, SemesterCalendar $semesterCalendar)
    {
        $data = $this->validateCalendar($request);

        $wasPublished = in_array(
            $semesterCalendar->status,
            ['published', 'updated']
        );

        $oldData = [
            'title' => $semesterCalendar->title,
            'academic_session' => $semesterCalendar->academic_session,
            'semester' => $semesterCalendar->semester,
            'start_date' => $semesterCalendar->start_date?->format('Y-m-d'),
            'end_date' => $semesterCalendar->end_date?->format('Y-m-d'),
            'class_dates' => $semesterCalendar->class_dates,
            'holidays' => $semesterCalendar->holidays,
            'breaks' => $semesterCalendar->breaks,
            'department' => $semesterCalendar->department,
        ];

        $semesterCalendar->update($data);
        $semesterCalendar->refresh();

        $newData = [
            'title' => $semesterCalendar->title,
            'academic_session' => $semesterCalendar->academic_session,
            'semester' => $semesterCalendar->semester,
            'start_date' => $semesterCalendar->start_date?->format('Y-m-d'),
            'end_date' => $semesterCalendar->end_date?->format('Y-m-d'),
            'class_dates' => $semesterCalendar->class_dates,
            'holidays' => $semesterCalendar->holidays,
            'breaks' => $semesterCalendar->breaks,
            'department' => $semesterCalendar->department,
        ];

        if ($wasPublished && $oldData != $newData) {
            $semesterCalendar->update([
                'status' => 'updated',
            ]);

            $users = User::where('role', '!=', 'admin')
                ->when($semesterCalendar->department, function ($query) use ($semesterCalendar) {
                    $query->where(
                        'department',
                        $semesterCalendar->department
                    );
                })
                ->get();

            Notification::send(
                $users,
                new SemesterCalendarUpdated($semesterCalendar->fresh())
            );
        }

        return redirect()
            ->route('admin.semester-calendars.index')
            ->with('success', 'Semester calendar updated.');
    }

    public function publish(SemesterCalendar $semesterCalendar)
    {
        if ($semesterCalendar->status === 'draft') {
            $semesterCalendar->update([
                'status' => 'published',
            ]);
        }

        return redirect()
            ->route('admin.semester-calendars.index')
            ->with('success', 'Semester calendar published.');
    }
}
