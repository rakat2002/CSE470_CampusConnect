<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('conversations', function (Blueprint $table) {
            $table->foreignId('listing_id')
                ->nullable()
                ->change();

            $table->foreignId('lost_found_claim_id')
                ->nullable()
                ->unique()
                ->after('listing_id')
                ->constrained('lost_found_claims')
                ->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('conversations', function (Blueprint $table) {
            $table->dropForeign(['lost_found_claim_id']);
            $table->dropUnique(['lost_found_claim_id']);
            $table->dropColumn('lost_found_claim_id');

            $table->foreignId('listing_id')
                ->nullable(false)
                ->change();
        });
    }
};