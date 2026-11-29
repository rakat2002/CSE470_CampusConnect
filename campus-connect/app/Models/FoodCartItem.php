<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FoodCartItem extends Model
{
    protected $fillable = ['user_id', 'food_item_id', 'quantity'];

    protected $casts = ['quantity' => 'integer'];

    public function item()
    {
        return $this->belongsTo(FoodItem::class, 'food_item_id');
    }
}
