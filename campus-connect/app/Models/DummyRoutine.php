<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class DummyRoutine extends Model
{
    protected $fillable = [
        'user_id',
        'name',
        'semester',
        'notes',
        'preferred_days',
        'preferred_slots',
        'is_preferred',
    ];

    protected function casts(): array
    {
        return [
            'preferred_days' => 'array',
            'preferred_slots' => 'array',
            'is_preferred' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(DummyRoutineItem::class);
    }
}
