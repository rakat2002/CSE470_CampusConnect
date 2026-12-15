<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FeedbackTarget extends Model
{
    protected $fillable = [
        'category',
        'name',
    ];
}