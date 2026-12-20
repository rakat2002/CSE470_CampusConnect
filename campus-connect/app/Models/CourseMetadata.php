<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CourseMetadata extends Model
{
    protected $table = 'course_metadata';

    protected $fillable = [
        'course_id',
        'department',
        'credits',
        'is_lab',
        'paired_course_code',
        'semester_level',
        'is_offered',
        'description',
    ];

    protected function casts(): array
    {
        return [
            'credits' => 'decimal:1',
            'is_lab' => 'boolean',
            'is_offered' => 'boolean',
            'semester_level' => 'integer',
        ];
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }
}
