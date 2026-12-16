<?php

namespace App\Http\Controllers;

use App\Models\Room;
use App\Models\TimeSlot;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ClassroomController extends Controller
{
    public function index(Request $request)
    {
        $validated = $request->validate([
            'date' => ['nullable', 'date_format:Y-m-d'],
            'time_slot_id' => ['nullable', 'integer', 'exists:time_slots,id'],
            'building' => ['nullable', 'string'],
            'floor' => ['nullable', 'string'],
            'room_type' => ['nullable', 'in:classroom,lab,lecture_theatre'],
        ]);

        $selectedDate = $validated['date'] ?? now()->format('Y-m-d');
        $date = Carbon::createFromFormat('Y-m-d', $selectedDate);
        $dayName = $date->format('l');
        $shortDayName = $date->format('D');

        $timeSlots = TimeSlot::orderBy('start_time')->get();

        $selectedTimeSlot = null;

        if (!empty($validated['time_slot_id'])) {
            $selectedTimeSlot = $timeSlots->firstWhere(
                'id',
                (int) $validated['time_slot_id']
            );
        }

        if (!$selectedTimeSlot && $timeSlots->isNotEmpty()) {
            if ($date->isToday()) {
                $currentTime = now()->format('H:i:s');

                $selectedTimeSlot = $timeSlots->first(function ($slot) use ($currentTime) {
                    return $slot->start_time <= $currentTime
                        && $slot->end_time > $currentTime;
                });

                if (!$selectedTimeSlot) {
                    $selectedTimeSlot = $timeSlots->first(function ($slot) use ($currentTime) {
                        return $slot->start_time > $currentTime;
                    });
                }
            }

            if (!$selectedTimeSlot) {
                $selectedTimeSlot = $timeSlots->first();
            }
        }

        $allRooms = Room::orderBy('building')
            ->orderBy('floor')
            ->orderBy('block')
            ->orderBy('room_number')
            ->get();

        $filterOptions = [
            'buildings' => $allRooms->pluck('building')->filter()->unique()->values(),
            'floors' => $allRooms->pluck('floor')->filter()->unique()->values(),
            'roomTypes' => $allRooms->pluck('room_type')->filter()->unique()->values(),
        ];

        $roomsQuery = Room::query();

        if (!empty($validated['building'])) {
            $roomsQuery->where('building', $validated['building']);
        }

        if (!empty($validated['floor'])) {
            $roomsQuery->where('floor', $validated['floor']);
        }

        if (!empty($validated['room_type'])) {
            $roomsQuery->where('room_type', $validated['room_type']);
        }

        $rooms = $roomsQuery
            ->with([
                'classSchedules.course',
                'classSchedules.section',
                'classSchedules.timeSlot',
                'specialReservations' => function ($query) use ($selectedDate) {
                    $query->whereDate('reservation_date', $selectedDate)
                        ->with('timeSlot');
                },
            ])
            ->orderBy('building')
            ->orderBy('floor')
            ->orderBy('block')
            ->orderBy('room_number')
            ->get();

        $selectedStart = $selectedTimeSlot
            ? Carbon::parse($selectedTimeSlot->start_time)
            : null;

        $selectedEnd = $selectedTimeSlot
            ? Carbon::parse($selectedTimeSlot->end_time)
            : null;

        // Safely get a readable value from related models.
        $getValue = function ($model, array $fields) {
            if (!$model) {
                return null;
            }

            foreach ($fields as $field) {
                $value = $model->getAttribute($field);

                if (is_scalar($value) && trim((string) $value) !== '') {
                    return (string) $value;
                }
            }

            return null;
        };

        $rooms = $rooms->map(function ($room) use (
            $dayName,
            $shortDayName,
            $selectedStart,
            $selectedEnd,
            $getValue
        ) {
            $dailySchedules = $room->classSchedules
                ->filter(function ($schedule) use ($dayName, $shortDayName) {
                    $scheduleDay = strtolower(trim($schedule->day_of_week));

                    return $scheduleDay === strtolower($dayName)
                        || $scheduleDay === strtolower($shortDayName);
                })
                ->sortBy(function ($schedule) {
                    return $schedule->timeSlot->start_time ?? '';
                })
                ->values();

            $dailyReservations = $room->specialReservations
                ->sortBy(function ($reservation) {
                    return $reservation->timeSlot->start_time ?? '';
                })
                ->values();

            $hasClassConflict = false;
            $hasReservationConflict = false;
            $nextClassStart = null;

            if ($selectedStart && $selectedEnd) {
                foreach ($dailySchedules as $schedule) {
                    if (!$schedule->timeSlot) {
                        continue;
                    }

                    $classStart = Carbon::parse($schedule->timeSlot->start_time);
                    $classEnd = Carbon::parse($schedule->timeSlot->end_time);

                    if (
                        $classStart->lt($selectedEnd)
                        && $classEnd->gt($selectedStart)
                    ) {
                        $hasClassConflict = true;
                    }

                    if (
                        $classStart->gte($selectedEnd)
                        && (
                            !$nextClassStart
                            || $classStart->lt($nextClassStart)
                        )
                    ) {
                        $nextClassStart = $classStart;
                    }
                }

                foreach ($dailyReservations as $reservation) {
                    if (!$reservation->timeSlot) {
                        continue;
                    }

                    $reservationStart = Carbon::parse(
                        $reservation->timeSlot->start_time
                    );

                    $reservationEnd = Carbon::parse(
                        $reservation->timeSlot->end_time
                    );

                    if (
                        $reservationStart->lt($selectedEnd)
                        && $reservationEnd->gt($selectedStart)
                    ) {
                        $hasReservationConflict = true;
                    }
                }
            }

            // Send plain schedule data instead of Eloquent relationship objects.
            $formattedSchedules = $dailySchedules->map(function ($schedule) use ($getValue) {
                return [
                    'course_code' => $getValue(
                        $schedule->course,
                        ['course_code', 'code']
                    ),
                    'course_title' => $getValue(
                        $schedule->course,
                        ['course_title', 'title', 'name']
                    ),
                    'section' => $getValue(
                        $schedule->section,
                        ['section_number', 'section_code', 'section', 'name', 'code']
                    ),
                    'start_time' => $schedule->timeSlot
                        ? Carbon::parse($schedule->timeSlot->start_time)->format('H:i')
                        : null,
                    'end_time' => $schedule->timeSlot
                        ? Carbon::parse($schedule->timeSlot->end_time)->format('H:i')
                        : null,
                ];
            })->values();

            $formattedReservations = $dailyReservations->map(function ($reservation) {
                return [
                    'title' => $reservation->title,
                    'reservation_type' => $reservation->reservation_type,
                    'start_time' => $reservation->timeSlot
                        ? Carbon::parse($reservation->timeSlot->start_time)->format('H:i')
                        : null,
                    'end_time' => $reservation->timeSlot
                        ? Carbon::parse($reservation->timeSlot->end_time)->format('H:i')
                        : null,
                ];
            })->values();

            $room->is_available = !$hasClassConflict
                && !$hasReservationConflict;

            $room->daily_schedule = $formattedSchedules;
            $room->daily_reservations = $formattedReservations;

            $room->next_class_start = $nextClassStart
                ? $nextClassStart->format('H:i')
                : null;

            return $room;
        });

        return Inertia::render('Classrooms/Index', [
            'rooms' => $rooms,
            'timeSlots' => $timeSlots,
            'selectedDate' => $selectedDate,
            'selectedTimeSlotId' => $selectedTimeSlot?->id,
            'filters' => [
                'building' => $validated['building'] ?? '',
                'floor' => $validated['floor'] ?? '',
                'room_type' => $validated['room_type'] ?? '',
            ],
            'filterOptions' => $filterOptions,
        ]);
    }
}
