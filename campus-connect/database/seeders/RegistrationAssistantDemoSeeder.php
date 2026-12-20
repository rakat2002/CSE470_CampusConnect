<?php

namespace Database\Seeders;

use App\Models\ClassSchedule;
use App\Models\Course;
use App\Models\CourseMetadata;
use App\Models\DegreePlanItem;
use App\Models\DummyRoutine;
use App\Models\DummyRoutineItem;
use App\Models\RegistrationRule;
use App\Models\Room;
use App\Models\Section;
use App\Models\SectionMetadata;
use App\Models\StudentCompletedCourse;
use App\Models\TimeSlot;
use App\Models\User;
use Illuminate\Database\Seeder;

class RegistrationAssistantDemoSeeder extends Seeder
{
    public function run(): void
    {
        // Registration Rules
        RegistrationRule::firstOrCreate(
            ['department' => 'CSE'],
            ['min_credits' => 9.0, 'max_credits' => 18.0, 'active_semester' => 'Spring 2027']
        );
        RegistrationRule::firstOrCreate(
            ['department' => 'ALL'],
            ['min_credits' => 9.0, 'max_credits' => 18.0, 'active_semester' => 'Spring 2027']
        );

        // Only create sample rooms/slots/courses/schedules if courses table is empty (never overwrites CSV uploads)
        $slotData = [
            ['08:00:00', '09:30:00'],
            ['09:30:00', '11:00:00'],
            ['11:00:00', '12:30:00'],
            ['12:30:00', '14:00:00'],
            ['14:00:00', '15:30:00'],
            ['15:30:00', '17:00:00'],
        ];

        $slots = [];
        foreach ($slotData as $idx => [$start, $end]) {
            $slots[$idx + 1] = TimeSlot::firstOrCreate(['start_time' => $start, 'end_time' => $end]);
        }

        $roomSpecs = [
            ['UB', '3', 'A', '301', 'classroom', 45],
            ['UB', '3', 'A', '302', 'classroom', 45],
            ['UB', '4', 'B', '401', 'lab', 30],
            ['UB', '4', 'B', '402', 'lab', 30],
            ['UB', '5', 'A', '501', 'classroom', 50],
        ];
        $rooms = [];
        foreach ($roomSpecs as $idx => [$b, $f, $bl, $num, $type, $cap]) {
            $rooms[$idx + 1] = Room::firstOrCreate(
                ['building' => $b, 'floor' => $f, 'block' => $bl, 'room_number' => $num],
                ['room_type' => $type, 'capacity' => $cap]
            );
        }

        $catalog = [
            [
                'code' => 'CSE111', 'title' => 'Programming Language II', 'credits' => 3.0, 'is_lab' => false, 'level' => 1, 'offered' => true, 'prereqs' => [],
                'sections' => [
                    ['01', 'Dr. Hasan', 40, 32, [['Sunday', 1, 1], ['Tuesday', 1, 1]]],
                ],
            ],
            [
                'code' => 'MAT120', 'title' => 'Integral Calculus & Differential Equations', 'credits' => 3.0, 'is_lab' => false, 'level' => 1, 'offered' => true, 'prereqs' => [],
                'sections' => [
                    ['01', 'Prof. Karim', 40, 28, [['Monday', 1, 2], ['Wednesday', 1, 2]]],
                ],
            ],
            [
                'code' => 'CSE220', 'title' => 'Data Structures', 'credits' => 3.0, 'is_lab' => false, 'level' => 2, 'offered' => true, 'prereqs' => ['CSE111'],
                'sections' => [
                    ['01', 'Dr. Nadia Rahman', 40, 30, [['Sunday', 2, 1], ['Tuesday', 2, 1]]],
                    ['02', 'Mr. Tanvir Ahmed', 40, 40, [['Monday', 2, 2], ['Wednesday', 2, 2]]],
                ],
            ],
            [
                'code' => 'CSE221', 'title' => 'Algorithms', 'credits' => 3.0, 'is_lab' => false, 'level' => 3, 'offered' => true, 'prereqs' => ['CSE220'],
                'sections' => [
                    ['01', 'Dr. Farhana Islam', 35, 22, [['Sunday', 2, 2], ['Tuesday', 2, 2]]],
                    ['02', 'Mr. Sajid Hossain', 35, 19, [['Monday', 3, 5], ['Wednesday', 3, 5]]],
                ],
            ],
            [
                'code' => 'CSE370', 'title' => 'Database Systems', 'credits' => 3.0, 'is_lab' => false, 'level' => 3, 'offered' => true, 'prereqs' => ['CSE220'],
                'sections' => [
                    ['01', 'Dr. Shakil Chowdhury', 40, 25, [['Sunday', 3, 1], ['Tuesday', 3, 1]]],
                    ['02', 'Ms. Maliha Noor', 40, 18, [['Monday', 2, 1], ['Wednesday', 2, 1]]],
                ],
            ],
            [
                'code' => 'CSE370L', 'title' => 'Database Systems Lab', 'credits' => 1.5, 'is_lab' => true, 'level' => 3, 'offered' => true, 'prereqs' => ['CSE220'],
                'sections' => [
                    ['01', 'Mr. Arif Mahmud', 30, 15, [['Thursday', 2, 3]]],
                    ['02', 'Ms. Sumaiya Akter', 30, 10, [['Sunday', 3, 4]]],
                ],
            ],
            [
                'code' => 'CSE330', 'title' => 'Numerical Methods', 'credits' => 3.0, 'is_lab' => false, 'level' => 3, 'offered' => true, 'prereqs' => ['MAT120'],
                'sections' => [
                    ['01', 'Dr. Imran Kabir', 40, 21, [['Monday', 1, 5], ['Wednesday', 1, 5]]],
                    ['02', 'Ms. Ritu Das', 40, 12, [['Sunday', 4, 2], ['Tuesday', 4, 2]]],
                ],
            ],
            [
                'code' => 'CSE470', 'title' => 'Software Engineering', 'credits' => 3.0, 'is_lab' => false, 'level' => 4, 'offered' => true, 'prereqs' => ['CSE370'],
                'sections' => [
                    ['01', 'Dr. Mahmudul Haque', 40, 16, [['Sunday', 5, 5], ['Tuesday', 5, 5]]],
                    ['02', 'Ms. Tasnim Zara', 40, 11, [['Monday', 4, 5], ['Wednesday', 4, 5]]],
                ],
            ],
            [
                'code' => 'CSE421', 'title' => 'Computer Networks', 'credits' => 3.0, 'is_lab' => false, 'level' => 4, 'offered' => true, 'prereqs' => ['CSE221'],
                'sections' => [
                    ['01', 'Dr. Rafiq Hasan', 35, 14, [['Thursday', 3, 1]]],
                ],
            ],
        ];

        $courseMap = [];
        foreach ($catalog as $spec) {
            $course = Course::firstOrCreate(
                ['course_code' => $spec['code']],
                ['course_title' => $spec['title']]
            );
            $courseMap[$spec['code']] = $course;

            CourseMetadata::firstOrCreate(
                ['course_id' => $course->id],
                [
                    'department' => 'CSE',
                    'credits' => $spec['credits'],
                    'is_lab' => $spec['is_lab'],
                    'semester_level' => $spec['level'],
                    'is_offered' => $spec['offered'],
                ]
            );

            DegreePlanItem::firstOrCreate(
                ['department' => 'CSE', 'course_id' => $course->id],
                ['semester_number' => $spec['level'], 'is_required' => true]
            );

            foreach ($spec['sections'] as [$secCode, $faculty, $cap, $taken, $schedList]) {
                $section = Section::firstOrCreate([
                    'course_id' => $course->id,
                    'section_code' => $secCode,
                ]);

                SectionMetadata::firstOrCreate(
                    ['section_id' => $section->id],
                    [
                        'faculty_name' => $faculty,
                        'seat_capacity' => $cap,
                        'seats_taken' => $taken,
                        'is_offered' => true,
                    ]
                );

                foreach ($schedList as [$day, $slotIdx, $roomIdx]) {
                    $room = $rooms[$roomIdx];
                    $slot = $slots[$slotIdx];
                    $exists = ClassSchedule::where('room_id', $room->id)
                        ->where('day_of_week', $day)
                        ->where('time_slot_id', $slot->id)
                        ->exists();
                    if (! $exists) {
                        ClassSchedule::create([
                            'course_id' => $course->id,
                            'section_id' => $section->id,
                            'room_id' => $room->id,
                            'time_slot_id' => $slot->id,
                            'day_of_week' => $day,
                        ]);
                    }
                }
            }
        }

        // Prerequisites
        foreach ($catalog as $spec) {
            $course = $courseMap[$spec['code']];
            $prereqIds = array_map(fn ($pCode) => $courseMap[$pCode]->id, $spec['prereqs']);
            if (! empty($prereqIds)) {
                $course->prerequisites()->syncWithoutDetaching($prereqIds);
            }
        }

        // Demo completed courses & sample preferred routine for demo student
        $student = User::where('email', 'student@campusconnect.test')->first();
        if ($student) {
            foreach (['CSE111', 'MAT120', 'CSE220'] as $doneCode) {
                StudentCompletedCourse::firstOrCreate([
                    'user_id' => $student->id,
                    'course_id' => $courseMap[$doneCode]->id,
                ], ['completed_semester' => 'Fall 2026']);
            }

            $routine = DummyRoutine::firstOrCreate(
                ['user_id' => $student->id, 'name' => 'Balanced Morning Routine'],
                [
                    'semester' => 'Spring 2027',
                    'notes' => 'Avoids late afternoon classes and balances theory + lab.',
                    'preferred_days' => ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'],
                    'is_preferred' => true,
                ]
            );

            $starterPairs = [
                ['CSE221', '01'],
                ['CSE370', '01'],
                ['CSE370L', '01'],
                ['CSE330', '01'],
            ];

            foreach ($starterPairs as [$cCode, $sCode]) {
                $c = $courseMap[$cCode] ?? null;
                if (! $c) {
                    continue;
                }
                $s = Section::where('course_id', $c->id)->where('section_code', $sCode)->first();
                if ($s) {
                    DummyRoutineItem::firstOrCreate([
                        'dummy_routine_id' => $routine->id,
                        'course_id' => $c->id,
                    ], ['section_id' => $s->id]);
                }
            }
        }
    }
}
