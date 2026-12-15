<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AcademicEvent extends Model
{
    protected $fillable = [
        'title',
        'event_type',
        'exam_type',
        'department',
        'academic_session',
        'semester',
        'description',
        'event_date',
        'end_date',
        'start_time',
        'end_time',
        'venue',
        'reminder_days',
        'reminder_sent_at',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'event_date' => 'date',
            'end_date' => 'date',
            'reminder_sent_at' => 'datetime',
        ];
    }
}

