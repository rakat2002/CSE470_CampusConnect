<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ChatbotMessage extends Model
{
    protected $fillable = [
        'conversation_id',
        'role',
        'content',
        'source_document_ids',
        'source_titles',
        'used_fallback',
        'feedback',
        'is_reported',
        'report_reason',
        'reported_at',
    ];

    protected function casts(): array
    {
        return [
            'source_document_ids' => 'array',
            'source_titles' => 'array',
            'used_fallback' => 'boolean',
            'is_reported' => 'boolean',
            'reported_at' => 'datetime',
        ];
    }

    public function conversation(): BelongsTo
    {
        return $this->belongsTo(ChatbotConversation::class, 'conversation_id');
    }
}
