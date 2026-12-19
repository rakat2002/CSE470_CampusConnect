<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('housing_posts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('type')->index(); // listing, roommate
            $table->string('title');
            $table->text('description')->nullable();
            $table->string('location')->index();
            $table->string('housing_type')->index(); // seat, room, flat
            $table->string('gender_preference')->default('any')->index(); // any, male, female
            $table->date('available_from')->index();
            $table->decimal('monthly_rent', 10, 2)->nullable()->index(); // used by HousingListing
            $table->decimal('budget', 10, 2)->nullable()->index(); // used by RoommateRequest
            $table->string('status')->default('open')->index(); // open, filled, closed
            $table->boolean('is_hidden')->default(false)->index();
            $table->timestamps();
        });

        Schema::create('housing_inquiries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('housing_post_id')->constrained()->cascadeOnDelete();
            $table->foreignId('seeker_id')->constrained('users')->cascadeOnDelete();
            $table->string('message', 500)->nullable();
            $table->string('status')->default('pending')->index(); // pending, accepted, rejected
            $table->timestamps();

            $table->index(['seeker_id', 'status']);
        });

        Schema::create('housing_favorites', function (Blueprint $table) {
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('housing_post_id')->constrained()->cascadeOnDelete();
            $table->timestamps();

            $table->primary(['user_id', 'housing_post_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('housing_favorites');
        Schema::dropIfExists('housing_inquiries');
        Schema::dropIfExists('housing_posts');
    }
};
