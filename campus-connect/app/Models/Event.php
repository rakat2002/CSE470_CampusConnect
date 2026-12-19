<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Event extends Model
{
    public const TIMEZONE = 'Asia/Dhaka';

    public const CATEGORIES = [
        'Workshop',
        'Seminar',
        'Cultural',
        'Sports',
        'Technology',
        'Career',
        'Competition',
        'Other',
    ];

    protected $fillable = [
        'user_id',
        'title',
        'description',
        'category',
        'event_date',
        'start_time',
        'end_time',
        'venue',
        'banner_image',
        'capacity',
        'registration_deadline',
        'status',
        'rejection_reason',
        'reminder_sent_at',
    ];

    protected $appends = [
        'banner_url',
        'is_deadline_passed',
        'registration_deadline_local',
    ];

    protected function casts(): array
    {
        return [
            'event_date' => 'date',
            'registration_deadline' => 'datetime',
            'reminder_sent_at' => 'datetime',
            'capacity' => 'integer',
        ];
    }

    public function organizer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function registrations(): HasMany
    {
        return $this->hasMany(EventRegistration::class);
    }

    public function reports(): HasMany
    {
        return $this->hasMany(EventReport::class);
    }

    public function activeRegistrations(): HasMany
    {
        return $this->hasMany(EventRegistration::class)
            ->where('status', 'registered');
    }

    /**
     * Interpret the stored registration deadline in campus timezone (Asia/Dhaka).
     * Avoids a 6-hour skew when config('app.timezone') is UTC.
     */
    public function deadlineAt(): CarbonImmutable
    {
        return CarbonImmutable::parse(
            $this->registration_deadline->format('Y-m-d H:i:s'),
            self::TIMEZONE
        );
    }

    /**
     * Interpret the event start date + time in campus timezone (Asia/Dhaka).
     */
    public function startsAt(): CarbonImmutable
    {
        return CarbonImmutable::parse(
            $this->event_date->format('Y-m-d').' '.substr((string) $this->start_time, 0, 5),
            self::TIMEZONE
        );
    }

    public function isDeadlinePassed(): bool
    {
        return now(self::TIMEZONE)->greaterThanOrEqualTo($this->deadlineAt());
    }

    public function getBannerUrlAttribute(): ?string
    {
        return $this->banner_image
            ? asset('storage/'.$this->banner_image)
            : null;
    }

    public function getIsDeadlinePassedAttribute(): bool
    {
        if (! $this->registration_deadline) {
            return false;
        }

        return $this->isDeadlinePassed();
    }

    public function getRegistrationDeadlineLocalAttribute(): ?string
    {
        return $this->registration_deadline
            ? $this->registration_deadline->format('Y-m-d\TH:i')
            : null;
    }
}
