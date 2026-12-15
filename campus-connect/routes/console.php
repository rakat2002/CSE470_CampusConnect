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
