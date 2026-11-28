<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class QueueToken extends Model
{
    // A token is "active" until it is served, missed, cancelled or expired
    public const ACTIVE_STATUSES = ['waiting', 'called'];

    protected $fillable = [
        'queue_service_id',
        'user_id',
        'token_date',
        'number',
        'purpose',
        'status',
        'called_at',
        'finished_at',
    ];

    protected $casts = [
        'number' => 'integer',
        'called_at' => 'datetime',
        'finished_at' => 'datetime',
    ];

    public function service()
    {
        return $this->belongsTo(QueueService::class, 'queue_service_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    // Place in the line: waiting tokens with a smaller number, plus me
    public function position(): ?int
    {
        if ($this->status !== 'waiting') {
            return null;
        }

        return self::where('queue_service_id', $this->queue_service_id)
            ->where('token_date', $this->token_date)
            ->where('status', 'waiting')
            ->where('number', '<', $this->number)
            ->count() + 1;
    }

    // Estimated wait = position x average service time
    public function estimatedWaitMinutes(?int $averageMinutes = null): ?int
    {
        $position = $this->position();

        if ($position === null) {
            return null;
        }

        return $position * ($averageMinutes ?? $this->service->averageServiceMinutes());
    }

    // Tokens left waiting or called on an earlier day can no longer be served
    public static function expireOldTokens(): void
    {
        self::where('token_date', '<', QueueService::today())
            ->whereIn('status', self::ACTIVE_STATUSES)
            ->update(['status' => 'expired']);
    }
}
