<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('events', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->constrained()
                ->cascadeOnDelete();

            $table->string('title');
            $table->text('description');
            $table->string('category');

            $table->date('event_date');
            $table->time('start_time');
            $table->time('end_time');

            $table->string('venue');
            $table->string('banner_image')->nullable();

            $table->unsignedInteger('capacity');
            $table->dateTime('registration_deadline');

            $table->enum('status', [
                'pending',
                'published',
                'rejected',
                'cancelled',
                'completed',
            ])->default('pending');

            $table->text('rejection_reason')->nullable();
            $table->timestamp('reminder_sent_at')->nullable();

            $table->timestamps();

            $table->index(['status', 'event_date']);
            $table->index('category');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('events');
    }
};
