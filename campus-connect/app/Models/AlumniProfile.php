<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class AlumniProfile extends Model
{
    protected $fillable = [
        'user_id',
        'department',
        'graduation_year',
        'batch',
        'company',
        'job_title',
        'industry',
        'location',
        'skills',
        'bio',
        'mentorship_available',
        'show_company',
        'show_location',
        'show_batch',
        'verification_status',
        'rejection_reason',
        'verified_by',
        'verified_at',
        'is_hidden',
    ];

    protected function casts(): array
    {
        return [
            'graduation_year' => 'integer',
            'mentorship_available' => 'boolean',
            'show_company' => 'boolean',
            'show_location' => 'boolean',
            'show_batch' => 'boolean',
            'verified_at' => 'datetime',
            'is_hidden' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function verifier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    public function mentorshipRequests(): HasMany
    {
        return $this->hasMany(MentorshipRequest::class);
    }

    public function reports(): MorphMany
    {
        return $this->morphMany(ContentReport::class, 'reportable');
    }
}
