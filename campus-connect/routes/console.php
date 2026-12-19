<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Smart Campus Borrowing Hub: Check overdue items daily
Schedule::command('borrowing:mark-overdue')
    ->dailyAt('00:05')
    ->timezone('Asia/Dhaka');

// Academic Deadline Management: Send deadline reminders daily
Schedule::command('academic:send-deadline-reminders')
    ->dailyAt('08:00')
    ->timezone('Asia/Dhaka');

// Campus Events: Automatically mark past published events as completed
Schedule::command('app:complete-past-events')
    ->dailyAt('00:10')
    ->timezone('Asia/Dhaka');

// Campus Events: Send reminders to registered students one day before events
Schedule::command('app:send-event-reminders')
    ->dailyAt('08:00')
    ->timezone('Asia/Dhaka');
