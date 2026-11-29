<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Storage;

class FoodItem extends Model
{
    // Only food here. General products belong to the Campus Marketplace.
    public const CATEGORIES = [
        'Rice & Curry',
        'Biryani & Khichuri',
        'Snacks',
        'Fast Food',
        'Noodles & Pasta',
        'Desserts & Sweets',
        'Drinks',
        'Healthy & Salad',
        'Other',
    ];

    public const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    protected $fillable = [
        'food_seller_id',
        'name',
        'description',
        'price',
        'category',
        'image_path',
        'available_days',
        'daily_limit',
        'is_available',
        'is_hidden',
    ];

    protected $casts = [
        'price' => 'integer',
        'daily_limit' => 'integer',
        'available_days' => 'array',
        'is_available' => 'boolean',
        'is_hidden' => 'boolean',
    ];

    public function seller()
    {
        return $this->belongsTo(FoodSeller::class, 'food_seller_id');
    }

    public function reports()
    {
        return $this->morphMany(ContentReport::class, 'reportable');
    }

    // The student who owns the dish (used by reports to block reporting your own food)
    protected function userId(): Attribute
    {
        return Attribute::get(fn () => $this->seller?->user_id);
    }

    public function imageUrl(): ?string
    {
        return $this->image_path ? Storage::disk('public')->url($this->image_path) : null;
    }

    // On today's menu: switched on by the seller, not removed by the admin,
    // the seller is not suspended, and today is one of its days
    public function isOnTodaysMenu(): bool
    {
        return $this->is_available
            && ! $this->is_hidden
            && $this->seller?->isActive()
            && in_array(FoodOrder::todayDayOfWeek(), array_map('intval', $this->available_days ?? []), true);
    }

    // Remaining portions = daily limit - portions ordered today (rejected and cancelled orders do not count)
    public function remainingToday(): int
    {
        return max(0, $this->daily_limit - (self::portionsOrderedToday([$this->id])[$this->id] ?? 0));
    }

    // Portions ordered today for many dishes at once: [food_item_id => portions]
    public static function portionsOrderedToday(iterable $itemIds): Collection
    {
        return FoodOrderItem::query()
            ->join('food_orders', 'food_orders.id', '=', 'food_order_items.food_order_id')
            ->whereIn('food_order_items.food_item_id', collect($itemIds)->all())
            ->whereDate('food_orders.order_date', FoodOrder::today())
            ->whereNotIn('food_orders.status', FoodOrder::NOT_COUNTED_STATUSES)
            ->groupBy('food_order_items.food_item_id')
            ->selectRaw('food_order_items.food_item_id as item_id, SUM(food_order_items.quantity) as portions')
            ->pluck('portions', 'item_id')
            ->map(fn ($portions) => (int) $portions);
    }
}
