<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CollaborationPost extends Model
{
    public const ACTIVITY_TYPES = [
        'Assignment',
        'Course Project',
        'Thesis / Research',
        'Research Paper Writing',
        'Case Study',
        'Hackathon / Competition',
        'Personal Project',
        'Extracurricular / Club Project',
        'Other',
    ];

    // Section is required only for these activity types
    public const SECTION_REQUIRED_FOR = ['Assignment', 'Course Project'];

    public const DEPARTMENTS = ['CSE', 'CS', 'EEE', 'BBA', 'Economics', 'English', 'Architecture', 'Pharmacy', 'Other'];

    public const MAX_TEAMMATES = 20;

    // Status lifecycle: open -> full -> closed. "removed" means an admin removed it after a report.
    public const STATUSES = ['open', 'full', 'closed', 'removed'];

    protected $fillable = [
        'user_id',
        'title',
        'description',
        'activity_type',
        'required_skills',
        'department',
        'course_code',
        'section',
        'teammates_needed',
        'status',
    ];

    // The student who created the post
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function collaborationRequests()
    {
        return $this->hasMany(CollaborationRequest::class);
    }

    // Team members: accepted join requests and accepted invitations both become an accepted request
    public function acceptedRequests()
    {
        return $this->hasMany(CollaborationRequest::class)
            ->where('status', 'accepted');
    }

    public function invitations()
    {
        return $this->hasMany(CollaborationInvitation::class);
    }

    // Reports from students (shared report system)
    public function reports()
    {
        return $this->morphMany(ContentReport::class, 'reportable');
    }

    public function acceptedCount(): int
    {
        return $this->collaborationRequests()
            ->where('status', 'accepted')
            ->count();
    }

    public function isFull(): bool
    {
        return $this->acceptedCount() >= $this->teammates_needed;
    }

    // Closed and removed posts cannot be edited, joined or reopened
    public function isFinished(): bool
    {
        return in_array($this->status, ['closed', 'removed'], true);
    }

    public function isMember(int $userId): bool
    {
        return $this->collaborationRequests()
            ->where('user_id', $userId)
            ->where('status', 'accepted')
            ->exists();
    }

    // Keep status in sync with the team size: Open <-> Full. Closed and removed posts stay as they are.
    public function refreshStatus(): void
    {
        if ($this->isFinished()) {
            return;
        }

        $this->update([
            'status' => $this->isFull() ? 'full' : 'open',
        ]);
    }
}
