<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;

class FoodOrder extends Model
{
    // Menu days and portion limits follow campus time, not the server's UTC time
    public const TIMEZONE = 'Asia/Dhaka';

    // These orders do not use up portions
    public const NOT_COUNTED_STATUSES = ['rejected', 'cancelled'];

    // What the seller can do next: current status => [action => new status]
    public const SELLER_STEPS = [
        'placed' => ['accept' => 'accepted', 'reject' => 'rejected'],
        'accepted' => ['prepare' => 'preparing'],
        'preparing' => ['ready' => 'ready'],
        'ready' => ['complete' => 'completed'],
    ];

    protected $fillable = [
        'user_id',
        'food_seller_id',
        'order_date',
        'status',
        'fulfilment',
        'delivery_location',
        'note',
        'total',
        'rejection_reason',
        'completed_at',
    ];

    protected $casts = [
        'order_date' => 'date',
        'total' => 'integer',
        'completed_at' => 'datetime',
    ];

    public function customer()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function seller()
    {
        return $this->belongsTo(FoodSeller::class, 'food_seller_id');
    }

    public function items()
    {
        return $this->hasMany(FoodOrderItem::class);
    }

    public function review()
    {
        return $this->hasOne(FoodReview::class);
    }

    public static function today(): string
    {
        return CarbonImmutable::now(self::TIMEZONE)->toDateString();
    }

    // 0 = Sunday ... 6 = Saturday
    public static function todayDayOfWeek(): int
    {
        return CarbonImmutable::now(self::TIMEZONE)->dayOfWeek;
    }

    public function canBeReviewed(): bool
    {
        return $this->status === 'completed' && ! $this->review()->exists();
    }
}
