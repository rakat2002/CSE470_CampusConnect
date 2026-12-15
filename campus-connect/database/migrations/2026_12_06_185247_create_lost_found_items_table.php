
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lost_found_items', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->constrained()
                ->cascadeOnDelete();

            $table->string('type'); // lost or found
            $table->string('title');
            $table->text('description');
            $table->string('category');
            $table->string('location');
            $table->date('event_date');
            $table->string('image')->nullable();

            $table->string('status')->default('pending');
            // pending, approved, rejected, resolved

            $table->string('rejection_reason')->nullable();

            $table->timestamps();

            $table->index(['type', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lost_found_items');
    }
};
