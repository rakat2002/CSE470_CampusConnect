<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CrowdfundingUpdate extends Model
{
    protected $fillable = [
        'campaign_id',
        'user_id',
        'title',
        'body',
    ];

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(CrowdfundingCampaign::class, 'campaign_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
