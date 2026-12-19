<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('rides', function (Blueprint $table) {
            $table->id();
            $table->foreignId('driver_id')->constrained('users')->cascadeOnDelete();
            $table->string('origin')->index();
            $table->string('destination')->index();
            $table->date('ride_date')->index();
            $table->time('ride_time');
            $table->unsignedSmallInteger('available_seats');
            $table->decimal('cost_per_seat', 8, 2)->default(0);
            $table->text('notes')->nullable();
            $table->string('status')->default('open')->index(); // open, full, completed, cancelled
            $table->boolean('is_hidden')->default(false)->index();
            $table->timestamps();
        });

        Schema::create('seat_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ride_id')->constrained()->cascadeOnDelete();
            $table->foreignId('passenger_id')->constrained('users')->cascadeOnDelete();
            $table->unsignedSmallInteger('seats_requested')->default(1);
            $table->string('message', 500)->nullable();
            $table->string('status')->default('pending')->index(); // pending, accepted, rejected, cancelled
            $table->timestamps();

            $table->index(['passenger_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('seat_requests');
        Schema::dropIfExists('rides');
    }
};
