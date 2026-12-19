<?php

namespace Database\Seeders;

use App\Models\AlumniProfile;
use App\Models\ConsultationSlot;
use App\Models\FacultyProfile;
use App\Models\FacultyUnavailability;
use App\Models\HousingListing;
use App\Models\Ride;
use App\Models\RoommateRequest;
use App\Models\TransportNotice;
use App\Models\TransportRoute;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class Member4DemoSeeder extends Seeder
{
    public function run(): void
    {
        $alumniUser = User::firstOrCreate(
            ['email' => 'alumni.demo@g.bracu.ac.bd'],
            [
                'name' => 'Tanvir Ahmed',
                'student_id' => '19101055',
                'department' => 'CSE',
                'phone' => '01711000055',
                'role' => 'student',
                'password' => Hash::make('password123'),
                'email_verified_at' => now(),
            ]
        );

        $student = User::firstOrCreate(
            ['email' => 'student@campusconnect.test'],
            [
                'name' => 'Alex Student',
                'student_id' => '20101099',
                'department' => 'CSE',
                'phone' => '01711000099',
                'role' => 'student',
                'password' => Hash::make('password123'),
                'email_verified_at' => now(),
            ]
        );

        AlumniProfile::firstOrCreate(
            ['user_id' => $alumniUser->id],
            [
                'department' => 'CSE',
                'graduation_year' => 2023,
                'batch' => 'Spring 2019',
                'company' => 'Brain Station 23',
                'job_title' => 'Software Engineer',
                'industry' => 'Software',
                'location' => 'Dhaka, Bangladesh',
                'skills' => 'Laravel, React, TypeScript, MySQL',
                'bio' => 'Happy to guide BRACU juniors on web development, internships, and thesis topics.',
                'mentorship_available' => true,
                'show_company' => true,
                'show_location' => true,
                'show_batch' => true,
                'verification_status' => 'verified',
                'verified_at' => now(),
            ]
        );

        Ride::firstOrCreate(
            [
                'driver_id' => $student->id,
                'origin' => 'Uttara Sector 7',
                'destination' => 'BRAC University Merul Badda',
                'ride_date' => now()->addDay()->toDateString(),
            ],
            [
                'ride_time' => '08:00:00',
                'available_seats' => 3,
                'cost_per_seat' => 120,
                'notes' => 'Pickup near Rajlaxmi. AC sedan.',
                'status' => 'open',
            ]
        );

        Ride::firstOrCreate(
            [
                'driver_id' => $alumniUser->id,
                'origin' => 'BRAC University Merul Badda',
                'destination' => 'Dhanmondi 27',
                'ride_date' => now()->addDays(2)->toDateString(),
            ],
            [
                'ride_time' => '17:00:00',
                'available_seats' => 2,
                'cost_per_seat' => 100,
                'notes' => 'Leaving after the 4:30 PM slot.',
                'status' => 'open',
            ]
        );

        HousingListing::firstOrCreate(
            ['title' => 'Single seat in 3-bedroom flat near Merul Badda'],
            [
                'user_id' => $alumniUser->id,
                'description' => '5 minutes walk to campus. Wi-Fi, fridge, and maid available. Bills split equally.',
                'location' => 'Merul Badda',
                'housing_type' => 'seat',
                'gender_preference' => 'male',
                'available_from' => now()->addWeek()->toDateString(),
                'monthly_rent' => 6500,
                'status' => 'open',
            ]
        );

        RoommateRequest::firstOrCreate(
            ['title' => 'Looking for a roommate in Aftabnagar'],
            [
                'user_id' => $student->id,
                'description' => 'Prefer a quiet CSE/EEE student. Flexible on moving date.',
                'location' => 'Aftabnagar',
                'housing_type' => 'room',
                'gender_preference' => 'any',
                'available_from' => now()->addDays(10)->toDateString(),
                'budget' => 8000,
                'status' => 'open',
            ]
        );

        // F19 Demo Notice
        $firstRoute = TransportRoute::first();
        if ($firstRoute) {
            TransportNotice::firstOrCreate(
                [
                    'transport_route_id' => $firstRoute->id,
                    'message' => 'Bus is delayed by 15 minutes due to traffic near Kuril Flyover.',
                ],
                [
                    'notice_type' => 'delay',
                    'is_active' => true,
                ]
            );
        }

        // F20 Demo Consultation Slots & Unavailability
        $faculty = FacultyProfile::first();
        if ($faculty) {
            if (! $faculty->courses) {
                $faculty->update([
                    'courses' => 'CSE470, CSE370',
                    'research_interests' => 'Software Engineering, Machine Learning',
                    'is_verified' => true,
                ]);
            }

            ConsultationSlot::firstOrCreate(
                [
                    'faculty_profile_id' => $faculty->id,
                    'day_of_week' => 'Sunday',
                    'start_time' => '11:00:00',
                ],
                [
                    'end_time' => '12:30:00',
                    'location' => $faculty->office_location ?? 'UB-701',
                    'is_active' => true,
                ]
            );

            ConsultationSlot::firstOrCreate(
                [
                    'faculty_profile_id' => $faculty->id,
                    'day_of_week' => 'Tuesday',
                    'start_time' => '14:00:00',
                ],
                [
                    'end_time' => '15:30:00',
                    'location' => $faculty->office_location ?? 'UB-701',
                    'is_active' => true,
                ]
            );

            FacultyUnavailability::firstOrCreate(
                [
                    'faculty_profile_id' => $faculty->id,
                    'unavailable_date' => now()->addDays(5)->toDateString(),
                ],
                [
                    'reason' => 'Departmental meeting',
                ]
            );
        }
    }
}
