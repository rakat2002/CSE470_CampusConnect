<?php

namespace Database\Seeders;

use App\Models\ConsultationSlot;
use App\Models\FacultyProfile;
use Illuminate\Database\Seeder;

class FacultyProfileSeeder extends Seeder
{
    public function run(): void
    {
        $faculties = [
            [
                'name' => 'Dr. Farhan Ahmed',
                'department' => 'CSE',
                'designation' => 'Associate Professor',
                'email' => 'farhan.ahmed@bracu.ac.bd',
                'office_location' => 'UB40502, Level 5, Building 4',
                'courses' => 'CSE470, CSE370, CSE221',
                'research_interests' => 'Software Engineering, Distributed Systems, Cloud Architecture',
                'consultation_days' => 'Sunday, Tuesday',
                'consultation_hours' => '11:00 AM - 01:00 PM',
                'slots' => [
                    ['day_of_week' => 'Sunday', 'start_time' => '11:00:00', 'end_time' => '12:30:00', 'location' => 'UB40502'],
                    ['day_of_week' => 'Tuesday', 'start_time' => '11:30:00', 'end_time' => '13:00:00', 'location' => 'UB40502'],
                ],
            ],
            [
                'name' => 'Dr. Nusrat Jahan',
                'department' => 'CSE',
                'designation' => 'Professor',
                'email' => 'nusrat.jahan@bracu.ac.bd',
                'office_location' => 'UB40410, Level 4, Building 4',
                'courses' => 'CSE422, CSE423, CSE428',
                'research_interests' => 'Artificial Intelligence, Natural Language Processing, Bangla LLMs',
                'consultation_days' => 'Monday, Wednesday',
                'consultation_hours' => '02:00 PM - 04:00 PM',
                'slots' => [
                    ['day_of_week' => 'Monday', 'start_time' => '14:00:00', 'end_time' => '15:30:00', 'location' => 'UB40410'],
                    ['day_of_week' => 'Wednesday', 'start_time' => '14:00:00', 'end_time' => '16:00:00', 'location' => 'UB40410'],
                ],
            ],
            [
                'name' => 'Tasnim Rahman',
                'department' => 'CSE',
                'designation' => 'Lecturer',
                'email' => 'tasnim.rahman@bracu.ac.bd',
                'office_location' => 'UB40308, Level 3, Building 4',
                'courses' => 'CSE110, CSE111, CSE220',
                'research_interests' => 'Data Structures, Competitive Programming, CS Education',
                'consultation_days' => 'Sunday, Thursday',
                'consultation_hours' => '10:00 AM - 12:00 PM',
                'slots' => [
                    ['day_of_week' => 'Sunday', 'start_time' => '10:00:00', 'end_time' => '11:30:00', 'location' => 'UB40308'],
                    ['day_of_week' => 'Thursday', 'start_time' => '10:30:00', 'end_time' => '12:00:00', 'location' => 'UB40308'],
                ],
            ],
            [
                'name' => 'Dr. Mahmudul Hasan',
                'department' => 'EEE',
                'designation' => 'Associate Professor',
                'email' => 'mahmudul.hasan@bracu.ac.bd',
                'office_location' => 'UB50214, Level 2, Building 5',
                'courses' => 'EEE201, EEE305, EEE411',
                'research_interests' => 'Embedded Systems, IoT, Smart Grids, VLSI Design',
                'consultation_days' => 'Monday, Wednesday',
                'consultation_hours' => '11:00 AM - 01:00 PM',
                'slots' => [
                    ['day_of_week' => 'Monday', 'start_time' => '11:00:00', 'end_time' => '12:30:00', 'location' => 'UB50214'],
                    ['day_of_week' => 'Wednesday', 'start_time' => '11:00:00', 'end_time' => '12:30:00', 'location' => 'UB50214'],
                ],
            ],
            [
                'name' => 'Sadia Afrin',
                'department' => 'BBA',
                'designation' => 'Senior Lecturer',
                'email' => 'sadia.afrin@bracu.ac.bd',
                'office_location' => 'UB20605, Level 6, Building 2',
                'courses' => 'BUS201, MKT301, FIN402',
                'research_interests' => 'FinTech Adoption, Digital Marketing, Startup Strategy',
                'consultation_days' => 'Sunday, Tuesday',
                'consultation_hours' => '01:30 PM - 03:30 PM',
                'slots' => [
                    ['day_of_week' => 'Sunday', 'start_time' => '13:30:00', 'end_time' => '15:00:00', 'location' => 'UB20605'],
                    ['day_of_week' => 'Tuesday', 'start_time' => '14:00:00', 'end_time' => '15:30:00', 'location' => 'UB20605'],
                ],
            ],
            [
                'name' => 'Arifur Rahman',
                'department' => 'Architecture',
                'designation' => 'Assistant Professor',
                'email' => 'arifur.rahman@bracu.ac.bd',
                'office_location' => 'ARC302, Level 3, Architecture Block',
                'courses' => 'ARC101, ARC204, ARC312',
                'research_interests' => 'Sustainable Urban Design, Green Campus Architecture',
                'consultation_days' => 'Tuesday, Thursday',
                'consultation_hours' => '03:00 PM - 05:00 PM',
                'slots' => [
                    ['day_of_week' => 'Tuesday', 'start_time' => '15:00:00', 'end_time' => '16:30:00', 'location' => 'ARC302'],
                    ['day_of_week' => 'Thursday', 'start_time' => '15:00:00', 'end_time' => '16:30:00', 'location' => 'ARC302'],
                ],
            ],
            [
                'name' => 'Dr. Sabrina Karim',
                'department' => 'Economics',
                'designation' => 'Associate Professor',
                'email' => 'sabrina.karim@bracu.ac.bd',
                'office_location' => 'UB30409, Level 4, Building 3',
                'courses' => 'ECO101, ECO202, ECO310',
                'research_interests' => 'Development Economics, Behavioral Policy, Labor Markets',
                'consultation_days' => 'Monday, Thursday',
                'consultation_hours' => '12:00 PM - 02:00 PM',
                'slots' => [
                    ['day_of_week' => 'Monday', 'start_time' => '12:00:00', 'end_time' => '13:30:00', 'location' => 'UB30409'],
                    ['day_of_week' => 'Thursday', 'start_time' => '12:30:00', 'end_time' => '14:00:00', 'location' => 'UB30409'],
                ],
            ],
            [
                'name' => 'Nabil Chowdhury',
                'department' => 'ENH',
                'designation' => 'Lecturer',
                'email' => 'nabil.chowdhury@bracu.ac.bd',
                'office_location' => 'UB30512, Level 5, Building 3',
                'courses' => 'ENG101, ENG102, ENG214',
                'research_interests' => 'Academic Writing, South Asian Literature, Media Studies',
                'consultation_days' => 'Sunday, Wednesday',
                'consultation_hours' => '09:30 AM - 11:30 AM',
                'slots' => [
                    ['day_of_week' => 'Sunday', 'start_time' => '09:30:00', 'end_time' => '11:00:00', 'location' => 'UB30512'],
                    ['day_of_week' => 'Wednesday', 'start_time' => '09:30:00', 'end_time' => '11:00:00', 'location' => 'UB30512'],
                ],
            ],
        ];

        foreach ($faculties as $data) {
            $slots = $data['slots'];
            unset($data['slots']);

            $profile = FacultyProfile::updateOrCreate(
                ['email' => $data['email']],
                array_merge($data, ['is_verified' => true])
            );

            foreach ($slots as $slot) {
                ConsultationSlot::firstOrCreate(
                    [
                        'faculty_profile_id' => $profile->id,
                        'day_of_week' => $slot['day_of_week'],
                        'start_time' => $slot['start_time'],
                    ],
                    [
                        'end_time' => $slot['end_time'],
                        'location' => $slot['location'],
                        'is_active' => true,
                    ]
                );
            }
        }
    }
}
