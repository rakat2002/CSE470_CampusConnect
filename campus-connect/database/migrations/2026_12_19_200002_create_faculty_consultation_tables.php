<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('faculty_profiles', function (Blueprint $table) {
            $table->foreignId('user_id')->nullable()->unique()->after('id')->constrained()->nullOnDelete();
            $table->string('courses')->nullable()->after('office_location');
            $table->text('research_interests')->nullable()->after('courses');
            $table->boolean('is_verified')->default(true)->after('consultation_hours')->index();
        });

        Schema::create('consultation_slots', function (Blueprint $table) {
            $table->id();
            $table->foreignId('faculty_profile_id')->constrained()->cascadeOnDelete();
            $table->string('day_of_week')->index(); // Sunday..Saturday
            $table->time('start_time');
            $table->time('end_time');
            $table->string('location')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('faculty_unavailabilities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('faculty_profile_id')->constrained()->cascadeOnDelete();
            $table->date('unavailable_date')->index();
            $table->string('reason')->nullable();
            $table->timestamps();
        });

        Schema::create('consultation_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('faculty_profile_id')->constrained()->cascadeOnDelete();
            $table->foreignId('consultation_slot_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('student_id')->constrained('users')->cascadeOnDelete();
            $table->date('requested_date')->index();
            $table->string('topic');
            $table->text('message')->nullable();
            $table->string('status')->default('pending')->index(); // pending, accepted, rejected, rescheduled
            $table->text('faculty_note')->nullable();
            $table->date('rescheduled_date')->nullable();
            $table->time('rescheduled_time')->nullable();
            $table->timestamps();

            $table->index(['student_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('consultation_requests');
        Schema::dropIfExists('faculty_unavailabilities');
        Schema::dropIfExists('consultation_slots');

        Schema::table('faculty_profiles', function (Blueprint $table) {
            $table->dropConstrainedForeignId('user_id');
            $table->dropColumn(['courses', 'research_interests', 'is_verified']);
        });
    }
};
