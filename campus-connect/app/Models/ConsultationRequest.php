<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ConsultationRequest extends Model
{
    protected $fillable = [
        'faculty_profile_id',
        'consultation_slot_id',
        'student_id',
        'requested_date',
        'topic',
        'message',
        'status',
        'faculty_note',
        'rescheduled_date',
        'rescheduled_time',
    ];

    protected function casts(): array
    {
        return [
            'requested_date' => 'date',
            'rescheduled_date' => 'date',
        ];
    }

    public function facultyProfile(): BelongsTo
    {
        return $this->belongsTo(FacultyProfile::class);
    }

    public function slot(): BelongsTo
    {
        return $this->belongsTo(ConsultationSlot::class, 'consultation_slot_id');
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id');
    }
}
