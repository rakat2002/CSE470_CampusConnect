<?php

namespace App\Console\Commands;

use App\Models\Event;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('app:complete-past-events')]
#[Description('Automatically complete published events whose dates have passed')]
class CompletePastEvents extends Command
{
    public function handle(): int
    {
        $today = now(Event::TIMEZONE)->toDateString();

        $completedCount = Event::where('status', 'published')
            ->whereDate('event_date', '<', $today)
            ->update([
                'status' => 'completed',
            ]);

        $this->info("Completed {$completedCount} past event(s).");

        return self::SUCCESS;
    }
}
