<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class FeedbackCategory extends Model
{
    protected $fillable = ['name'];

    public function targets(): HasMany
    {
        return $this->hasMany(FeedbackTarget::class, 'category', 'name');
    }
}