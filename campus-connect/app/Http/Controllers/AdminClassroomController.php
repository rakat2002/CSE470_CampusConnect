<?php

namespace App\Http\Controllers;

use App\Models\Room;
use App\Models\Course;
use App\Models\Section;
use App\Models\TimeSlot;
use App\Models\ClassSchedule;
use App\Models\SpecialReservation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Carbon\Carbon;
use Inertia\Inertia;

class AdminClassroomController extends Controller
{
    public function index()
    {
        $filenamePath = 'classroom-routines/last-upload-name.txt';

        $lastUploadedFileName = Storage::disk('local')->exists($filenamePath)
            ? Storage::disk('local')->get($filenamePath)
            : null;

        return Inertia::render('admin/classroom-routines', [
            'rooms' => Room::orderBy('building')
                ->orderBy('floor')
                ->orderBy('block')
                ->orderBy('room_number')
                ->get(),

            'courses' => Course::with('sections')
                ->orderBy('course_code')
                ->get(),

            'timeSlots' => TimeSlot::orderBy('start_time')->get(),

            'classSchedules' => ClassSchedule::with([
                'course', 'section', 'room', 'timeSlot',
            ])->orderBy('id')->paginate(50),

            'specialReservations' => SpecialReservation::with([
                'room', 'timeSlot',
            ])->orderBy('reservation_date')->get(),

            'lastUploadedFileName' => $lastUploadedFileName,
        ]);
    }

    /*
     * Normalize old room records and safely merge duplicates.
     */
    private function normalizeOldRooms()
    {
        $rooms = Room::all();

        foreach ($rooms as $room) {
            $building = $room->building;
            $floor = $room->floor;
            $block = $room->block ?? '';
            $roomNumber = $room->room_number;

            // Old format: floor = 07, room_number = A-01
            if (
                preg_match('/^[0-9]{2}$/', (string) $floor) &&
                preg_match('/^([A-Z])-([0-9]{2})$/', (string) $roomNumber, $matches) &&
                (empty($building) || $building === 'Not specified')
            ) {
                $building = 'BRACU Main Campus';
                $block = $matches[1];
                $roomNumber = $matches[2];
            }

            // Incorrect old format: building = AN1
            if (
                preg_match('/^([A-Z]{2})([1-9])$/', (string) $building, $matches) &&
                (empty($floor) || $floor === 'Not specified')
            ) {
                $building = $matches[1];
                $floor = '0' . $matches[2];
                $block = '';
            }

            // Incorrect old format: building = ASG
            if (
                preg_match('/^([A-Z]{2})G$/', (string) $building, $matches) &&
                (empty($floor) || $floor === 'Not specified')
            ) {
                $building = $matches[1];
                $floor = 'Ground';
                $block = '';
            }

            $block = $block ?? '';

            // No changes needed.
            if (
                $building === $room->building &&
                $floor === $room->floor &&
                $block === ($room->block ?? '') &&
                $roomNumber === $room->room_number
            ) {
                continue;
            }

            // Find an existing room with the corrected identity.
            $duplicate = Room::where('building', $building)
                ->where('floor', $floor)
                ->where('block', $block)
                ->where('room_number', $roomNumber)
                ->where('id', '!=', $room->id)
                ->first();

            if ($duplicate) {
                // Preserve existing room information if needed.
                if ($duplicate->capacity === null && $room->capacity !== null) {
                    $duplicate->capacity = $room->capacity;
                    $duplicate->save();
                }

                DB::table('class_schedules')
                    ->where('room_id', $room->id)
                    ->update(['room_id' => $duplicate->id]);

                DB::table('special_reservations')
                    ->where('room_id', $room->id)
                    ->update(['room_id' => $duplicate->id]);

                $room->delete();
            } else {
                $room->update([
                    'building' => $building,
                    'floor' => $floor,
                    'block' => $block,
                    'room_number' => $roomNumber,
                ]);
            }
        }
    }

    public function uploadRoutine(Request $request)
    {
        $request->validate([
            'file' => 'required|file|mimes:csv,txt|max:10240',
        ]);

        $handle = fopen(
            $request->file('file')->getRealPath(),
            'r'
        );

        if (!$handle) {
            return back()->withErrors([
                'file' => 'Could not read CSV file.',
            ]);
        }

        $expectedHeaders = [
            'sl',
            'course',
            'faculty',
            'section',
            'day',
            'start time',
            'end time',
            'room',
        ];

        $headers = fgetcsv($handle);

        $headers = array_map(function ($header) {
            $header = trim($header ?? '');
            $header = preg_replace('/^\xEF\xBB\xBF/', '', $header);

            return strtolower($header);
        }, $headers ?: []);

        if ($headers !== $expectedHeaders) {
            fclose($handle);

            return back()->withErrors([
                'file' => 'Invalid CSV headers. Required columns: SL, Course, Faculty, Section, Day, Start Time, End Time, Room.',
            ]);
        }

        $dayNames = [
            'SUN' => 'Sunday',
            'MON' => 'Monday',
            'TUE' => 'Tuesday',
            'WED' => 'Wednesday',
            'THU' => 'Thursday',
            'FRI' => 'Friday',
            'SAT' => 'Saturday',
            'SUNDAY' => 'Sunday',
            'MONDAY' => 'Monday',
            'TUESDAY' => 'Tuesday',
            'WEDNESDAY' => 'Wednesday',
            'THURSDAY' => 'Thursday',
            'FRIDAY' => 'Friday',
            'SATURDAY' => 'Saturday',
        ];

        $rows = [];
        $errors = [];
        $rowNumber = 1;

        while (($data = fgetcsv($handle)) !== false) {
            $rowNumber++;

            if (count($data) === 1 && trim($data[0] ?? '') === '') {
                continue;
            }

            if (count($data) !== 8) {
                $errors[] = "Row {$rowNumber}: Incorrect number of columns.";
                continue;
            }

            $data = array_map(
                fn ($value) => trim($value ?? ''),
                $data
            );

            if (strtolower($data[0]) === 'sl') {
                continue;
            }

            $sl = $data[0];
            $courseCode = strtoupper($data[1]);
            $faculty = $data[2];
            $sectionCode = $data[3];
            $dayInput = strtoupper($data[4]);
            $day = $dayNames[$dayInput] ?? null;

            if (
                $sl === '' ||
                !ctype_digit($sl) ||
                $courseCode === '' ||
                $sectionCode === '' ||
                $faculty === '' ||
                $day === null ||
                $data[5] === '' ||
                $data[6] === '' ||
                $data[7] === ''
            ) {
                $errors[] = "Row {$rowNumber}: Missing or invalid required information.";
                continue;
            }

            try {
                $startTime = Carbon::parse($data[5])->format('H:i:s');
                $endTime = Carbon::parse($data[6])->format('H:i:s');
            } catch (\Throwable $e) {
                $errors[] = "Row {$rowNumber}: Invalid time.";
                continue;
            }

            if ($endTime <= $startTime) {
                $errors[] = "Row {$rowNumber}: End time must be after start time.";
                continue;
            }

            $roomCode = strtoupper(trim($data[7]));

            // Resolve multiple room assignments in one CSV cell.
            if (str_contains($roomCode, ';')) {
                $matchedRoom = null;

                foreach (explode(';', $roomCode) as $assignment) {
                    $assignment = trim($assignment);

                    if (preg_match(
                        '/^(SUN|MON|TUE|WED|THU|FRI|SAT)\s+(.+?):\s*([A-Z0-9-]+)$/i',
                        $assignment,
                        $matches
                    )) {
                        $assignmentDay = strtoupper($matches[1]);

                        try {
                            $assignmentTime = Carbon::parse($matches[2])->format('H:i:s');
                        } catch (\Throwable $e) {
                            continue;
                        }

                        if (
                            ($dayNames[$assignmentDay] ?? null) === $day &&
                            $assignmentTime === $startTime
                        ) {
                            $matchedRoom = strtoupper($matches[3]);
                            break;
                        }
                    }
                }

                if (!$matchedRoom) {
                    $errors[] = "Row {$rowNumber}: Could not match room assignment with schedule day and time.";
                    continue;
                }

                $roomCode = $matchedRoom;
            }

            $building = null;
            $floor = null;
            $block = '';
            $roomNumber = null;
            $roomSuffix = null;

            // Old format: 07A-02C
            if (preg_match(
                '/^([0-9]{2})([A-Z])-([0-9]{2})([CLT])$/',
                $roomCode,
                $matches
            )) {
                $building = 'BRACU Main Campus';
                $floor = $matches[1];
                $block = $matches[2];
                $roomNumber = $matches[3];
                $roomSuffix = $matches[4];
            }

            // New format: AN1-04C or ASG-12L
            elseif (preg_match(
                '/^([A-Z]{2})([0-9G])-([0-9]{2})([CLT])$/',
                $roomCode,
                $matches
            )) {
                $building = $matches[1];

                $floor = $matches[2] === 'G'
                    ? 'Ground'
                    : '0' . $matches[2];

                $roomNumber = $matches[3];
                $roomSuffix = $matches[4];
            } else {
                $errors[] = "Row {$rowNumber}: Unsupported room code: {$roomCode}.";
                continue;
            }

            $roomType = match ($roomSuffix) {
                'C' => 'classroom',
                'L' => 'lab',
                'T' => 'lecture_theatre',
            };

            $rows[] = [
                'course_code' => $courseCode,
                'section_code' => $sectionCode,
                'day_of_week' => $day,
                'start_time' => $startTime,
                'end_time' => $endTime,
                'room_code' => $roomCode,
                'building' => $building,
                'floor' => $floor,
                'block' => $block,
                'room_number' => $roomNumber,
                'room_type' => $roomType,
                'row_number' => $rowNumber,
            ];
        }

        fclose($handle);

        // Reject overlapping classes in the same room and weekday.
        for ($i = 0; $i < count($rows); $i++) {
            for ($j = $i + 1; $j < count($rows); $j++) {
                $a = $rows[$i];
                $b = $rows[$j];

                if (
                    $a['room_code'] === $b['room_code'] &&
                    $a['day_of_week'] === $b['day_of_week'] &&
                    $a['start_time'] < $b['end_time'] &&
                    $b['start_time'] < $a['end_time']
                ) {
                    $errors[] = "Rows {$a['row_number']} and {$b['row_number']}: Room has overlapping classes.";
                }
            }
        }

        if (count($rows) === 0) {
            $errors[] = 'CSV contains no valid schedule rows.';
        }

        if (!empty($errors)) {
            return back()->withErrors([
                'file' => implode("\n", $errors),
            ]);
        }

        DB::transaction(function () use ($rows) {

            // Normalize existing room records first.
            $this->normalizeOldRooms();

            // Replace class schedules after successful validation.
            ClassSchedule::query()->delete();

            foreach ($rows as $row) {
                $course = Course::firstOrCreate(
                    ['course_code' => $row['course_code']],
                    ['course_title' => null]
                );

                $section = Section::firstOrCreate([
                    'course_id' => $course->id,
                    'section_code' => $row['section_code'],
                ]);

                // Block is stored as an empty string when not applicable.
                $room = Room::where('building', $row['building'])
                    ->where('floor', $row['floor'])
                    ->where('block', $row['block'])
                    ->where('room_number', $row['room_number'])
                    ->first();

                if (!$room) {
                    $room = Room::create([
                        'building' => $row['building'],
                        'floor' => $row['floor'],
                        'block' => $row['block'],
                        'room_number' => $row['room_number'],
                        'room_type' => $row['room_type'],
                        'capacity' => null,
                    ]);
                } else {
                    $room->update([
                        'room_type' => $row['room_type'],
                    ]);
                }

                $timeSlot = TimeSlot::firstOrCreate([
                    'start_time' => $row['start_time'],
                    'end_time' => $row['end_time'],
                ]);

                ClassSchedule::create([
                    'course_id' => $course->id,
                    'section_id' => $section->id,
                    'room_id' => $room->id,
                    'time_slot_id' => $timeSlot->id,
                    'day_of_week' => $row['day_of_week'],
                ]);
            }
        });

        // Save the filename only after the routine upload succeeds.
        Storage::disk('local')->put(
            'classroom-routines/last-upload-name.txt',
            $request->file('file')->getClientOriginalName()
        );

        return back()->with(
            'success',
            'Class routine uploaded successfully.'
        );
    }

    public function updateRoom(Request $request, Room $room)
    {
        $validated = $request->validate([
            'building' => 'required|string|max:100',
            'floor' => 'required|string|max:50',
            'block' => 'nullable|string|max:20',
            'room_number' => 'required|string|max:50',
            'room_type' => 'required|in:classroom,lab,lecture_theatre',
            'capacity' => 'nullable|integer|min:1',
        ]);

        $validated['block'] = $validated['block'] ?? '';

        $duplicateRoom = Room::where('building', $validated['building'])
            ->where('floor', $validated['floor'])
            ->where('block', $validated['block'])
            ->where('room_number', $validated['room_number'])
            ->where('id', '!=', $room->id)
            ->exists();

        if ($duplicateRoom) {
            return back()->withErrors([
                'room_number' => 'This room already exists in the selected building, floor and block.',
            ]);
        }

        $room->update($validated);

        return back()->with(
            'success',
            'Room information updated successfully.'
        );
    }

    public function updateSchedule(Request $request, ClassSchedule $classSchedule)
    {
        $validated = $request->validate([
            'course_id' => 'required|exists:courses,id',
            'section_id' => 'required|exists:sections,id',
            'room_id' => 'required|exists:rooms,id',
            'time_slot_id' => 'required|exists:time_slots,id',
            'day_of_week' => 'required|in:Sunday,Monday,Tuesday,Wednesday,Thursday,Friday,Saturday',
        ]);

        $sectionBelongsToCourse = Section::where('id', $validated['section_id'])
            ->where('course_id', $validated['course_id'])
            ->exists();

        if (!$sectionBelongsToCourse) {
            return back()->withErrors([
                'section_id' => 'The selected section does not belong to this course.',
            ]);
        }

        $selectedSlot = TimeSlot::findOrFail($validated['time_slot_id']);

        $overlappingClass = ClassSchedule::where('room_id', $validated['room_id'])
            ->where('day_of_week', $validated['day_of_week'])
            ->where('id', '!=', $classSchedule->id)
            ->whereHas('timeSlot', function ($query) use ($selectedSlot) {
                $query->where('start_time', '<', $selectedSlot->end_time)
                    ->where('end_time', '>', $selectedSlot->start_time);
            })
            ->exists();

        if ($overlappingClass) {
            return back()->withErrors([
                'time_slot_id' => 'This room already has a class during the selected time.',
            ]);
        }

        $classSchedule->update($validated);

        return back()->with(
            'success',
            'Class schedule updated successfully.'
        );
    }

    public function storeReservation(Request $request)
    {
        $validated = $request->validate([
            'room_id' => 'required|exists:rooms,id',
            'reservation_date' => 'required|date',
            'time_slot_id' => 'required|exists:time_slots,id',
            'reservation_type' => 'required|in:exam,event',
            'title' => 'required|string|max:255',
        ]);

        $date = Carbon::parse($validated['reservation_date']);
        $dayOfWeek = $date->format('l');

        $selectedSlot = TimeSlot::findOrFail($validated['time_slot_id']);

        $classConflict = ClassSchedule::where('room_id', $validated['room_id'])
            ->where('day_of_week', $dayOfWeek)
            ->whereHas('timeSlot', function ($query) use ($selectedSlot) {
                $query->where('start_time', '<', $selectedSlot->end_time)
                    ->where('end_time', '>', $selectedSlot->start_time);
            })
            ->exists();

        if ($classConflict) {
            return back()->withErrors([
                'time_slot_id' => 'This room already has a class during the selected time.',
            ]);
        }

        $reservationConflict = SpecialReservation::where(
            'room_id',
            $validated['room_id']
        )
            ->whereDate('reservation_date', $date->toDateString())
            ->whereHas('timeSlot', function ($query) use ($selectedSlot) {
                $query->where('start_time', '<', $selectedSlot->end_time)
                    ->where('end_time', '>', $selectedSlot->start_time);
            })
            ->exists();

        if ($reservationConflict) {
            return back()->withErrors([
                'time_slot_id' => 'This room already has a reservation during the selected time.',
            ]);
        }

        SpecialReservation::create($validated);

        return back()->with(
            'success',
            'Special reservation added successfully.'
        );
    }
}
