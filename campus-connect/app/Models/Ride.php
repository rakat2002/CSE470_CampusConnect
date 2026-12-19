<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class Ride extends Model
{
    protected $fillable = [
        'driver_id',
        'origin',
        'destination',
        'ride_date',
        'ride_time',
        'available_seats',
        'cost_per_seat',
        'notes',
        'status',
        'is_hidden',
    ];

    protected function casts(): array
    {
        return [
            'ride_date' => 'date',
            'available_seats' => 'integer',
            'cost_per_seat' => 'decimal:2',
            'is_hidden' => 'boolean',
        ];
    }

    // Allows shared ContentReportController to check ownership using $target->user_id
    public function getUserIdAttribute(): int
    {
        return (int) $this->driver_id;
    }

    public function driver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'driver_id');
    }

    public function seatRequests(): HasMany
    {
        return $this->hasMany(SeatRequest::class);
    }

    public function reports(): MorphMany
    {
        return $this->morphMany(ContentReport::class, 'reportable');
    }
}
