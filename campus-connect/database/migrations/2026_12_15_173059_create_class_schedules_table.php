<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('class_schedules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('course_id')->constrained()->cascadeOnDelete();
            $table->foreignId('section_id')->constrained()->cascadeOnDelete();
            $table->foreignId('room_id')->constrained()->cascadeOnDelete();
            $table->foreignId('time_slot_id')->constrained()->cascadeOnDelete();
            $table->string('day_of_week');
            $table->timestamps();

            $table->unique(
                ['room_id', 'day_of_week', 'time_slot_id'],
                'unique_room_class_slot'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('class_schedules');
    }
};