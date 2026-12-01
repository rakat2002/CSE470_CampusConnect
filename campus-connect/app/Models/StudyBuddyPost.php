<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StudyBuddyPost extends Model
{
    protected $fillable = [
        'user_id',
        'title',
        'course',
        'description',
        'partner_type',
        'study_preference',
        'availability',
        'partners_needed',
        'status',
        'rejection_reason',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function requests(): HasMany
    {
        return $this->hasMany(StudyBuddyRequest::class);
    }
}
