<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ChatbotDocument extends Model
{
    public const CATEGORIES = [
        'Course Information',
        'Academic Policies',
        'Course Prerequisites',
        'Registration Procedures',
        'University Facilities',
        'Department Information',
        'Club Activities',
        'Examination Guidelines',
        'General',
    ];

    protected $fillable = [
        'uploaded_by',
        'approved_by',
        'title',
        'category',
        'file_path',
        'original_filename',
        'file_type',
        'extracted_text',
        'status',
        'is_active',
        'approved_at',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'approved_at' => 'datetime',
        ];
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }
}
