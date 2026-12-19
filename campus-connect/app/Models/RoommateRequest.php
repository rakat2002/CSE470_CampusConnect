<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;

class RoommateRequest extends HousingPost
{
    protected $table = 'housing_posts';

    protected static function booted(): void
    {
        static::addGlobalScope('roommate', fn (Builder $query) => $query->where('type', 'roommate'));
        static::creating(fn (self $model) => $model->type = 'roommate');
    }
}
