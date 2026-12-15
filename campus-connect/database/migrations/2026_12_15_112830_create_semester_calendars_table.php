<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('semester_calendars', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('department')->nullable();
            $table->string('academic_session');
            $table->string('semester');
            $table->date('start_date');
            $table->date('end_date');
            $table->json('class_dates')->nullable();
            $table->json('holidays')->nullable();
            $table->json('breaks')->nullable();
            $table->enum('status', ['draft', 'published', 'updated'])->default('draft');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('semester_calendars');
    }
};