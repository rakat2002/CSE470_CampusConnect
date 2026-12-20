

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Drop old unique index only if it still exists.
        $indexes = collect(Schema::getIndexes('rooms'));

        if ($indexes->contains('name', 'rooms_building_room_number_unique')) {
            Schema::table('rooms', function (Blueprint $table) {
                $table->dropUnique('rooms_building_room_number_unique');
            });
        }

        // Replace NULL block values with empty strings.
        DB::table('rooms')
            ->whereNull('block')
            ->update(['block' => '']);

        // Make block non-nullable.
        Schema::table('rooms', function (Blueprint $table) {
            $table->string('block', 20)->default('')->change();
        });

        // Add a unique index using column prefixes to fit MySQL's limit.
        $indexes = collect(Schema::getIndexes('rooms'));

        if (!$indexes->contains('name', 'rooms_location_unique')) {
            if (DB::getDriverName() === 'sqlite') {
                Schema::table('rooms', function (Blueprint $table) {
                    $table->unique(['building', 'floor', 'block', 'room_number'], 'rooms_location_unique');
                });
            } else {
                DB::statement(
                    'CREATE UNIQUE INDEX rooms_location_unique
                    ON rooms (building(100), floor(20), block(20), room_number(20))'
                );
            }
        }
    }

    public function down(): void
    {
        $indexes = collect(Schema::getIndexes('rooms'));

        if ($indexes->contains('name', 'rooms_location_unique')) {
            Schema::table('rooms', function (Blueprint $table) {
                $table->dropUnique('rooms_location_unique');
            });
        }
    }
};
