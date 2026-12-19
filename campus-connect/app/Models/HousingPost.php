<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class HousingPost extends Model
{
    protected $table = 'housing_posts';

    protected $fillable = [
        'user_id',
        'type',
        'title',
        'description',
        'location',
        'housing_type',
        'gender_preference',
        'available_from',
        'monthly_rent',
        'budget',
        'status',
        'is_hidden',
    ];

    protected function casts(): array
    {
        return [
            'available_from' => 'date',
            'monthly_rent' => 'decimal:2',
            'budget' => 'decimal:2',
            'is_hidden' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function inquiries(): HasMany
    {
        return $this->hasMany(HousingInquiry::class);
    }

    public function favoredBy(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'housing_favorites')->withTimestamps();
    }

    public function reports(): MorphMany
    {
        return $this->morphMany(ContentReport::class, 'reportable');
    }
}
