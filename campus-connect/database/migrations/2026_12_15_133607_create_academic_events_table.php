
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('academic_events', function (Blueprint $table) {
            $table->id();

            $table->string('title');
            $table->enum('event_type', ['deadline', 'exam']);
            $table->enum('exam_type', ['midterm', 'final'])->nullable();

            $table->string('department')->nullable();
            $table->string('academic_session');
            $table->string('semester');

            $table->text('description')->nullable();

            $table->date('event_date');
            $table->date('end_date')->nullable();

            $table->string('start_time')->nullable();
            $table->string('end_time')->nullable();
            $table->string('venue')->nullable();

            $table->unsignedInteger('reminder_days')->default(1);
            $table->timestamp('reminder_sent_at')->nullable();

            $table->enum('status', [
                'draft',
                'published',
                'updated'
            ])->default('draft');

            $table->timestamps();

            $table->index([
                'event_type',
                'status',
                'event_date'
            ]);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('academic_events');
    }
};
