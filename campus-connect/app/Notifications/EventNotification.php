<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class EventNotification extends Notification
{
    use Queueable;

    public function __construct(
        public string $message,
        public ?int $eventId = null
    ) {}

    public function via(object $notifiable): array
    {
        return ['database'];
    }

    public function toDatabase(object $notifiable): array
    {
        return [
            'message' => $this->message,
            'event_id' => $this->eventId,
            'url' => $this->eventId
                ? route('events.show', $this->eventId)
                : route('events.index'),
        ];
    }
}
