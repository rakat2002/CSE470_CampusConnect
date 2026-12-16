<?php

namespace Database\Seeders;

use App\Models\QueueService;
use Illuminate\Database\Seeder;

// Demo service counters for the Smart Campus Queue.
// Run: php artisan db:seed --class=QueueDemoSeeder
// Running it again resets these four demo services to the hours and locations below.
class QueueDemoSeeder extends Seeder
{
    public function run(): void
    {
        $services = [
            [
                'name' => 'Registrar Office',
                'location' => 'Main Building, Level 2',
                'description' => 'Transcripts, certificates, ID cards and course drop forms.',
                'default_service_minutes' => 8,
                'opens_at' => '09:30',
                'closes_at' => '17:30',
            ],
            [
                'name' => 'Accounts Office',
                'location' => 'Main Building, Level 2',
                'description' => 'Tuition payments, waivers and payment slips.',
                'default_service_minutes' => 5,
                'opens_at' => '09:30',
                'closes_at' => '15:30',
            ],
            [
                'name' => 'IT Help Desk',
                'location' => 'Main Building, Level 2',
                'description' => 'Student portal, Wi-Fi and email account problems.',
                'default_service_minutes' => 5,
                'opens_at' => '09:30',
                'closes_at' => '17:30',
            ],
            [
                'name' => 'Medical Centre',
                'location' => 'Main Building, Level 4',
                'description' => 'Basic check-ups and first aid.',
                'default_service_minutes' => 10,
                'opens_at' => '08:00',
                'closes_at' => '18:00',
            ],
        ];

        foreach ($services as $service) {
            QueueService::updateOrCreate(['name' => $service['name']], $service + ['status' => 'open']);
        }
    }
}