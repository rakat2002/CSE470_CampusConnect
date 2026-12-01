
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('study_buddy_requests', function (Blueprint $table) {
            $table->foreignId('study_buddy_post_id')
                ->nullable()
                ->after('id')
                ->constrained('study_buddy_posts')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('study_buddy_requests', function (Blueprint $table) {
            $table->dropConstrainedForeignId('study_buddy_post_id');
        });
    }
};
