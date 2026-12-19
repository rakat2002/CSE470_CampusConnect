<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class FacultyProfile extends Model
{
    protected $fillable = [
        'user_id',
        'name',
        'department',
        'designation',
        'email',
        'office_location',
        'courses',
        'research_interests',
        'consultation_days',
        'consultation_hours',
        'is_verified',
    ];

    protected function casts(): array
    {
        return [
            'is_verified' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function consultationSlots(): HasMany
    {
        return $this->hasMany(ConsultationSlot::class)->orderBy('day_of_week')->orderBy('start_time');
    }

    public function unavailabilities(): HasMany
    {
        return $this->hasMany(FacultyUnavailability::class)->orderBy('unavailable_date');
    }

    public function consultationRequests(): HasMany
    {
        return $this->hasMany(ConsultationRequest::class)->latest();
    }
}
