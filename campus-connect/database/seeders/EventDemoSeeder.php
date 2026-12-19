<?php

namespace Database\Seeders;

use App\Models\Event;
use App\Models\EventRegistration;
use App\Models\User;
use Illuminate\Database\Seeder;

class EventDemoSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::where('role', 'admin')->first();
        $student = User::where('role', 'student')->first();

        if (! $admin || ! $student) {
            return;
        }

        $now = now(Event::TIMEZONE);

        $techTalk = Event::firstOrCreate(
            ['title' => 'AI & Web Engineering Seminar'],
            [
                'user_id' => $admin->id,
                'description' => 'Join faculty and industry guests to explore practical applications of modern web engineering and applied AI.',
                'category' => 'Seminar',
                'event_date' => $now->copy()->addDays(7)->toDateString(),
                'start_time' => '14:00',
                'end_time' => '16:30',
                'venue' => 'University Auditorium, Level 1',
                'capacity' => 80,
                'registration_deadline' => $now->copy()->addDays(6)->setTime(23, 59)->format('Y-m-d H:i:s'),
                'status' => 'published',
            ]
        );

        Event::firstOrCreate(
            ['title' => 'Campus Open Mic & Cultural Evening'],
            [
                'user_id' => $student->id,
                'description' => 'An evening of music, poetry, and student performances hosted by the cultural community. Free entry for all students.',
                'category' => 'Cultural',
                'event_date' => $now->copy()->addDays(12)->toDateString(),
                'start_time' => '17:00',
                'end_time' => '20:00',
                'venue' => 'Central Courtyard Stage',
                'capacity' => 120,
                'registration_deadline' => $now->copy()->addDays(11)->setTime(18, 0)->format('Y-m-d H:i:s'),
                'status' => 'pending',
            ]
        );

        EventRegistration::firstOrCreate(
            [
                'event_id' => $techTalk->id,
                'user_id' => $student->id,
            ],
            [
                'status' => 'registered',
            ]
        );
    }
}
