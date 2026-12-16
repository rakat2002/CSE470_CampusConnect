
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('rooms', function (Blueprint $table) {
            $table->string('building')->nullable()->change();
            $table->string('floor')->nullable()->change();
        });

        DB::statement("
            ALTER TABLE rooms
            MODIFY room_type
            ENUM('classroom', 'lab', 'lecture_theatre')
            NOT NULL
        ");
    }

    public function down(): void
    {
        DB::table('rooms')
            ->where('room_type', 'lecture_theatre')
            ->update(['room_type' => 'classroom']);

        DB::statement("
            ALTER TABLE rooms
            MODIFY room_type
            ENUM('classroom', 'lab')
            NOT NULL
        ");

        Schema::table('rooms', function (Blueprint $table) {
            $table->string('building')->nullable(false)->change();
            $table->string('floor')->nullable(false)->change();
        });
    }
};
