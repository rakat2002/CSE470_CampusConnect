<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class CrowdfundingCampaign extends Model
{
    public const CATEGORIES = [
        'Emergency',
        'Medical',
        'Scholarship',
        'Charity',
        'Social Cause',
        'Club Initiative',
        'Disaster Relief',
        'Other',
    ];

    protected $fillable = [
        'user_id',
        'club_id',
        'title',
        'description',
        'category',
        'beneficiary_info',
        'target_amount',
        'raised_amount',
        'deadline',
        'cover_image',
        'status',
        'admin_feedback',
        'approved_by',
        'approved_at',
        'is_hidden',
    ];

    protected function casts(): array
    {
        return [
            'target_amount' => 'decimal:2',
            'raised_amount' => 'decimal:2',
            'deadline' => 'date',
            'approved_at' => 'datetime',
            'is_hidden' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function club(): BelongsTo
    {
        return $this->belongsTo(Club::class);
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function donations(): HasMany
    {
        return $this->hasMany(CrowdfundingDonation::class, 'campaign_id');
    }

    public function verifiedDonations(): HasMany
    {
        return $this->hasMany(CrowdfundingDonation::class, 'campaign_id')
            ->whereIn('status', ['successful', 'verified']);
    }

    public function updates(): HasMany
    {
        return $this->hasMany(CrowdfundingUpdate::class, 'campaign_id')->latest();
    }

    public function reports(): MorphMany
    {
        return $this->morphMany(ContentReport::class, 'reportable');
    }

    public function isExpired(): bool
    {
        return $this->deadline !== null && $this->deadline->isPast() && ! $this->deadline->isToday();
    }

    public function progressPercent(): float
    {
        $target = (float) $this->target_amount;
        if ($target <= 0) {
            return 0;
        }

        return min(100, round(((float) $this->raised_amount / $target) * 100, 1));
    }

    /**
     * Recompute raised_amount strictly from successful demo donations.
     */
    public function recalculateRaisedAmount(): void
    {
        $total = $this->donations()->whereIn('status', ['successful', 'verified'])->sum('amount');
        $this->update(['raised_amount' => $total]);
    }
}
