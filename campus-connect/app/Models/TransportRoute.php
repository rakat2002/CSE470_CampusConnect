<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class TransportRoute extends Model
{
    protected $fillable = ['route_name', 'day_type', 'direction'];

    public function stops(): HasMany
    {
        return $this->hasMany(RouteStop::class)->orderBy('stop_order');
    }

    public function notices(): HasMany
    {
        return $this->hasMany(TransportNotice::class)->latest();
    }

    public function favoredBy(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'transport_favorites')->withTimestamps();
    }

    public function reports(): MorphMany
    {
        return $this->morphMany(ContentReport::class, 'reportable');
    }
}
