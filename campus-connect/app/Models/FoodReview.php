<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FoodReview extends Model
{
    protected $fillable = ['food_order_id', 'food_seller_id', 'user_id', 'rating', 'comment'];

    protected $casts = ['rating' => 'integer'];

    public function author()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
