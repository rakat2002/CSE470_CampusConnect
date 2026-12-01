<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StudyBuddyRequest extends Model
{
    protected $fillable = [
        'study_buddy_post_id',
        'sender_id',
        'receiver_id',
        'status',
        'message',
    ];

    public function post(): BelongsTo
    {
        return $this->belongsTo(StudyBuddyPost::class, 'study_buddy_post_id');
    }

    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sender_id');
    }

    public function receiver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'receiver_id');
    }

    public function isPending(): bool
    {
        return $this->status === 'pending';
    }

    public function isAccepted(): bool
    {
        return $this->status === 'accepted';
    }

    public function isRejected(): bool
    {
        return $this->status === 'rejected';
    }
}
