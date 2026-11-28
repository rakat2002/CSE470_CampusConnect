<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // A campus service counter, e.g. Registrar Office or IT Help Desk
        Schema::create('queue_services', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('location');
            $table->string('description', 500)->nullable();
            $table->unsignedSmallInteger('default_service_minutes')->default(5);
            $table->time('opens_at');
            $table->time('closes_at');
            $table->string('status', 10)->default('open'); // open, paused
            $table->timestamps();
        });

        // One token a student takes for one service on one day
        Schema::create('queue_tokens', function (Blueprint $table) {
            $table->id();
            $table->foreignId('queue_service_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->date('token_date');
            $table->unsignedInteger('number');
            $table->string('purpose', 150)->nullable();
            $table->string('status', 12)->default('waiting'); // waiting, called, served, no_show, cancelled, expired
            $table->timestamp('called_at')->nullable();
            $table->timestamp('finished_at')->nullable();
            $table->timestamps();

            // Token numbers restart every day for each service
            $table->unique(['queue_service_id', 'token_date', 'number']);
            $table->index(['queue_service_id', 'token_date', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('queue_tokens');
        Schema::dropIfExists('queue_services');
    }
};
