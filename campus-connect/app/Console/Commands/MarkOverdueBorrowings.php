<?php

namespace App\Console\Commands;

use App\Models\BorrowRequest;
use Illuminate\Console\Command;

// Daily check for the Borrowing Hub: borrowed items past their return date become Overdue
class MarkOverdueBorrowings extends Command
{
    protected $signature = 'borrowing:mark-overdue';

    protected $description = 'Mark borrowed items that are past their return date as overdue';

    public function handle(): int
    {
        $count = BorrowRequest::markOverdue();

        $this->info("{$count} borrowing(s) marked as overdue.");

        return self::SUCCESS;
    }
}
