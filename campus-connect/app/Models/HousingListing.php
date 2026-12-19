<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;

class HousingListing extends HousingPost
{
    protected $table = 'housing_posts';

    protected static function booted(): void
    {
        static::addGlobalScope('listing', fn (Builder $query) => $query->where('type', 'listing'));
        static::creating(fn (self $model) => $model->type = 'listing');
    }
}
