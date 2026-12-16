
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lost_found_claims', function (Blueprint $table) {
            $table->id();

            $table->foreignId('lost_found_item_id')
                ->constrained()
                ->cascadeOnDelete();

            $table->foreignId('claimant_id')
                ->constrained('users')
                ->cascadeOnDelete();

            $table->text('message');

            $table->string('status')->default('pending');
            $table->string('rejection_reason')->nullable();
            // pending, accepted, rejected

            $table->timestamps();

            $table->index(['lost_found_item_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lost_found_claims');
    }
};
