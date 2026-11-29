<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Listing extends Model
{
    public const CATEGORIES = [
        'Electronics',
        'Books',
        'Furniture',
        'Hostel Items',
        'Clothing',
        'Stationery',
        'Sports',
        'Others',
    ];

    public const CONDITIONS = [
        'New',
        'Like New',
        'Good',
        'Fair',
    ];

    protected $fillable = [
        'name',
        'description',
        'price',
        'category',
        'condition',
        'status',
        'rejection_reason',
        'image',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
        ];
    }

    // Each listing belongs to one seller
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    // Each listing can have multiple buyer conversations
    public function conversations(): HasMany
    {
        return $this->hasMany(Conversation::class);
    }
}
