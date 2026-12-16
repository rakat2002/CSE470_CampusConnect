<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('special_reservations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('room_id')->constrained()->cascadeOnDelete();
            $table->date('reservation_date');
            $table->foreignId('time_slot_id')->constrained()->cascadeOnDelete();
            $table->string('reservation_type');
            $table->string('title');
            $table->timestamps();

            $table->unique(
                ['room_id', 'reservation_date', 'time_slot_id'],
                'unique_room_reservation_slot'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('special_reservations');
    }
};