<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SpecialReservation extends Model
{
    protected $fillable = [
        'room_id',
        'reservation_date',
        'time_slot_id',
        'reservation_type',
        'title',
    ];

    protected $casts = [
        'reservation_date' => 'date',
    ];

    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class);
    }

    public function timeSlot(): BelongsTo
    {
        return $this->belongsTo(TimeSlot::class);
    }
}