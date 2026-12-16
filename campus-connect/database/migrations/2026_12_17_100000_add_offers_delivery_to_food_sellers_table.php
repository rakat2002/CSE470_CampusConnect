<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Member 2, Campus Food: each kitchen decides whether it can deliver on campus
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('food_sellers', function (Blueprint $table) {
            // Existing kitchens keep delivery on, as before this change
            $table->boolean('offers_delivery')->default(true)->after('contact_phone');
        });
    }

    public function down(): void
    {
        Schema::table('food_sellers', function (Blueprint $table) {
            $table->dropColumn('offers_delivery');
        });
    }
};
