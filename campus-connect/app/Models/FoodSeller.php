<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FoodSeller extends Model
{
    protected $fillable = [
        'user_id',
        'kitchen_name',
        'pickup_location',
        'contact_phone',
        'offers_delivery',
        'description',
        'status',
    ];

    protected $casts = [
        'offers_delivery' => 'boolean',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function items()
    {
        return $this->hasMany(FoodItem::class);
    }

    public function orders()
    {
        return $this->hasMany(FoodOrder::class);
    }

    public function reviews()
    {
        return $this->hasMany(FoodReview::class);
    }

    public function reports()
    {
        return $this->morphMany(ContentReport::class, 'reportable');
    }

    public function isActive(): bool
    {
        return $this->status === 'active';
    }

    // Average stars (1 decimal) and number of reviews
    public function ratingSummary(): array
    {
        return [
            'average' => round((float) $this->reviews()->avg('rating'), 1),
            'count' => $this->reviews()->count(),
        ];
    }
}
