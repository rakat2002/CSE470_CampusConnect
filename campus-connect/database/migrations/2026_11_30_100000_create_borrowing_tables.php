<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // An item that can be lent: owned by the university (many units) or by a student (one unit)
        Schema::create('borrow_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete(); // who listed it
            $table->string('owner_type', 12); // university, student
            $table->string('name', 100);
            $table->string('category', 40);
            $table->string('description', 1000)->nullable();
            $table->string('image_path')->nullable();
            $table->unsignedSmallInteger('total_quantity')->default(1);
            $table->unsignedSmallInteger('available_quantity')->default(1);
            $table->unsignedTinyInteger('max_borrow_days')->default(3);
            $table->timestamps();
        });

        // One borrowing request for one unit of an item
        Schema::create('borrow_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('borrow_item_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete(); // the borrower
            $table->date('start_date');
            $table->date('return_date');
            $table->string('message', 300)->nullable();
            // requested, approved, rejected, cancelled, borrowed, overdue, returned
            $table->string('status', 12)->default('requested');
            $table->string('approver_note', 300)->nullable();
            $table->timestamp('decided_at')->nullable();
            $table->timestamp('borrowed_at')->nullable();
            $table->timestamp('returned_at')->nullable();
            $table->timestamps();

            $table->index(['borrow_item_id', 'status']);
            $table->index(['user_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('borrow_requests');
        Schema::dropIfExists('borrow_items');
    }
};
