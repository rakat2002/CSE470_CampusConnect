<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('study_buddy_posts', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->constrained()
                ->cascadeOnDelete();

            $table->string('title', 150);
            $table->string('course', 80);
            $table->text('description');

            $table->string('partner_type')->default('one_to_one');
            $table->string('study_preference')->default('flexible');

            $table->string('availability', 150)->nullable();
            $table->unsignedTinyInteger('partners_needed')->default(1);

            $table->string('status')->default('pending');
            $table->string('rejection_reason')->nullable();

            $table->timestamps();

            $table->index(['status', 'created_at']);
            $table->index(['user_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('study_buddy_posts');
    }
};
