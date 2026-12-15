<?php

namespace App\Console\Commands;

use App\Models\AcademicEvent;
use App\Models\User;
use App\Notifications\AcademicDeadlineReminder;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Notification;

class SendAcademicDeadlineReminders extends Command
{
    protected $signature = 'academic:send-deadline-reminders';

    protected $description = 'Send academic deadline reminders to students';

    public function handle(): int
    {
        $today = now()->toDateString();

        $events = AcademicEvent::where('event_type', 'deadline')
            ->whereIn('status', ['published', 'updated'])
            ->whereNull('reminder_sent_at')
            ->get();

        foreach ($events as $event) {
            $reminderDate = $event->event_date
                ->copy()
                ->subDays((int) $event->reminder_days)
                ->toDateString();

            if ($reminderDate !== $today) {
                continue;
            }

            $students = User::where('role', '!=', 'admin')
                ->when($event->department, function ($query) use ($event) {
                    $query->where('department', $event->department);
                })
                ->get();

            if ($students->isEmpty()) {
                continue;
            }

            Notification::send(
                $students,
                new AcademicDeadlineReminder($event)
            );

            $event->update([
                'reminder_sent_at' => now(),
            ]);

            $this->info('Reminder sent: ' . $event->title);
        }

        return self::SUCCESS;
    }
}
