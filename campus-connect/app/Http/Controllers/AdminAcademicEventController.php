<?php

namespace App\Http\Controllers;

use App\Models\AcademicEvent;
use App\Models\User;
use App\Notifications\AcademicEventUpdated;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Notification;
use Inertia\Inertia;

class AdminAcademicEventController extends Controller
{
    public function index()
    {
        return Inertia::render('admin/academic-events', [
            'events' => AcademicEvent::latest()->get(),
        ]);
    }

    private function validateEvent(Request $request): array
    {
        return $request->validate([
            'title' => 'required|string|max:255',
            'event_type' => 'required|in:deadline,exam',
            'exam_type' => 'nullable|in:midterm,final',
            'department' => 'nullable|string|max:255',
            'academic_session' => 'required|string|max:255',
            'semester' => 'required|string|max:255',
            'description' => 'nullable|string',
            'event_date' => 'required|date',
            'end_date' => 'nullable|date|after_or_equal:event_date',
            'start_time' => 'nullable',
            'end_time' => 'nullable',
            'venue' => 'nullable|string|max:255',
            'reminder_days' => 'required|integer|min:0|max:30',
        ]);
    }

    public function store(Request $request)
    {
        $data = $this->validateEvent($request);

        AcademicEvent::create($data + [
            'status' => 'draft',
        ]);

        return back()->with(
            'success',
            'Academic event created successfully.'
        );
    }

    public function update(Request $request, AcademicEvent $academicEvent)
    {
        $data = $this->validateEvent($request);

        $dateChanged = $academicEvent->event_date->format('Y-m-d')
            !== $data['event_date'];

        $reminderSettingsChanged = $dateChanged
            || (int) $academicEvent->reminder_days
                !== (int) $data['reminder_days'];

        $wasPublished = in_array(
            $academicEvent->status,
            ['published', 'updated']
        );

        $academicEvent->update($data);

        if ($reminderSettingsChanged) {
            $academicEvent->update([
                'reminder_sent_at' => null,
            ]);
        }

        if ($dateChanged && $wasPublished) {
            $academicEvent->update([
                'status' => 'updated',
            ]);

            $this->notifyStudents($academicEvent);
        }

        return back()->with(
            'success',
            'Academic event updated successfully.'
        );
    }

    public function publish(AcademicEvent $academicEvent)
    {
        $academicEvent->update([
            'status' => 'published',
        ]);

        $this->notifyStudents($academicEvent);

        return back()->with(
            'success',
            'Academic event published successfully.'
        );
    }

    private function notifyStudents(AcademicEvent $academicEvent): void
    {
        $users = User::where('role', '!=', 'admin')
            ->when($academicEvent->department, function ($query) use ($academicEvent) {
                $query->where(
                    'department',
                    $academicEvent->department
                );
            })
            ->get();

        Notification::send(
            $users,
            new AcademicEventUpdated($academicEvent)
        );
    }
}
