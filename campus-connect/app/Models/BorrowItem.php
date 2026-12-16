<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class BorrowItem extends Model
{
    // Books are not here on purpose: the library handles them
    public const CATEGORIES = [
        'Calculators',
        'Chargers & Power Banks',
        'Cables & Adapters',
        'Umbrellas & Raincoats',
        'Lab Equipment',
        'Sports Equipment',
        'Electronics',
        'Stationery & Tools',
        'Other',
    ];

    public const MAX_BORROW_DAYS_LIMIT = 30;

    // University items can always be kept for at least a week
    public const MIN_UNIVERSITY_DAYS = 7;

    protected $fillable = [
        'user_id',
        'owner_type',
        'name',
        'category',
        'description',
        'image_path',
        'total_quantity',
        'available_quantity',
        'max_borrow_days',
    ];

    protected $casts = [
        'total_quantity' => 'integer',
        'available_quantity' => 'integer',
        'max_borrow_days' => 'integer',
    ];

    public function owner()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function requests()
    {
        return $this->hasMany(BorrowRequest::class);
    }

    public function isUniversityItem(): bool
    {
        return $this->owner_type === 'university';
    }

    // A student's own item (admins can also lend their own items as students)
    public function isOwnedBy(User $user): bool
    {
        return ! $this->isUniversityItem() && (int) $this->user_id === (int) $user->id;
    }

    // The approver is the admin for university items and the owner for student items
    public function isManagedBy(User $user): bool
    {
        if ($this->isUniversityItem()) {
            return $user->isAdmin();
        }

        return (int) $this->user_id === (int) $user->id;
    }

    // Units that are approved, borrowed or overdue are not on the shelf
    public function unitsOut(): int
    {
        return $this->total_quantity - $this->available_quantity;
    }

    public function imageUrl(): ?string
    {
        return $this->image_path ? Storage::disk('public')->url($this->image_path) : null;
    }
}
