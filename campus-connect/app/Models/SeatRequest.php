<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SeatRequest extends Model
{
    protected $fillable = [
        'ride_id',
        'passenger_id',
        'seats_requested',
        'message',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'seats_requested' => 'integer',
        ];
    }

    public function ride(): BelongsTo
    {
        return $this->belongsTo(Ride::class);
    }

    public function passenger(): BelongsTo
    {
        return $this->belongsTo(User::class, 'passenger_id');
    }
}
