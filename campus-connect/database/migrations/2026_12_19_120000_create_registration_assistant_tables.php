<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('course_metadata', function (Blueprint $table) {
            $table->id();
            $table->foreignId('course_id')->unique()->constrained('courses')->cascadeOnDelete();
            $table->string('department')->default('CSE');
            $table->decimal('credits', 3, 1)->default(3.0);
            $table->boolean('is_lab')->default(false);
            $table->string('paired_course_code')->nullable();
            $table->unsignedTinyInteger('semester_level')->default(1);
            $table->boolean('is_offered')->default(true);
            $table->text('description')->nullable();
            $table->timestamps();
        });

        Schema::create('course_prerequisites', function (Blueprint $table) {
            $table->id();
            $table->foreignId('course_id')->constrained('courses')->cascadeOnDelete();
            $table->foreignId('prerequisite_course_id')->constrained('courses')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['course_id', 'prerequisite_course_id']);
        });

        Schema::create('section_metadata', function (Blueprint $table) {
            $table->id();
            $table->foreignId('section_id')->unique()->constrained('sections')->cascadeOnDelete();
            $table->string('faculty_name')->nullable();
            $table->unsignedInteger('seat_capacity')->default(35);
            $table->unsignedInteger('seats_taken')->default(0);
            $table->boolean('is_offered')->default(true);
            $table->timestamps();
        });

        Schema::create('degree_plan_items', function (Blueprint $table) {
            $table->id();
            $table->string('department')->default('CSE');
            $table->unsignedTinyInteger('semester_number')->default(1);
            $table->foreignId('course_id')->constrained('courses')->cascadeOnDelete();
            $table->boolean('is_required')->default(true);
            $table->timestamps();

            $table->unique(['department', 'course_id']);
        });

        Schema::create('registration_rules', function (Blueprint $table) {
            $table->id();
            $table->string('department')->unique();
            $table->decimal('min_credits', 4, 1)->default(9.0);
            $table->decimal('max_credits', 4, 1)->default(18.0);
            $table->string('active_semester')->default('Spring 2027');
            $table->timestamps();
        });

        Schema::create('student_completed_courses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('course_id')->constrained('courses')->cascadeOnDelete();
            $table->string('completed_semester')->nullable();
            $table->timestamps();

            $table->unique(['user_id', 'course_id']);
        });

        Schema::create('dummy_routines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('semester')->default('Spring 2027');
            $table->text('notes')->nullable();
            $table->json('preferred_days')->nullable();
            $table->json('preferred_slots')->nullable();
            $table->boolean('is_preferred')->default(false);
            $table->timestamps();
        });

        Schema::create('dummy_routine_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('dummy_routine_id')->constrained('dummy_routines')->cascadeOnDelete();
            $table->foreignId('course_id')->constrained('courses')->cascadeOnDelete();
            $table->foreignId('section_id')->constrained('sections')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['dummy_routine_id', 'course_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('dummy_routine_items');
        Schema::dropIfExists('dummy_routines');
        Schema::dropIfExists('student_completed_courses');
        Schema::dropIfExists('registration_rules');
        Schema::dropIfExists('degree_plan_items');
        Schema::dropIfExists('section_metadata');
        Schema::dropIfExists('course_prerequisites');
        Schema::dropIfExists('course_metadata');
    }
};
