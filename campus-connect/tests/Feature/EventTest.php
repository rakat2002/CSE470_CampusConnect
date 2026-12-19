<?php

use App\Models\Event;
use App\Models\EventRegistration;
use App\Models\EventReport;
use App\Models\User;
use App\Notifications\EventNotification;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Notification;

beforeEach(function () {
    $this->withoutVite();
    $this->travelTo(CarbonImmutable::parse('2026-12-19 10:00', Event::TIMEZONE));

    $this->admin = User::factory()->create(['role' => 'admin']);
    $this->organizer = User::factory()->create(['role' => 'student']);
    $this->studentA = User::factory()->create(['role' => 'student']);
    $this->studentB = User::factory()->create(['role' => 'student']);
});

function validEventPayload(array $overrides = []): array
{
    return array_merge([
        'title' => 'Laravel Workshop',
        'description' => 'Hands-on session covering routing, Eloquent, and Inertia.',
        'category' => 'Workshop',
        'event_date' => '2026-12-25',
        'start_time' => '14:00',
        'end_time' => '16:00',
        'venue' => 'Auditorium, Building B',
        'capacity' => 2,
        'registration_deadline' => '2026-12-24T18:00',
    ], $overrides);
}

test('student submitted event starts pending and is hidden from search until admin approves it', function () {
    Notification::fake();

    $this->actingAs($this->organizer)
        ->post(route('events.store'), validEventPayload())
        ->assertRedirect(route('events.mine'));

    $event = Event::firstOrFail();
    expect($event->status)->toBe('pending')
        ->and($event->user_id)->toBe($this->organizer->id);

    // Not visible in search or detail page to other students
    $this->actingAs($this->studentA)
        ->get(route('events.index', ['search' => 'Laravel Workshop']))
        ->assertOk()
        ->assertDontSee('Laravel Workshop');

    $this->actingAs($this->studentA)
        ->get(route('events.show', $event))
        ->assertNotFound();

    // Admin approves -> organizer notified and event becomes searchable
    $this->actingAs($this->admin)
        ->patch(route('admin.events.approve', $event))
        ->assertRedirect();

    expect($event->fresh()->status)->toBe('published');
    Notification::assertSentTo($this->organizer, EventNotification::class);

    $this->actingAs($this->studentA)
        ->get(route('events.index', ['search' => 'Laravel Workshop', 'category' => 'Workshop', 'date' => '2026-12-25']))
        ->assertOk()
        ->assertSee('Laravel Workshop');
});

test('admin created event is published directly', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.events.store'), validEventPayload(['title' => 'University Convocation']))
        ->assertRedirect();

    $event = Event::where('title', 'University Convocation')->firstOrFail();
    expect($event->status)->toBe('published')
        ->and($event->user_id)->toBe($this->admin->id);
});

test('admin can reject a pending event with a reason and notify the organizer', function () {
    Notification::fake();

    $event = Event::create(array_merge(validEventPayload(), [
        'user_id' => $this->organizer->id,
        'status' => 'pending',
    ]));

    $this->actingAs($this->admin)
        ->patch(route('admin.events.reject', $event), [
            'rejection_reason' => 'Incomplete venue details provided.',
        ])
        ->assertRedirect();

    $event->refresh();
    expect($event->status)->toBe('rejected')
        ->and($event->rejection_reason)->toBe('Incomplete venue details provided.');

    Notification::assertSentTo($this->organizer, EventNotification::class);
});

test('registration deadline must be before the event start time', function () {
    $this->actingAs($this->organizer)
        ->post(route('events.store'), validEventPayload([
            'event_date' => '2026-12-25',
            'start_time' => '14:00',
            'end_time' => '16:00',
            'registration_deadline' => '2026-12-25T14:00',
        ]))
        ->assertSessionHasErrors('registration_deadline');
});

test('registrations respect capacity, prevent duplicates, and cancelling frees a seat', function () {
    $event = Event::create(array_merge(validEventPayload(['capacity' => 1]), [
        'user_id' => $this->organizer->id,
        'status' => 'published',
    ]));

    // Student A registers
    $this->actingAs($this->studentA)
        ->post(route('events.register', $event))
        ->assertRedirect();

    // Student A cannot register twice
    $this->actingAs($this->studentA)
        ->post(route('events.register', $event))
        ->assertSessionHasErrors('registration');

    // Event is full -> Student B is blocked
    $this->actingAs($this->studentB)
        ->post(route('events.register', $event))
        ->assertSessionHasErrors('registration');

    expect($event->activeRegistrations()->count())->toBe(1);

    // Student A cancels -> frees one seat
    $this->actingAs($this->studentA)
        ->patch(route('events.registration.cancel', $event))
        ->assertRedirect();

    expect($event->activeRegistrations()->count())->toBe(0);

    // Student B can now register
    $this->actingAs($this->studentB)
        ->post(route('events.register', $event))
        ->assertRedirect();

    expect($event->activeRegistrations()->count())->toBe(1);
});

test('registration and cancellation are blocked after the deadline in campus time', function () {
    $event = Event::create(array_merge(validEventPayload([
        'event_date' => '2026-12-20',
        'start_time' => '14:00',
        'end_time' => '16:00',
        'registration_deadline' => '2026-12-19 12:00:00',
    ]), [
        'user_id' => $this->organizer->id,
        'status' => 'published',
    ]));

    // Before deadline (10:00 Asia/Dhaka) -> Student A registers
    $this->actingAs($this->studentA)
        ->post(route('events.register', $event))
        ->assertRedirect();

    // Move to exact deadline (12:00 Asia/Dhaka)
    $this->travelTo(CarbonImmutable::parse('2026-12-19 12:00', Event::TIMEZONE));

    // Student B blocked from registering
    $this->actingAs($this->studentB)
        ->post(route('events.register', $event))
        ->assertSessionHasErrors('registration');

    // Student A blocked from cancelling after deadline
    $this->actingAs($this->studentA)
        ->patch(route('events.registration.cancel', $event))
        ->assertSessionHas('error');

    expect($event->activeRegistrations()->count())->toBe(1);
});

test('capacity cannot be reduced below active registrations', function () {
    $event = Event::create(array_merge(validEventPayload(['capacity' => 2]), [
        'user_id' => $this->organizer->id,
        'status' => 'published',
    ]));

    EventRegistration::create(['event_id' => $event->id, 'user_id' => $this->studentA->id, 'status' => 'registered']);
    EventRegistration::create(['event_id' => $event->id, 'user_id' => $this->studentB->id, 'status' => 'registered']);

    $this->actingAs($this->organizer)
        ->put(route('events.update', $event), validEventPayload(['capacity' => 1]))
        ->assertSessionHasErrors('capacity');

    expect($event->fresh()->capacity)->toBe(2);
});

test('organizer permissions are enforced and schedule updates notify registered students', function () {
    Notification::fake();

    $event = Event::create(array_merge(validEventPayload(), [
        'user_id' => $this->organizer->id,
        'status' => 'published',
    ]));

    EventRegistration::create(['event_id' => $event->id, 'user_id' => $this->studentA->id, 'status' => 'registered']);
    EventRegistration::create(['event_id' => $event->id, 'user_id' => $this->studentB->id, 'status' => 'cancelled']);

    // Non-organizer cannot edit, cancel, or view attendees
    $this->actingAs($this->studentA)->get(route('events.edit', $event))->assertForbidden();
    $this->actingAs($this->studentA)->get(route('events.attendees', $event))->assertForbidden();
    $this->actingAs($this->studentA)->patch(route('events.cancel', $event))->assertForbidden();

    // Organizer can view attendees
    $this->actingAs($this->organizer)->get(route('events.attendees', $event))->assertOk();

    // Changing venue notifies active registrant only
    $this->actingAs($this->organizer)
        ->put(route('events.update', $event), validEventPayload(['venue' => 'Main Hall']))
        ->assertRedirect(route('events.show', $event));

    Notification::assertSentTo($this->studentA, EventNotification::class);
    Notification::assertNotSentTo($this->studentB, EventNotification::class);
});

test('cancelling an event notifies every registered student and blocks new registrations', function () {
    Notification::fake();

    $event = Event::create(array_merge(validEventPayload(), [
        'user_id' => $this->organizer->id,
        'status' => 'published',
    ]));

    EventRegistration::create(['event_id' => $event->id, 'user_id' => $this->studentA->id, 'status' => 'registered']);
    EventRegistration::create(['event_id' => $event->id, 'user_id' => $this->studentB->id, 'status' => 'registered']);

    $this->actingAs($this->organizer)
        ->patch(route('events.cancel', $event))
        ->assertRedirect(route('events.mine'));

    expect($event->fresh()->status)->toBe('cancelled');
    Notification::assertSentTo([$this->studentA, $this->studentB], EventNotification::class);

    $otherStudent = User::factory()->create(['role' => 'student']);
    $this->actingAs($otherStudent)
        ->post(route('events.register', $event))
        ->assertSessionHasErrors('registration');
});

test('past events are automatically completed and reminders are sent one day before', function () {
    Notification::fake();

    $pastEvent = Event::create(array_merge(validEventPayload([
        'title' => 'Past Event',
        'event_date' => '2026-12-18',
        'registration_deadline' => '2026-12-17 18:00:00',
    ]), [
        'user_id' => $this->organizer->id,
        'status' => 'published',
    ]));

    $tomorrowEvent = Event::create(array_merge(validEventPayload([
        'title' => 'Tomorrow Event',
        'event_date' => '2026-12-20',
        'registration_deadline' => '2026-12-19 18:00:00',
    ]), [
        'user_id' => $this->organizer->id,
        'status' => 'published',
    ]));

    EventRegistration::create(['event_id' => $tomorrowEvent->id, 'user_id' => $this->studentA->id, 'status' => 'registered']);

    $this->artisan('app:complete-past-events')->assertSuccessful();
    expect($pastEvent->fresh()->status)->toBe('completed');
    expect($tomorrowEvent->fresh()->status)->toBe('published');

    // Completed events reject registrations
    $this->actingAs($this->studentB)
        ->post(route('events.register', $pastEvent))
        ->assertSessionHasErrors('registration');

    // Reminder sent once
    $this->artisan('app:send-event-reminders')->assertSuccessful();
    Notification::assertSentTo($this->studentA, EventNotification::class);
    Notification::assertCount(1);

    // Running again does not duplicate reminder
    $this->artisan('app:send-event-reminders')->assertSuccessful();
    Notification::assertCount(1);
});

test('students can report published events and admin can remove them', function () {
    Notification::fake();

    $event = Event::create(array_merge(validEventPayload(), [
        'user_id' => $this->organizer->id,
        'status' => 'published',
    ]));

    // Organizer cannot report own event
    $this->actingAs($this->organizer)
        ->post(route('events.report', $event), ['reason' => 'Testing self report'])
        ->assertForbidden();

    // Student A reports event
    $this->actingAs($this->studentA)
        ->post(route('events.report', $event), ['reason' => 'This event contains spam and misleading info.'])
        ->assertRedirect();

    expect(EventReport::where('event_id', $event->id)->count())->toBe(1);

    // Admin removes event -> organizer notified with null event_id
    $this->actingAs($this->admin)
        ->delete(route('admin.events.destroy', $event))
        ->assertRedirect();

    expect(Event::find($event->id))->toBeNull();
    Notification::assertSentTo(
        $this->organizer,
        EventNotification::class,
        fn (EventNotification $notification) => $notification->eventId === null
    );
});
