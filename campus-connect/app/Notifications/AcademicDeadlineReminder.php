<?php

namespace App\Notifications;

use App\Models\AcademicEvent;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class AcademicDeadlineReminder extends Notification
{
    use Queueable;

    public function __construct(
        public AcademicEvent $event
    ) {
    }

    public function via(object $notifiable): array
    {
        return ['database'];
    }

    public function toArray(object $notifiable): array
    {
        return [
            'title' => 'Upcoming Academic Deadline',
            'message' => $this->event->title . ' is approaching.',
            'event_id' => $this->event->id,
            'event_date' => $this->event->event_date->format('Y-m-d'),
            'event_type' => $this->event->event_type,
        ];
    }
}
