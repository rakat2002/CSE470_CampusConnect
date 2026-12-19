<?php

namespace App\Console\Commands;

use App\Models\Event;
use App\Notifications\EventNotification;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('app:send-event-reminders')]
#[Description('Send reminders to registered students one day before events')]
class SendEventReminders extends Command
{
    public function handle(): int
    {
        $tomorrow = now(Event::TIMEZONE)->addDay()->toDateString();

        $events = Event::where('status', 'published')
            ->whereDate('event_date', $tomorrow)
            ->whereNull('reminder_sent_at')
            ->with('activeRegistrations.student')
            ->get();

        $reminderCount = 0;

        foreach ($events as $event) {
            foreach ($event->activeRegistrations as $registration) {
                if ($registration->student) {
                    $registration->student->notify(
                        new EventNotification(
                            "Reminder: Your registered event \"{$event->title}\" is tomorrow ({$event->event_date->format('d M Y')}) at {$event->venue}!",
                            (int) $event->id
                        )
                    );

                    $reminderCount++;
                }
            }

            $event->update([
                'reminder_sent_at' => now(Event::TIMEZONE),
            ]);
        }

        $this->info("Sent {$reminderCount} event reminder(s).");

        return self::SUCCESS;
    }
}
