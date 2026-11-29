<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Smart Campus Borrowing Hub (Member 2): check for overdue items once a day
Schedule::command('borrowing:mark-overdue')->dailyAt('00:05')->timezone('Asia/Dhaka');
