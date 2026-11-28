<?php

namespace Database\Seeders;

use App\Models\QueueService;
use Illuminate\Database\Seeder;

// Demo service counters for the Smart Campus Queue.
// Run: php artisan db:seed --class=QueueDemoSeeder
class QueueDemoSeeder extends Seeder
{
    public function run(): void
    {
        $services = [
            [
                'name' => 'Registrar Office',
                'location' => 'Main Building, Level 2',
                'description' => 'Transcripts, certificates, ID cards and course drop forms.',
                'default_service_minutes' => 6,
                'opens_at' => '09:00',
                'closes_at' => '17:00',
            ],
            [
                'name' => 'Accounts Office',
                'location' => 'Main Building, Level 3',
                'description' => 'Tuition payments, waivers and payment slips.',
                'default_service_minutes' => 5,
                'opens_at' => '09:30',
                'closes_at' => '16:30',
            ],
            [
                'name' => 'IT Help Desk',
                'location' => 'Library Ground Floor',
                'description' => 'Student portal, Wi-Fi and email account problems.',
                'default_service_minutes' => 8,
                'opens_at' => '08:00',
                'closes_at' => '20:00',
            ],
            [
                'name' => 'Medical Centre',
                'location' => 'Student Centre, Level 1',
                'description' => 'Basic check-ups and first aid.',
                'default_service_minutes' => 10,
                'opens_at' => '08:00',
                'closes_at' => '18:00',
            ],
        ];

        foreach ($services as $service) {
            QueueService::firstOrCreate(['name' => $service['name']], $service + ['status' => 'open']);
        }
    }
}
