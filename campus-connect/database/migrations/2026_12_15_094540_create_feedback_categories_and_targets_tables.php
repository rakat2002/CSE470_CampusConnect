<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('feedback_categories', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->timestamps();
        });

        Schema::create('feedback_targets', function (Blueprint $table) {
            $table->id();
            $table->string('category');
            $table->string('name');
            $table->timestamps();

            $table->unique(['category', 'name']);
        });

        DB::table('feedback_categories')->insert([
            ['name' => 'Course', 'created_at' => now(), 'updated_at' => now()],
            ['name' => 'Facility', 'created_at' => now(), 'updated_at' => now()],
            ['name' => 'Service', 'created_at' => now(), 'updated_at' => now()],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('feedback_targets');
        Schema::dropIfExists('feedback_categories');
    }
};