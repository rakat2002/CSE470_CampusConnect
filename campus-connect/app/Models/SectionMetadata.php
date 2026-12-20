<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SectionMetadata extends Model
{
    protected $table = 'section_metadata';

    protected $fillable = [
        'section_id',
        'faculty_name',
        'seat_capacity',
        'seats_taken',
        'is_offered',
    ];

    protected function casts(): array
    {
        return [
            'seat_capacity' => 'integer',
            'seats_taken' => 'integer',
            'is_offered' => 'boolean',
        ];
    }

    public function section(): BelongsTo
    {
        return $this->belongsTo(Section::class);
    }

    public function seatsAvailable(): int
    {
        return max(0, $this->seat_capacity - $this->seats_taken);
    }
}
