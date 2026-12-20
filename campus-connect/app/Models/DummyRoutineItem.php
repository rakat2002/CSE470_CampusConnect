<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DummyRoutineItem extends Model
{
    protected $fillable = [
        'dummy_routine_id',
        'course_id',
        'section_id',
    ];

    public function routine(): BelongsTo
    {
        return $this->belongsTo(DummyRoutine::class, 'dummy_routine_id');
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }

    public function section(): BelongsTo
    {
        return $this->belongsTo(Section::class);
    }
}
