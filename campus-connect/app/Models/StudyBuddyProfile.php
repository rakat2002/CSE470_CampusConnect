<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StudyBuddyProfile extends Model
{
    protected $fillable = [
        'user_id',
        'courses',
        'interests',
        'study_preference',
        'availability',
        'bio',
    ];

    protected function casts(): array
    {
        return [
            'courses' => 'array',
            'interests' => 'array',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
