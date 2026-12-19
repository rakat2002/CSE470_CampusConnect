<?php

namespace App\Http\Controllers;

use App\Models\Event;
use App\Models\EventRegistration;
use App\Models\EventReport;
use App\Notifications\EventNotification;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class EventController extends Controller
{
    public function index(Request $request): Response
    {
        $today = now(Event::TIMEZONE)->toDateString();

        $events = Event::with('organizer:id,name')
            ->withCount('activeRegistrations')
            ->where('status', 'published')
            ->whereDate('event_date', '>=', $today)
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = $request->string('search')->toString();
                $query->where(function ($q) use ($search) {
                    $q->where('title', 'like', '%'.$search.'%')
                        ->orWhere('description', 'like', '%'.$search.'%')
                        ->orWhere('venue', 'like', '%'.$search.'%');
                });
            })
            ->when($request->filled('category'), function ($query) use ($request) {
                $query->where('category', $request->string('category')->toString());
            })
            ->when($request->filled('date'), function ($query) use ($request) {
                $query->whereDate('event_date', $request->string('date')->toString());
            })
            ->orderBy('event_date')
            ->orderBy('start_time')
            ->get();

        $notifications = Auth::user()
            ->unreadNotifications()
            ->where('type', EventNotification::class)
            ->latest()
            ->take(10)
            ->get();

        return Inertia::render('Events/Index', [
            'events' => $events,
            'categories' => Event::CATEGORIES,
            'filters' => $request->only(['search', 'category', 'date']),
            'notifications' => $notifications,
        ]);
    }

    public function mine(): Response
    {
        $user = Auth::user();

        $events = Event::withCount('activeRegistrations')
            ->where('user_id', $user->id)
            ->latest()
            ->get();

        $registrations = EventRegistration::with([
            'event' => fn ($query) => $query
                ->with('organizer:id,name')
                ->withCount('activeRegistrations'),
        ])
            ->where('user_id', $user->id)
            ->latest()
            ->get();

        $notifications = $user->unreadNotifications()
            ->where('type', EventNotification::class)
            ->latest()
            ->take(20)
            ->get();

        return Inertia::render('Events/Mine', [
            'events' => $events,
            'registrations' => $registrations,
            'notifications' => $notifications,
        ]);
    }

    public function markNotificationsRead(): RedirectResponse
    {
        Auth::user()
            ->unreadNotifications()
            ->where('type', EventNotification::class)
            ->update(['read_at' => now()]);

        return back()->with('success', 'Notifications marked as read.');
    }

    public function create(): Response
    {
        return Inertia::render('Events/Form', [
            'event' => null,
            'activeRegistrationsCount' => 0,
            'categories' => Event::CATEGORIES,
            'isAdmin' => Auth::user()->isAdmin(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validateEvent($request);

        if ($request->hasFile('banner_image')) {
            $data['banner_image'] = $request->file('banner_image')
                ->store('events', 'public');
        }

        $isAdmin = Auth::user()->isAdmin();

        $data['user_id'] = Auth::id();
        $data['status'] = $isAdmin ? 'published' : 'pending';

        $event = Event::create($data);

        if ($isAdmin) {
            return redirect()->route('events.show', $event)
                ->with('success', 'University event created and published directly.');
        }

        return redirect()->route('events.mine')
            ->with('success', 'Your event has been submitted for admin approval.');
    }

    public function show(Event $event): Response
    {
        $user = Auth::user();

        if (
            ! in_array($event->status, ['published', 'completed', 'cancelled'], true)
            && $event->user_id !== $user->id
            && ! $user->isAdmin()
        ) {
            abort(404);
        }

        $event->load('organizer:id,name,student_id,department');
        $event->loadCount('activeRegistrations');

        $registration = $event->registrations()
            ->where('user_id', $user->id)
            ->first();

        $hasReported = $event->reports()
            ->where('user_id', $user->id)
            ->exists();

        $seatsLeft = max(0, $event->capacity - $event->active_registrations_count);
        $isFull = $seatsLeft <= 0;
        $deadlinePassed = $event->isDeadlinePassed();
        $isOrganizer = $event->user_id === $user->id;
        $isAdmin = $user->isAdmin();

        return Inertia::render('Events/Show', [
            'event' => $event,
            'registration' => $registration,
            'seatsLeft' => $seatsLeft,
            'isFull' => $isFull,
            'deadlinePassed' => $deadlinePassed,
            'isOrganizer' => $isOrganizer,
            'isAdmin' => $isAdmin,
            'canManage' => $isOrganizer || $isAdmin,
            'hasReported' => $hasReported,
        ]);
    }

    public function edit(Event $event): Response
    {
        $this->authorizeOrganizer($event);

        abort_if(
            in_array($event->status, ['cancelled', 'completed', 'rejected'], true),
            403,
            'This event can no longer be edited.'
        );

        return Inertia::render('Events/Form', [
            'event' => $event,
            'activeRegistrationsCount' => $event->activeRegistrations()->count(),
            'categories' => Event::CATEGORIES,
            'isAdmin' => Auth::user()->isAdmin(),
        ]);
    }

    public function update(Request $request, Event $event): RedirectResponse
    {
        $this->authorizeOrganizer($event);

        abort_if(
            in_array($event->status, ['cancelled', 'completed', 'rejected'], true),
            403,
            'This event can no longer be edited.'
        );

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

        // Reset reminder if the event date moved to a different date
        if ($event->event_date->format('Y-m-d') !== $data['event_date']) {
            $data['reminder_sent_at'] = null;
        }

        $event->update($data);

        if ($scheduleChanged) {
            $this->notifyRegistrants(
                $event,
                "The date, time, or venue of \"{$event->title}\" has changed. Updated schedule: {$event->event_date->format('d M Y')}, {$data['start_time']}–{$data['end_time']} at {$data['venue']}."
            );
        }

        return redirect()->route('events.show', $event)
            ->with('success', 'Event updated successfully.');
    }

    public function register(Event $event): RedirectResponse
    {
        DB::transaction(function () use ($event) {
            $lockedEvent = Event::whereKey($event->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedEvent->status !== 'published') {
                throw ValidationException::withMessages([
                    'registration' => 'This event is not accepting registrations.',
                ]);
            }

            if ($lockedEvent->isDeadlinePassed()) {
                throw ValidationException::withMessages([
                    'registration' => 'The registration deadline has passed.',
                ]);
            }

            $existing = EventRegistration::where('event_id', $lockedEvent->id)
                ->where('user_id', Auth::id())
                ->first();

            if ($existing && $existing->status === 'registered') {
                throw ValidationException::withMessages([
                    'registration' => 'You are already registered for this event.',
                ]);
            }

            if ($lockedEvent->activeRegistrations()->count() >= $lockedEvent->capacity) {
                throw ValidationException::withMessages([
                    'registration' => 'Sorry, this event is full.',
                ]);
            }

            if ($existing) {
                $existing->update(['status' => 'registered']);
            } else {
                EventRegistration::create([
                    'event_id' => $lockedEvent->id,
                    'user_id' => Auth::id(),
                    'status' => 'registered',
                ]);
            }
        });

        return back()->with('success', 'You have successfully registered for this event.');
    }

    public function cancelRegistration(Event $event): RedirectResponse
    {
        if ($event->status !== 'published') {
            return back()->with('error', 'Registrations cannot be modified for this event.');
        }

        $registration = $event->registrations()
            ->where('user_id', Auth::id())
            ->where('status', 'registered')
            ->firstOrFail();

        if ($event->isDeadlinePassed()) {
            return back()->with(
                'error',
                'You can no longer cancel your registration after the deadline.'
            );
        }

        $registration->update(['status' => 'cancelled']);

        return back()->with('success', 'Your registration has been cancelled and one seat is now free.');
    }

    public function attendees(Event $event): Response
    {
        $this->authorizeOrganizer($event);

        $attendees = $event->activeRegistrations()
            ->with('student:id,name,student_id,department')
            ->latest()
            ->get()
            ->map(fn (EventRegistration $registration) => [
                'id' => $registration->student->id,
                'name' => $registration->student->name,
                'student_id' => $registration->student->student_id,
                'department' => $registration->student->department,
                'registered_at' => $registration->created_at,
            ]);

        return Inertia::render('Events/Attendees', [
            'event' => $event,
            'attendees' => $attendees,
        ]);
    }

    public function cancel(Event $event): RedirectResponse
    {
        $this->authorizeOrganizer($event);

        if (in_array($event->status, ['cancelled', 'completed'], true)) {
            return back()->with('error', 'This event cannot be cancelled.');
        }

        $event->update(['status' => 'cancelled']);

        $this->notifyRegistrants(
            $event,
            "The event \"{$event->title}\" has been cancelled by its organizer."
        );

        return redirect()->route('events.mine')
            ->with('success', 'Event cancelled and all registered students have been notified.');
    }

    public function report(Request $request, Event $event): RedirectResponse
    {
        abort_unless($event->status === 'published', 404);
        abort_if($event->user_id === Auth::id(), 403, 'You cannot report your own event.');

        $data = $request->validate([
            'reason' => 'required|string|min:10|max:2000',
        ]);

        $report = EventReport::firstOrCreate(
            [
                'event_id' => $event->id,
                'user_id' => Auth::id(),
            ],
            [
                'reason' => $data['reason'],
                'status' => 'pending',
            ]
        );

        if (! $report->wasRecentlyCreated) {
            return back()->with('success', 'You have already reported this event. An administrator is reviewing it.');
        }

        return back()->with('success', 'Your report has been submitted to the admin.');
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

    private function authorizeOrganizer(Event $event): void
    {
        abort_unless(
            $event->user_id === Auth::id() || Auth::user()->isAdmin(),
            403
        );
    }

    private function notifyRegistrants(Event $event, string $message): void
    {
        $users = $event->activeRegistrations()
            ->with('student')
            ->get()
            ->pluck('student')
            ->filter();

        if ($users->isNotEmpty()) {
            Notification::send(
                $users,
                new EventNotification($message, $event->id)
            );
        }
    }
}
