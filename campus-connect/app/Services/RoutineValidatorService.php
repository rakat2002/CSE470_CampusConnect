<?php

namespace App\Services;

use App\Models\Course;
use App\Models\DegreePlanItem;
use App\Models\DummyRoutine;
use App\Models\RegistrationRule;
use App\Models\Section;
use Illuminate\Support\Collection;

class RoutineValidatorService
{
    /**
     * Check whether two schedule time intervals overlap on the same day.
     */
    public function schedulesOverlap(array $a, array $b): bool
    {
        if (strtolower((string) ($a['day_of_week'] ?? '')) !== strtolower((string) ($b['day_of_week'] ?? ''))) {
            return false;
        }

        $aStart = substr((string) ($a['start_time'] ?? ''), 0, 5);
        $aEnd = substr((string) ($a['end_time'] ?? ''), 0, 5);
        $bStart = substr((string) ($b['start_time'] ?? ''), 0, 5);
        $bEnd = substr((string) ($b['end_time'] ?? ''), 0, 5);

        return $aStart < $bEnd && $bStart < $aEnd;
    }

    /**
     * Format a Section model's schedules into plain arrays.
     *
     * @return array<int, array{day_of_week: string, start_time: string, end_time: string, room: string}>
     */
    public function sectionSchedules(Section $section): array
    {
        $section->loadMissing(['classSchedules.timeSlot', 'classSchedules.room']);

        return $section->classSchedules->map(function ($sched) {
            return [
                'day_of_week' => $sched->day_of_week,
                'start_time' => substr((string) $sched->timeSlot?->start_time, 0, 5),
                'end_time' => substr((string) $sched->timeSlot?->end_time, 0, 5),
                'room' => trim(($sched->room?->building ? $sched->room->building.'-' : '').($sched->room?->room_number ?? 'TBA')),
            ];
        })->values()->all();
    }

    /**
     * Validate a DummyRoutine against all SRS rules.
     *
     * @param  array<int, int>  $completedCourseIds
     * @return array{
     *   valid: bool,
     *   total_credits: float,
     *   course_count: int,
     *   min_credits: float,
     *   max_credits: float,
     *   conflicts: array<int, array<string, mixed>>,
     *   warnings: array<int, array<string, mixed>>,
     *   days: array<int, string>,
     *   all_prereqs_met: bool,
     *   all_seats_available: bool
     * }
     */
    public function validate(DummyRoutine $routine, array $completedCourseIds, string $department): array
    {
        $routine->loadMissing([
            'items.course.metadata',
            'items.course.prerequisites',
            'items.section.metadata',
            'items.section.classSchedules.timeSlot',
            'items.section.classSchedules.room',
        ]);

        $rule = RegistrationRule::forDepartment($department);
        $minCredits = (float) $rule->min_credits;
        $maxCredits = (float) $rule->max_credits;

        $conflicts = [];
        $warnings = [];
        $totalCredits = 0.0;
        $daysUsed = [];
        $allPrereqsMet = true;
        $allSeatsAvailable = true;

        $prepared = [];
        foreach ($routine->items as $item) {
            $course = $item->course;
            $section = $item->section;
            $credits = (float) ($course->metadata?->credits ?? 3.0);
            $isLab = (bool) ($course->metadata?->is_lab ?? false);
            $isOfferedCourse = $course->metadata ? (bool) $course->metadata->is_offered : true;
            $isOfferedSection = $section->metadata ? (bool) $section->metadata->is_offered : true;
            $seatsLeft = $section->metadata ? $section->metadata->seatsAvailable() : 20;
            $schedules = $this->sectionSchedules($section);

            $totalCredits += $credits;
            foreach ($schedules as $s) {
                $daysUsed[] = $s['day_of_week'];
            }

            if (! $isOfferedCourse || ! $isOfferedSection) {
                $conflicts[] = [
                    'type' => 'not_offered',
                    'message' => "{$course->course_code} (Section {$section->section_code}) is not offered this semester.",
                    'course_id' => $course->id,
                    'suggestion' => $this->suggestAlternativeSection($course, $section->id, $prepared, $routine->items->pluck('section_id')->all()),
                ];
            }

            if ($seatsLeft <= 0) {
                $allSeatsAvailable = false;
                $alt = $this->suggestAlternativeSection($course, $section->id, $prepared, $routine->items->pluck('section_id')->all());
                $warnings[] = [
                    'type' => 'seat_full',
                    'message' => "Section {$section->section_code} of {$course->course_code} is currently full (0 seats left).",
                    'course_id' => $course->id,
                    'suggestion' => $alt,
                ];
            }

            $missingPrereqs = $course->prerequisites
                ->filter(fn ($p) => ! in_array($p->id, $completedCourseIds, true))
                ->pluck('course_code')
                ->values()
                ->all();

            if (! empty($missingPrereqs)) {
                $allPrereqsMet = false;
                $conflicts[] = [
                    'type' => 'prerequisite',
                    'message' => "{$course->course_code} requires prerequisite(s): ".implode(', ', $missingPrereqs).'.',
                    'course_id' => $course->id,
                    'suggestion' => null,
                ];
            }

            $prepared[] = [
                'course' => $course,
                'section' => $section,
                'is_lab' => $isLab,
                'schedules' => $schedules,
            ];
        }

        // Pairwise overlap / lecture-lab conflict checks
        for ($i = 0; $i < count($prepared); $i++) {
            for ($j = $i + 1; $j < count($prepared); $j++) {
                $a = $prepared[$i];
                $b = $prepared[$j];

                foreach ($a['schedules'] as $sa) {
                    foreach ($b['schedules'] as $sb) {
                        if ($this->schedulesOverlap($sa, $sb)) {
                            $isLabConflict = $a['is_lab'] || $b['is_lab'];
                            $alt = $this->suggestAlternativeSection(
                                $b['course'],
                                $b['section']->id,
                                array_values(array_filter($prepared, fn ($p) => $p['course']->id !== $b['course']->id)),
                                $routine->items->pluck('section_id')->all()
                            );

                            $conflicts[] = [
                                'type' => $isLabConflict ? 'lab_conflict' : 'time_overlap',
                                'message' => sprintf(
                                    '%s: %s (%s) clashes with %s (%s) on %s (%s-%s).',
                                    $isLabConflict ? 'Lecture/Lab Conflict' : 'Time Overlap',
                                    $a['course']->course_code,
                                    $a['section']->section_code,
                                    $b['course']->course_code,
                                    $b['section']->section_code,
                                    $sa['day_of_week'],
                                    $sa['start_time'],
                                    $sa['end_time']
                                ),
                                'course_id' => $b['course']->id,
                                'suggestion' => $alt,
                            ];
                            break 2;
                        }
                    }
                }
            }
        }

        if ($routine->items->count() > 0 && $totalCredits < $minCredits) {
            $warnings[] = [
                'type' => 'low_credits',
                'message' => sprintf('Credit load (%.1f) is below the recommended minimum of %.1f credits.', $totalCredits, $minCredits),
                'course_id' => null,
                'suggestion' => null,
            ];
        }

        if ($totalCredits > $maxCredits) {
            $conflicts[] = [
                'type' => 'credit_limit',
                'message' => sprintf('Credit load (%.1f) exceeds the maximum allowed limit of %.1f credits.', $totalCredits, $maxCredits),
                'course_id' => null,
                'suggestion' => null,
            ];
        }

        return [
            'valid' => empty($conflicts),
            'total_credits' => round($totalCredits, 1),
            'course_count' => $routine->items->count(),
            'min_credits' => $minCredits,
            'max_credits' => $maxCredits,
            'conflicts' => $conflicts,
            'warnings' => $warnings,
            'days' => array_values(array_unique($daysUsed)),
            'all_prereqs_met' => $allPrereqsMet,
            'all_seats_available' => $allSeatsAvailable,
        ];
    }

    /**
     * Find an open, non-clashing alternative section for a course.
     *
     * @param  array<int, array<string, mixed>>  $otherPrepared
     * @param  array<int, int>  $excludeSectionIds
     * @return array{section_id: int, section_code: string, seats_left: int, label: string}|null
     */
    public function suggestAlternativeSection(Course $course, int $currentSectionId, array $otherPrepared, array $excludeSectionIds = []): ?array
    {
        $candidates = Section::with(['metadata', 'classSchedules.timeSlot', 'classSchedules.room'])
            ->where('course_id', $course->id)
            ->where('id', '!=', $currentSectionId)
            ->get();

        foreach ($candidates as $cand) {
            if ($cand->metadata && ! $cand->metadata->is_offered) {
                continue;
            }
            $seatsLeft = $cand->metadata ? $cand->metadata->seatsAvailable() : 20;
            if ($seatsLeft <= 0) {
                continue;
            }

            $candSchedules = $this->sectionSchedules($cand);
            $hasClash = false;
            foreach ($otherPrepared as $other) {
                foreach ($other['schedules'] as $os) {
                    foreach ($candSchedules as $cs) {
                        if ($this->schedulesOverlap($os, $cs)) {
                            $hasClash = true;
                            break 3;
                        }
                    }
                }
            }

            if (! $hasClash) {
                $slotSummary = implode(', ', array_map(fn ($s) => "{$s['day_of_week']} {$s['start_time']}", $candSchedules));

                return [
                    'section_id' => $cand->id,
                    'section_code' => $cand->section_code,
                    'seats_left' => $seatsLeft,
                    'label' => "Switch to Section {$cand->section_code} ({$seatsLeft} seats, {$slotSummary})",
                ];
            }
        }

        return null;
    }

    /**
     * Check whether adding a candidate section would overlap with any existing item in a routine.
     *
     * @return array{conflict: bool, message: ?string, suggestion: ?array}
     */
    public function checkAdditionConflict(DummyRoutine $routine, Section $candidateSection): array
    {
        $routine->loadMissing(['items.course.metadata', 'items.section.classSchedules.timeSlot', 'items.section.classSchedules.room']);
        $candSchedules = $this->sectionSchedules($candidateSection);
        $candCourse = $candidateSection->course()->with('metadata')->first();

        $otherPrepared = [];
        foreach ($routine->items as $item) {
            if ($item->course_id === $candidateSection->course_id) {
                continue;
            }
            $otherPrepared[] = [
                'course' => $item->course,
                'section' => $item->section,
                'schedules' => $this->sectionSchedules($item->section),
            ];
        }

        foreach ($otherPrepared as $existing) {
            foreach ($existing['schedules'] as $es) {
                foreach ($candSchedules as $cs) {
                    if ($this->schedulesOverlap($es, $cs)) {
                        $alt = $candCourse
                            ? $this->suggestAlternativeSection($candCourse, $candidateSection->id, $otherPrepared)
                            : null;

                        return [
                            'conflict' => true,
                            'message' => sprintf(
                                'Cannot select overlapping section: %s (%s) clashes with %s (%s) on %s (%s-%s).',
                                $candCourse?->course_code ?? 'Course',
                                $candidateSection->section_code,
                                $existing['course']->course_code,
                                $existing['section']->section_code,
                                $es['day_of_week'],
                                $es['start_time'],
                                $es['end_time']
                            ),
                            'suggestion' => $alt,
                        ];
                    }
                }
            }
        }

        return ['conflict' => false, 'message' => null, 'suggestion' => null];
    }

    /**
     * Rule-based course recommendations and academic progress overview.
     *
     * @param  array<int, int>  $completedCourseIds
     * @return array{
     *   recommended: array<int, array<string, mixed>>,
     *   later_semester: array<int, array<string, mixed>>,
     *   missing_required: array<int, array<string, mixed>>,
     *   completed_credits: float,
     *   remaining_credits: float,
     *   total_plan_credits: float,
     *   completion_percent: float
     * }
     */
    public function advise(string $department, array $completedCourseIds, ?DummyRoutine $activeRoutine = null): array
    {
        /** @var Collection<int, DegreePlanItem> $planItems */
        $planItems = DegreePlanItem::with([
            'course.metadata',
            'course.prerequisites',
            'course.sections.metadata',
            'course.sections.classSchedules.timeSlot',
            'course.sections.classSchedules.room',
        ])
            ->where('department', $department)
            ->orderBy('semester_number')
            ->get();

        if ($planItems->isEmpty()) {
            // Fallback to all courses if department plan is not yet populated
            $planItems = Course::with([
                'metadata',
                'prerequisites',
                'sections.metadata',
                'sections.classSchedules.timeSlot',
                'sections.classSchedules.room',
            ])->get()->map(function ($course) use ($department) {
                $item = new DegreePlanItem([
                    'department' => $department,
                    'semester_number' => $course->metadata?->semester_level ?? 1,
                    'course_id' => $course->id,
                    'is_required' => true,
                ]);
                $item->setRelation('course', $course);

                return $item;
            });
        }

        $selectedCourseIds = $activeRoutine
            ? $activeRoutine->items->pluck('course_id')->all()
            : [];

        $existingSchedules = [];
        if ($activeRoutine) {
            $activeRoutine->loadMissing(['items.section.classSchedules.timeSlot', 'items.section.classSchedules.room']);
            foreach ($activeRoutine->items as $it) {
                foreach ($this->sectionSchedules($it->section) as $sc) {
                    $existingSchedules[] = $sc;
                }
            }
        }

        $completedCredits = 0.0;
        $remainingCredits = 0.0;
        $recommended = [];
        $laterSemester = [];
        $missingRequired = [];

        foreach ($planItems as $planItem) {
            $course = $planItem->course;
            if (! $course) {
                continue;
            }
            $credits = (float) ($course->metadata?->credits ?? 3.0);
            $isCompleted = in_array($course->id, $completedCourseIds, true);

            if ($isCompleted) {
                $completedCredits += $credits;

                continue;
            }

            $remainingCredits += $credits;
            if ($planItem->is_required) {
                $missingRequired[] = [
                    'course_id' => $course->id,
                    'course_code' => $course->course_code,
                    'course_title' => $course->course_title ?? $course->course_code,
                    'semester_number' => $planItem->semester_number,
                    'credits' => $credits,
                ];
            }

            if (in_array($course->id, $selectedCourseIds, true)) {
                continue;
            }

            $missingPrereqs = $course->prerequisites
                ->filter(fn ($p) => ! in_array($p->id, $completedCourseIds, true))
                ->pluck('course_code')
                ->values()
                ->all();

            $isOffered = $course->metadata ? (bool) $course->metadata->is_offered : true;

            $openNonClashingSection = null;
            foreach ($course->sections as $section) {
                if ($section->metadata && ! $section->metadata->is_offered) {
                    continue;
                }
                $seatsLeft = $section->metadata ? $section->metadata->seatsAvailable() : 20;
                if ($seatsLeft <= 0) {
                    continue;
                }
                $secSchedules = $this->sectionSchedules($section);
                $clashes = false;
                foreach ($secSchedules as $sc) {
                    foreach ($existingSchedules as $es) {
                        if ($this->schedulesOverlap($sc, $es)) {
                            $clashes = true;
                            break 2;
                        }
                    }
                }
                if (! $clashes) {
                    $openNonClashingSection = [
                        'section_id' => $section->id,
                        'section_code' => $section->section_code,
                        'seats_left' => $seatsLeft,
                    ];
                    break;
                }
            }

            if ($planItem->is_required && empty($missingPrereqs) && $isOffered && $openNonClashingSection !== null) {
                $recommended[] = [
                    'course_id' => $course->id,
                    'course_code' => $course->course_code,
                    'course_title' => $course->course_title ?? $course->course_code,
                    'credits' => $credits,
                    'semester_number' => $planItem->semester_number,
                    'suggested_section' => $openNonClashingSection,
                    'reason' => 'Required, prerequisites met, offered, open seat, no time clash.',
                ];
            } else {
                $reasons = [];
                if (! empty($missingPrereqs)) {
                    $reasons[] = 'Missing prereq: '.implode(', ', $missingPrereqs);
                }
                if (! $isOffered) {
                    $reasons[] = 'Not offered this semester';
                }
                if ($openNonClashingSection === null && $isOffered) {
                    $reasons[] = 'No open non-clashing section';
                }
                if (! $planItem->is_required) {
                    $reasons[] = 'Elective / later term';
                }
                $laterSemester[] = [
                    'course_id' => $course->id,
                    'course_code' => $course->course_code,
                    'course_title' => $course->course_title ?? $course->course_code,
                    'credits' => $credits,
                    'semester_number' => $planItem->semester_number,
                    'reason' => implode(' • ', $reasons) ?: 'Consider taking in a later semester',
                ];
            }
        }

        $totalPlanCredits = $completedCredits + $remainingCredits;

        return [
            'recommended' => $recommended,
            'later_semester' => $laterSemester,
            'missing_required' => $missingRequired,
            'completed_credits' => round($completedCredits, 1),
            'remaining_credits' => round($remainingCredits, 1),
            'total_plan_credits' => round($totalPlanCredits, 1),
            'completion_percent' => $totalPlanCredits > 0 ? round(($completedCredits / $totalPlanCredits) * 100, 1) : 0,
        ];
    }
}
