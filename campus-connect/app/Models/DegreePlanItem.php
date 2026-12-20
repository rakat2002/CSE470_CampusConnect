<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DegreePlanItem extends Model
{
    protected $fillable = [
        'department',
        'semester_number',
        'course_id',
        'is_required',
    ];

    protected function casts(): array
    {
        return [
            'semester_number' => 'integer',
            'is_required' => 'boolean',
        ];
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }
}
