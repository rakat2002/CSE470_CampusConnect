<?php

namespace App\Notifications;

use App\Models\SemesterCalendar;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class SemesterCalendarUpdated extends Notification
{
    use Queueable;

    public function __construct(
        public SemesterCalendar $calendar
    ) {
    }

    public function via(object $notifiable): array
    {
        return ['database'];
    }

    public function toArray(object $notifiable): array
    {
        return [
            'title' => 'Semester Calendar Updated',
            'message' => $this->calendar->title . ' has been updated.',
            'calendar_id' => $this->calendar->id,
            'academic_session' => $this->calendar->academic_session,
            'semester' => $this->calendar->semester,
            'start_date' => $this->calendar->start_date
                ? $this->calendar->start_date->format('Y-m-d')
                : null,
        ];
    }
}
