<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SemesterCalendar extends Model
{
    protected $fillable = [
        'title',
        'department',
        'academic_session',
        'semester',
        'start_date',
        'end_date',
        'class_dates',
        'holidays',
        'breaks',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date',
            'end_date' => 'date',
            'class_dates' => 'array',
            'holidays' => 'array',
            'breaks' => 'array',
        ];
    }
}
