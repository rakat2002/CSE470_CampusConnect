<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;

class QueueService extends Model
{
    // Opening hours and daily token numbers follow campus time, not the server's UTC time
    public const TIMEZONE = 'Asia/Dhaka';

    protected $fillable = [
        'name',
        'location',
        'description',
        'default_service_minutes',
        'opens_at',
        'closes_at',
        'status',
    ];

    protected $casts = [
        'default_service_minutes' => 'integer',
    ];

    public function tokens()
    {
        return $this->hasMany(QueueToken::class);
    }

    // Tokens of this service for today only
    public function todayTokens()
    {
        return $this->tokens()->where('token_date', self::today());
    }

    // Today's date in campus time, e.g. "2026-11-29"
    public static function today(): string
    {
        return CarbonImmutable::now(self::TIMEZONE)->toDateString();
    }

    // The current campus time, e.g. "14:05"
    public static function currentTime(): string
    {
        return CarbonImmutable::now(self::TIMEZONE)->format('H:i');
    }

    // True between opening and closing time
    public function isWithinHours(): bool
    {
        $now = self::currentTime();

        return $now >= substr($this->opens_at, 0, 5) && $now < substr($this->closes_at, 0, 5);
    }

    // open = taking tokens, paused = stopped by admin, closed = outside opening hours
    public function availability(): string
    {
        if ($this->status === 'paused') {
            return 'paused';
        }

        return $this->isWithinHours() ? 'open' : 'closed';
    }

    public function acceptsTokens(): bool
    {
        return $this->availability() === 'open';
    }

    // Average minutes per student, learned from today's served tokens.
    // Before anyone is served today, the default service time is used.
    public function averageServiceMinutes(): int
    {
        $durations = $this->todayTokens()
            ->where('status', 'served')
            ->whereNotNull('called_at')
            ->whereNotNull('finished_at')
            ->get()
            ->map(fn (QueueToken $token) => $token->called_at->diffInSeconds($token->finished_at));

        if ($durations->isEmpty()) {
            return max(1, $this->default_service_minutes);
        }

        return max(1, (int) ceil($durations->avg() / 60));
    }

    public function waitingCount(): int
    {
        return $this->todayTokens()->where('status', 'waiting')->count();
    }

    // The token currently at the counter, if any
    public function calledToken(): ?QueueToken
    {
        return $this->todayTokens()->where('status', 'called')->orderBy('number')->first();
    }
}
