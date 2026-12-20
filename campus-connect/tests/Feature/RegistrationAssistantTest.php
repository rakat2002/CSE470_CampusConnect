<?php

use App\Models\ClassSchedule;
use App\Models\Course;
use App\Models\CourseMetadata;
use App\Models\DummyRoutine;
use App\Models\Room;
use App\Models\Section;
use App\Models\SectionMetadata;
use App\Models\TimeSlot;
use App\Models\User;

test('student can create routine and overlapping sections are blocked', function () {
    $student = User::factory()->create(['role' => 'student', 'department' => 'CSE']);

    $slot1 = TimeSlot::create(['start_time' => '09:30:00', 'end_time' => '11:00:00']);
    $roomA = Room::create(['building' => 'UB', 'floor' => '3', 'block' => 'A', 'room_number' => '310', 'room_type' => 'classroom', 'capacity' => 40]);
    $roomB = Room::create(['building' => 'UB', 'floor' => '3', 'block' => 'A', 'room_number' => '311', 'room_type' => 'classroom', 'capacity' => 40]);

    $c1 = Course::create(['course_code' => 'CSE201', 'course_title' => 'Discrete Math']);
    $c2 = Course::create(['course_code' => 'CSE202', 'course_title' => 'Digital Logic']);
    CourseMetadata::create(['course_id' => $c1->id, 'department' => 'CSE', 'credits' => 3.0, 'is_offered' => true]);
    CourseMetadata::create(['course_id' => $c2->id, 'department' => 'CSE', 'credits' => 3.0, 'is_offered' => true]);

    $s1 = Section::create(['course_id' => $c1->id, 'section_code' => '01']);
    $s2 = Section::create(['course_id' => $c2->id, 'section_code' => '01']);
    SectionMetadata::create(['section_id' => $s1->id, 'seat_capacity' => 35, 'seats_taken' => 10, 'is_offered' => true]);
    SectionMetadata::create(['section_id' => $s2->id, 'seat_capacity' => 35, 'seats_taken' => 10, 'is_offered' => true]);

    ClassSchedule::create(['course_id' => $c1->id, 'section_id' => $s1->id, 'room_id' => $roomA->id, 'time_slot_id' => $slot1->id, 'day_of_week' => 'Sunday']);
    ClassSchedule::create(['course_id' => $c2->id, 'section_id' => $s2->id, 'room_id' => $roomB->id, 'time_slot_id' => $slot1->id, 'day_of_week' => 'Sunday']);

    $this->actingAs($student)
        ->post('/registration-assistant/routines', ['name' => 'Plan A'])
        ->assertRedirect();

    $routine = DummyRoutine::where('user_id', $student->id)->first();
    expect($routine)->not->toBeNull();

    $this->actingAs($student)
        ->post("/registration-assistant/routines/{$routine->id}/courses", [
            'course_id' => $c1->id,
            'section_id' => $s1->id,
        ])
        ->assertRedirect();

    // Adding overlapping section must be rejected
    $this->actingAs($student)
        ->post("/registration-assistant/routines/{$routine->id}/courses", [
            'course_id' => $c2->id,
            'section_id' => $s2->id,
        ])
        ->assertSessionHasErrors('section');

    // PDF export works
    $pdf = $this->actingAs($student)->get("/registration-assistant/routines/{$routine->id}/export-pdf");
    $pdf->assertOk();
    expect($pdf->headers->get('content-type'))->toContain('application/pdf');
    expect($pdf->getContent())->toStartWith('%PDF-1.4');
});
