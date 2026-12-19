<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class HousingInquiry extends Model
{
    protected $fillable = [
        'housing_post_id',
        'seeker_id',
        'message',
        'status',
    ];

    public function housingPost(): BelongsTo
    {
        return $this->belongsTo(HousingPost::class);
    }

    public function seeker(): BelongsTo
    {
        return $this->belongsTo(User::class, 'seeker_id');
    }
}
