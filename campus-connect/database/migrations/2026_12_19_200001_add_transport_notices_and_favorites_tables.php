<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('transport_notices', function (Blueprint $table) {
            $table->id();
            $table->foreignId('transport_route_id')->nullable()->constrained()->cascadeOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('notice_type')->index(); // delay, cancellation, route_change
            $table->text('message');
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });

        Schema::create('transport_favorites', function (Blueprint $table) {
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('transport_route_id')->constrained()->cascadeOnDelete();
            $table->timestamps();

            $table->primary(['user_id', 'transport_route_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('transport_favorites');
        Schema::dropIfExists('transport_notices');
    }
};
