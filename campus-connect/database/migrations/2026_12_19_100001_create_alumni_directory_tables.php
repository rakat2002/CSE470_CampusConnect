<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('alumni_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('department')->index();
            $table->unsignedSmallInteger('graduation_year')->index();
            $table->string('batch')->nullable()->index();
            $table->string('company')->nullable()->index();
            $table->string('job_title')->nullable();
            $table->string('industry')->nullable()->index();
            $table->string('location')->nullable()->index();
            $table->text('skills')->nullable();
            $table->text('bio')->nullable();
            $table->boolean('mentorship_available')->default(true)->index();
            $table->boolean('show_company')->default(true);
            $table->boolean('show_location')->default(true);
            $table->boolean('show_batch')->default(true);
            $table->string('verification_status')->default('pending')->index(); // pending, verified, rejected
            $table->text('rejection_reason')->nullable();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('verified_at')->nullable();
            $table->boolean('is_hidden')->default(false)->index();
            $table->timestamps();
        });

        Schema::create('mentorship_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('alumni_profile_id')->constrained()->cascadeOnDelete();
            $table->foreignId('student_id')->constrained('users')->cascadeOnDelete();
            $table->text('message');
            $table->string('status')->default('pending')->index(); // pending, accepted, rejected
            $table->text('response_note')->nullable();
            $table->timestamps();

            $table->index(['student_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('mentorship_requests');
        Schema::dropIfExists('alumni_profiles');
    }
};
