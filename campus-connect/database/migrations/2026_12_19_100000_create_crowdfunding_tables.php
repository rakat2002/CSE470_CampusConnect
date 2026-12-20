<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('clubs', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('code')->unique();
            $table->text('description')->nullable();
            $table->foreignId('representative_id')->nullable()->constrained('users')->nullOnDelete();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('crowdfunding_campaigns', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('club_id')->nullable()->constrained('clubs')->nullOnDelete();
            $table->string('title');
            $table->text('description');
            $table->string('category');
            $table->text('beneficiary_info');
            $table->decimal('target_amount', 12, 2);
            $table->decimal('raised_amount', 12, 2)->default(0);
            $table->date('deadline');
            $table->string('cover_image')->nullable();
            $table->enum('status', ['pending', 'approved', 'rejected', 'suspended', 'completed'])->default('pending');
            $table->text('admin_feedback')->nullable();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable();
            $table->boolean('is_hidden')->default(false);
            $table->timestamps();
        });

        Schema::create('crowdfunding_donations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->constrained('crowdfunding_campaigns')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->decimal('amount', 12, 2);
            $table->string('transaction_id')->unique();
            $table->string('val_id')->nullable();
            $table->string('payment_gateway')->default('sslcommerz_sandbox');
            $table->enum('status', ['initiated', 'verified', 'failed', 'cancelled'])->default('initiated');
            $table->string('bank_tran_id')->nullable();
            $table->string('card_type')->nullable();
            $table->string('donor_note', 500)->nullable();
            $table->timestamp('verified_at')->nullable();
            $table->json('gateway_response')->nullable();
            $table->timestamps();
        });

        Schema::create('crowdfunding_updates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->constrained('crowdfunding_campaigns')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('title');
            $table->text('body');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('crowdfunding_updates');
        Schema::dropIfExists('crowdfunding_donations');
        Schema::dropIfExists('crowdfunding_campaigns');
        Schema::dropIfExists('clubs');
    }
};
