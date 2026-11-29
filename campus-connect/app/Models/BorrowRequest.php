<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;

class BorrowRequest extends Model
{
    // Due dates follow campus time, not the server's UTC time
    public const TIMEZONE = 'Asia/Dhaka';

    // A student may hold only one of these per item
    public const OPEN_STATUSES = ['requested', 'approved', 'borrowed', 'overdue'];

    // These statuses hold one unit of the item
    public const UNIT_OUT_STATUSES = ['approved', 'borrowed', 'overdue'];

    protected $fillable = [
        'borrow_item_id',
        'user_id',
        'start_date',
        'return_date',
        'message',
        'status',
        'approver_note',
        'decided_at',
        'borrowed_at',
        'returned_at',
    ];

    protected $casts = [
        'start_date' => 'date',
        'return_date' => 'date',
        'decided_at' => 'datetime',
        'borrowed_at' => 'datetime',
        'returned_at' => 'datetime',
    ];

    public function item()
    {
        return $this->belongsTo(BorrowItem::class, 'borrow_item_id');
    }

    public function borrower()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public static function today(): string
    {
        return CarbonImmutable::now(self::TIMEZONE)->toDateString();
    }

    // Borrowed items past their return date become Overdue.
    // Runs once a day from the scheduler, and again whenever a borrowing page opens.
    public static function markOverdue(): int
    {
        return self::where('status', 'borrowed')
            ->whereDate('return_date', '<', self::today())
            ->update(['status' => 'overdue']);
    }

    // Days left until the return date (negative when late)
    public function daysUntilReturn(): int
    {
        $today = CarbonImmutable::parse(self::today());

        return (int) $today->diffInDays(CarbonImmutable::parse($this->return_date->toDateString()), false);
    }
}
