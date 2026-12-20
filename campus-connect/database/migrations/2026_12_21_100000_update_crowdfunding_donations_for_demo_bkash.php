<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('crowdfunding_donations', function (Blueprint $table) {
            if (! Schema::hasColumn('crowdfunding_donations', 'donor_name')) {
                $table->string('donor_name')->nullable()->after('user_id');
            }
            if (! Schema::hasColumn('crowdfunding_donations', 'donor_phone')) {
                $table->string('donor_phone', 20)->nullable()->after('donor_name');
            }
            if (! Schema::hasColumn('crowdfunding_donations', 'payment_method')) {
                $table->string('payment_method', 50)->default('bKash (Demo)')->after('payment_gateway');
            }
            if (! Schema::hasColumn('crowdfunding_donations', 'receipt_reference')) {
                $table->string('receipt_reference', 64)->nullable()->unique()->after('transaction_id');
            }
        });

        // Relax enum check constraint so status supports pending, successful, failed cleanly
        if (DB::getDriverName() === 'sqlite') {
            Schema::table('crowdfunding_donations', function (Blueprint $table) {
                $table->string('status', 30)->default('pending')->change();
            });
        } else {
            DB::statement("ALTER TABLE crowdfunding_donations MODIFY status VARCHAR(30) NOT NULL DEFAULT 'pending'");
        }

        // Normalize existing rows to pending / successful / failed & bKash demo method
        DB::table('crowdfunding_donations')->where('status', 'verified')->update(['status' => 'successful']);
        DB::table('crowdfunding_donations')->where('status', 'initiated')->update(['status' => 'pending']);
        DB::table('crowdfunding_donations')->where('status', 'cancelled')->update(['status' => 'failed']);

        DB::table('crowdfunding_donations')->update([
            'payment_gateway' => 'bkash_demo',
            'payment_method' => 'bKash (Demo)',
        ]);

        // Backfill donor_name and receipt_reference for existing rows
        $rows = DB::table('crowdfunding_donations')->get();
        foreach ($rows as $row) {
            $updates = [];
            if (empty($row->donor_name)) {
                $userName = DB::table('users')->where('id', $row->user_id)->value('name');
                if ($userName) {
                    $updates['donor_name'] = $userName;
                }
            }
            if ($row->status === 'successful' && empty($row->receipt_reference)) {
                $updates['receipt_reference'] = 'BK-RCPT-'.strtoupper(substr(md5($row->id.'-'.$row->transaction_id), 0, 8));
            }
            if (! empty($updates)) {
                DB::table('crowdfunding_donations')->where('id', $row->id)->update($updates);
            }
        }
    }

    public function down(): void
    {
        Schema::table('crowdfunding_donations', function (Blueprint $table) {
            foreach (['donor_name', 'donor_phone', 'payment_method', 'receipt_reference'] as $col) {
                if (Schema::hasColumn('crowdfunding_donations', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
