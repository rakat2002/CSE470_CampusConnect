<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Room extends Model
{
    protected $fillable = [
        'building',
        'floor',
        'block',
        'room_number',
        'room_type',
        'capacity',
    ];

    public function classSchedules(): HasMany
    {
        return $this->hasMany(ClassSchedule::class);
    }

    public function specialReservations(): HasMany
    {
        return $this->hasMany(SpecialReservation::class);
    }
}
