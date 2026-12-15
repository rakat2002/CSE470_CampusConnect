<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class LostFoundClaim extends Model
{
    protected $fillable = [
        'lost_found_item_id',
        'claimant_id',
        'message',
        'status',
        'rejection_reason',
    ];

    public function item(): BelongsTo
    {
        return $this->belongsTo(LostFoundItem::class, 'lost_found_item_id');
    }

    public function claimant(): BelongsTo
    {
        return $this->belongsTo(User::class, 'claimant_id');
    }

    public function conversation(): HasOne
    {
        return $this->hasOne(Conversation::class, 'lost_found_claim_id');
    }
}