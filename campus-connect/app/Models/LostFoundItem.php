<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class LostFoundItem extends Model
{
    public const CATEGORIES = [
        'Electronics',
        'Books',
        'ID Cards',
        'Wallets',
        'Keys',
        'Clothing',
        'Accessories',
        'Others',
    ];

    protected $fillable = [
        'user_id',
        'type',
        'title',
        'description',
        'category',
        'location',
        'event_date',
        'image',
        'status',
        'rejection_reason',
    ];

    protected function casts(): array
    {
        return [
            'event_date' => 'date',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function claims(): HasMany
    {
        return $this->hasMany(LostFoundClaim::class);
    }
}
