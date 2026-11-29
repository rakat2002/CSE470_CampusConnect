<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // A student who turned on seller functions
        Schema::create('food_sellers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('kitchen_name', 80);
            $table->string('pickup_location', 150);
            $table->string('contact_phone', 20);
            $table->string('description', 500)->nullable();
            $table->string('status', 12)->default('active'); // active, suspended
            $table->timestamps();
        });

        // A dish a seller cooks
        Schema::create('food_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('food_seller_id')->constrained()->cascadeOnDelete();
            $table->string('name', 80);
            $table->string('description', 500)->nullable();
            $table->unsignedInteger('price'); // in taka
            $table->string('category', 40);
            $table->string('image_path')->nullable();
            $table->json('available_days'); // 0 = Sunday ... 6 = Saturday
            $table->unsignedSmallInteger('daily_limit');
            $table->boolean('is_available')->default(true); // set by the seller
            $table->boolean('is_hidden')->default(false); // set by the admin
            $table->timestamps();
        });

        // The customer's cart, saved on the server
        Schema::create('food_cart_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('food_item_id')->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('quantity');
            $table->timestamps();

            $table->unique(['user_id', 'food_item_id']);
        });

        // One order always belongs to one seller
        Schema::create('food_orders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete(); // the customer
            $table->foreignId('food_seller_id')->constrained()->cascadeOnDelete();
            $table->date('order_date');
            // placed, accepted, preparing, ready, completed, rejected, cancelled
            $table->string('status', 12)->default('placed');
            $table->string('fulfilment', 10); // pickup, delivery
            $table->string('delivery_location', 150)->nullable();
            $table->string('note', 300)->nullable();
            $table->unsignedInteger('total');
            $table->string('rejection_reason', 300)->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();

            $table->index(['food_seller_id', 'status']);
            $table->index(['user_id', 'status']);
        });

        // Lines of an order. Name and price are copied, so later menu changes do not change old orders.
        Schema::create('food_order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('food_order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('food_item_id')->nullable()->constrained()->nullOnDelete();
            $table->string('item_name', 80);
            $table->unsignedInteger('unit_price');
            $table->unsignedSmallInteger('quantity');
            $table->unsignedInteger('line_total');
            $table->timestamps();
        });

        // One review per completed order
        Schema::create('food_reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('food_order_id')->unique()->constrained()->cascadeOnDelete();
            $table->foreignId('food_seller_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('rating');
            $table->string('comment', 500)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('food_reviews');
        Schema::dropIfExists('food_order_items');
        Schema::dropIfExists('food_orders');
        Schema::dropIfExists('food_cart_items');
        Schema::dropIfExists('food_items');
        Schema::dropIfExists('food_sellers');
    }
};
