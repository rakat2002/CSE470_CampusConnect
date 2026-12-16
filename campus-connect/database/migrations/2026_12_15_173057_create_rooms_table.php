<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('rooms', function (Blueprint $table) {
            $table->id();
            $table->string('building');
            $table->string('floor');
            $table->string('room_number');
            $table->enum('room_type', ['classroom', 'lab']);
            $table->unsignedInteger('capacity')->nullable();
            $table->timestamps();

            $table->unique(['building', 'room_number']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('rooms');
    }
};