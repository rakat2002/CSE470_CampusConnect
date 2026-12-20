<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RegistrationRule extends Model
{
    protected $fillable = [
        'department',
        'min_credits',
        'max_credits',
        'active_semester',
    ];

    protected function casts(): array
    {
        return [
            'min_credits' => 'decimal:1',
            'max_credits' => 'decimal:1',
        ];
    }

    public static function forDepartment(string $department): self
    {
        return static::where('department', $department)->first()
            ?? static::where('department', 'ALL')->first()
            ?? new self([
                'department' => $department,
                'min_credits' => 9.0,
                'max_credits' => 18.0,
                'active_semester' => 'Spring 2027',
            ]);
    }
}
