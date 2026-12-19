<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\EventReport;
use App\Notifications\EventNotification;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class EventController extends Controller
{
    public function index(): Response
    {
        $events = Event::with('organizer:id,name,student_id,department')
            ->withCount('activeRegistrations')
            ->latest()
            ->get();

        $reports = EventReport::with([
            'event:id,title,status',
            'reporter:id,name,student_id',
        ])
            ->latest()
            ->get();

        return Inertia::render('admin/events', [
            'events' => $events,
            'reports' => $reports,
            'categories' => Event::CATEGORIES,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validateEvent($request);

        if ($request->hasFile('banner_image')) {
            $data['banner_image'] = $request->file('banner_image')
                ->store('events', 'public');
        }

        $data['user_id'] = Auth::id();
        $data['status'] = 'published';

        Event::create($data);

        return back()->with(
            'success',
            'University event created and published successfully.'
        );
    }

    public function approve(Event $event): RedirectResponse
    {
        if ($event->status !== 'pending') {
            return back()->with('error', 'Only pending events can be approved.');
        }

        $event->update([
            'status' => 'published',
            'rejection_reason' => null,
        ]);

        $this->notifyOrganizer(
            $event,
            "Your event \"{$event->title}\" has been approved and published.",
            $event->id
        );

        return back()->with('success', 'Event approved and published.');
    }

    public function reject(Request $request, Event $event): RedirectResponse
    {
        if ($event->status !== 'pending') {
            return back()->with('error', 'Only pending events can be rejected.');
        }

        $data = $request->validate([
            'rejection_reason' => 'required|string|min:5|max:2000',
        ]);

        $event->update([
            'status' => 'rejected',
            'rejection_reason' => $data['rejection_reason'],
        ]);

        $this->notifyOrganizer(
            $event,
            "Your event \"{$event->title}\" was rejected. Reason: {$data['rejection_reason']}",
            $event->id
        );

        return back()->with('success', 'Event rejected and organizer notified.');
    }

    public function update(Request $request, Event $event): RedirectResponse
    {
        if (in_array($event->status, ['cancelled', 'completed'], true)) {
            return back()->with('error', 'This event can no longer be edited.');
        }

        $data = $this->validateEvent($request, isUpdate: true);

        $activeCount = $event->activeRegistrations()->count();

        if ((int) $data['capacity'] < $activeCount) {
            throw ValidationException::withMessages([
                'capacity' => "Capacity cannot be lower than the {$activeCount} active registration(s).",
            ]);
        }

        $scheduleChanged =
            $event->event_date->format('Y-m-d') !== $data['event_date']
            || substr((string) $event->start_time, 0, 5) !== $data['start_time']
            || substr((string) $event->end_time, 0, 5) !== $data['end_time']
            || $event->venue !== $data['venue'];

        if ($request->hasFile('banner_image')) {
            if ($event->banner_image) {
                Storage::disk('public')->delete($event->banner_image);
            }

            $data['banner_image'] = $request->file('banner_image')
                ->store('events', 'public');
        } else {
            unset($data['banner_image']);
        }

        if ($event->event_date->format('Y-m-d') !== $data['event_date']) {
            $data['reminder_sent_at'] = null;
        }

        $event->update($data);

        if ($scheduleChanged) {
            $this->notifyRegistrants(
                $event,
                "The date, time, or venue of \"{$event->title}\" has changed. Updated schedule: {$event->event_date->format('d M Y')}, {$data['start_time']}–{$data['end_time']} at {$data['venue']}.",
                $event->id
            );
        }

        return back()->with('success', 'Event updated successfully.');
    }

    public function cancel(Event $event): RedirectResponse
    {
        if (in_array($event->status, ['cancelled', 'completed'], true)) {
            return back()->with('error', 'This event cannot be cancelled.');
        }

        $event->update(['status' => 'cancelled']);

        $this->notifyRegistrants(
            $event,
            "The event \"{$event->title}\" has been cancelled by the university.",
            $event->id
        );

        if ($event->user_id !== Auth::id()) {
            $this->notifyOrganizer(
                $event,
                "Your event \"{$event->title}\" has been cancelled by an administrator.",
                $event->id
            );
        }

        return back()->with('success', 'Event cancelled and registered students notified.');
    }

    public function destroy(Event $event): RedirectResponse
    {
        $title = $event->title;
        $banner = $event->banner_image;
        $isDifferentOrganizer = $event->user_id !== Auth::id();

        // Notify with null eventId so notification links point to /events instead of a deleted 404
        $this->notifyRegistrants(
            $event,
            "The event \"{$title}\" has been removed by the university.",
            null
        );

        if ($isDifferentOrganizer) {
            $this->notifyOrganizer(
                $event,
                "Your event \"{$title}\" has been removed by an administrator.",
                null
            );
        }

        if ($banner) {
            Storage::disk('public')->delete($banner);
        }

        $event->delete();

        return back()->with('success', 'Event removed successfully.');
    }

    public function reviewReport(Request $request, EventReport $eventReport): RedirectResponse
    {
        $data = $request->validate([
            'status' => 'required|in:reviewed,dismissed',
        ]);

        $eventReport->update([
            'status' => $data['status'],
        ]);

        return back()->with('success', 'Event report updated.');
    }

    private function validateEvent(Request $request, bool $isUpdate = false): array
    {
        $today = now(Event::TIMEZONE)->toDateString();

        $data = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'required|string',
            'category' => 'required|string|in:'.implode(',', Event::CATEGORIES),
            'event_date' => $isUpdate
                ? 'required|date'
                : 'required|date|after_or_equal:'.$today,
            'start_time' => 'required|date_format:H:i',
            'end_time' => 'required|date_format:H:i|after:start_time',
            'venue' => 'required|string|max:255',
            'capacity' => 'required|integer|min:1|max:10000',
            'registration_deadline' => 'required|date',
            'banner_image' => 'nullable|image|max:4096',
        ]);

        $eventStart = CarbonImmutable::parse(
            $data['event_date'].' '.$data['start_time'],
            Event::TIMEZONE
        );

        $deadline = CarbonImmutable::parse(
            $data['registration_deadline'],
            Event::TIMEZONE
        )->setTimezone(Event::TIMEZONE);

        if ($deadline->greaterThanOrEqualTo($eventStart)) {
            throw ValidationException::withMessages([
                'registration_deadline' => 'Registration deadline must be before the event start time.',
            ]);
        }

        $data['registration_deadline'] = $deadline->format('Y-m-d H:i:s');

        return $data;
    }

    private function notifyOrganizer(Event $event, string $message, ?int $eventId): void
    {
        $event->loadMissing('organizer');

        if ($event->organizer) {
            Notification::send(
                $event->organizer,
                new EventNotification($message, $eventId)
            );
        }
    }

    private function notifyRegistrants(Event $event, string $message, ?int $eventId): void
    {
        $users = $event->activeRegistrations()
            ->with('student')
            ->get()
            ->pluck('student')
            ->filter();

        if ($users->isNotEmpty()) {
            Notification::send(
                $users,
                new EventNotification($message, $eventId)
            );
        }
    }
}
