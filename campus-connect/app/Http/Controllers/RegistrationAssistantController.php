<?php

namespace App\Http\Controllers;

use App\Models\Course;
use App\Models\CourseMetadata;
use App\Models\DegreePlanItem;
use App\Models\DummyRoutine;
use App\Models\DummyRoutineItem;
use App\Models\RegistrationRule;
use App\Models\Section;
use App\Models\SectionMetadata;
use App\Models\StudentCompletedCourse;
use App\Services\RoutineValidatorService;
use App\Services\SimplePdfService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class RegistrationAssistantController extends Controller
{
    public function __construct(private readonly RoutineValidatorService $validator) {}

    public function index(Request $request)
    {
        $user = $request->user();
        $department = $user->department ?: 'CSE';
        $rule = RegistrationRule::forDepartment($department);

        $completedCourseIds = StudentCompletedCourse::where('user_id', $user->id)
            ->pluck('course_id')
            ->map(fn ($id) => (int) $id)
            ->all();

        $routines = DummyRoutine::with([
            'items.course.metadata',
            'items.course.prerequisites',
            'items.section.metadata',
            'items.section.classSchedules.timeSlot',
            'items.section.classSchedules.room',
        ])
            ->where('user_id', $user->id)
            ->orderByDesc('is_preferred')
            ->latest()
            ->get();

        $activeRoutineId = $request->query('routine');
        $activeRoutine = $activeRoutineId
            ? $routines->firstWhere('id', (int) $activeRoutineId)
            : $routines->first();

        $formattedRoutines = $routines->map(function (DummyRoutine $r) use ($completedCourseIds, $department) {
            $validation = $this->validator->validate($r, $completedCourseIds, $department);

            return [
                'id' => $r->id,
                'name' => $r->name,
                'semester' => $r->semester,
                'notes' => $r->notes,
                'preferred_days' => $r->preferred_days ?? [],
                'preferred_slots' => $r->preferred_slots ?? [],
                'is_preferred' => $r->is_preferred,
                'items' => $this->formatRoutineItems($r),
                'validation' => $validation,
            ];
        })->values();

        // Course catalog (read-only over courses/sections/class_schedules + metadata)
        $courses = Course::with([
            'metadata',
            'prerequisites:id,course_code,course_title',
            'sections.metadata',
            'sections.classSchedules.timeSlot',
            'sections.classSchedules.room',
        ])
            ->orderBy('course_code')
            ->get()
            ->map(function (Course $c) use ($completedCourseIds) {
                $missingPrereqs = $c->prerequisites
                    ->filter(fn ($p) => ! in_array($p->id, $completedCourseIds, true))
                    ->pluck('course_code')
                    ->values()
                    ->all();

                return [
                    'id' => $c->id,
                    'course_code' => $c->course_code,
                    'course_title' => $c->course_title ?? $c->course_code,
                    'department' => $c->metadata?->department ?? 'CSE',
                    'credits' => (float) ($c->metadata?->credits ?? 3.0),
                    'is_lab' => (bool) ($c->metadata?->is_lab ?? false),
                    'semester_level' => (int) ($c->metadata?->semester_level ?? 1),
                    'is_offered' => $c->metadata ? (bool) $c->metadata->is_offered : true,
                    'description' => $c->metadata?->description,
                    'is_completed' => in_array($c->id, $completedCourseIds, true),
                    'prerequisites' => $c->prerequisites->pluck('course_code')->values()->all(),
                    'missing_prerequisites' => $missingPrereqs,
                    'sections' => $c->sections->map(function (Section $s) {
                        $cap = $s->metadata?->seat_capacity ?? 35;
                        $taken = $s->metadata?->seats_taken ?? 0;

                        return [
                            'id' => $s->id,
                            'section_code' => $s->section_code,
                            'faculty_name' => $s->metadata?->faculty_name ?? 'TBA',
                            'seat_capacity' => $cap,
                            'seats_taken' => $taken,
                            'seats_left' => max(0, $cap - $taken),
                            'is_offered' => $s->metadata ? (bool) $s->metadata->is_offered : true,
                            'schedules' => $this->validator->sectionSchedules($s),
                        ];
                    })->values(),
                ];
            })->values();

        $advice = $this->validator->advise($department, $completedCourseIds, $activeRoutine);

        return Inertia::render('Registration/Index', [
            'routines' => $formattedRoutines,
            'activeRoutineId' => $activeRoutine?->id,
            'courses' => $courses,
            'completedCourseIds' => $completedCourseIds,
            'advice' => $advice,
            'rule' => [
                'department' => $department,
                'min_credits' => (float) $rule->min_credits,
                'max_credits' => (float) $rule->max_credits,
                'active_semester' => $rule->active_semester,
            ],
            'isAdmin' => $user->role === 'admin',
        ]);
    }

    public function storeRoutine(Request $request)
    {
        $user = $request->user();
        $rule = RegistrationRule::forDepartment($user->department ?: 'CSE');

        $validated = $request->validate([
            'name' => 'required|string|max:120',
            'semester' => 'nullable|string|max:50',
            'notes' => 'nullable|string|max:500',
            'preferred_days' => 'nullable|array',
            'preferred_slots' => 'nullable|array',
        ]);

        $routine = DummyRoutine::create([
            'user_id' => $user->id,
            'name' => $validated['name'],
            'semester' => ! empty($validated['semester']) ? $validated['semester'] : $rule->active_semester,
            'notes' => $validated['notes'] ?? null,
            'preferred_days' => $validated['preferred_days'] ?? [],
            'preferred_slots' => $validated['preferred_slots'] ?? [],
            'is_preferred' => ! DummyRoutine::where('user_id', $user->id)->exists(),
        ]);

        return redirect()->route('registration.index', ['routine' => $routine->id])
            ->with('success', "Routine \"{$routine->name}\" created.");
    }

    public function updateRoutine(Request $request, DummyRoutine $routine)
    {
        abort_if((int) $routine->user_id !== (int) $request->user()->id, 403);

        $validated = $request->validate([
            'name' => 'required|string|max:120',
            'notes' => 'nullable|string|max:500',
            'preferred_days' => 'nullable|array',
            'preferred_slots' => 'nullable|array',
        ]);

        $routine->update($validated);

        return back()->with('success', 'Routine updated.');
    }

    public function duplicateRoutine(Request $request, DummyRoutine $routine)
    {
        abort_if((int) $routine->user_id !== (int) $request->user()->id, 403);
        $routine->load('items');

        $copy = DummyRoutine::create([
            'user_id' => $request->user()->id,
            'name' => $routine->name.' (Copy)',
            'semester' => $routine->semester,
            'notes' => $routine->notes,
            'preferred_days' => $routine->preferred_days,
            'preferred_slots' => $routine->preferred_slots,
            'is_preferred' => false,
        ]);

        foreach ($routine->items as $item) {
            DummyRoutineItem::create([
                'dummy_routine_id' => $copy->id,
                'course_id' => $item->course_id,
                'section_id' => $item->section_id,
            ]);
        }

        return redirect()->route('registration.index', ['routine' => $copy->id])
            ->with('success', "Duplicated as \"{$copy->name}\".");
    }

    public function destroyRoutine(Request $request, DummyRoutine $routine)
    {
        abort_if((int) $routine->user_id !== (int) $request->user()->id, 403);
        $routine->delete();

        return redirect()->route('registration.index')->with('success', 'Routine deleted.');
    }

    public function setPreferred(Request $request, DummyRoutine $routine)
    {
        abort_if((int) $routine->user_id !== (int) $request->user()->id, 403);

        DB::transaction(function () use ($request, $routine) {
            DummyRoutine::where('user_id', $request->user()->id)->update(['is_preferred' => false]);
            $routine->update(['is_preferred' => true]);
        });

        return back()->with('success', "\"{$routine->name}\" is now your preferred routine.");
    }

    public function addCourse(Request $request, DummyRoutine $routine)
    {
        abort_if((int) $routine->user_id !== (int) $request->user()->id, 403);

        $validated = $request->validate([
            'course_id' => 'required|integer|exists:courses,id',
            'section_id' => 'required|integer|exists:sections,id',
        ]);

        $section = Section::with('course')->findOrFail($validated['section_id']);
        abort_if((int) $section->course_id !== (int) $validated['course_id'], 422, 'Section does not belong to the selected course.');

        // SRS Special Rule: Two overlapping sections cannot be selected in the same routine
        $check = $this->validator->checkAdditionConflict($routine, $section);
        if ($check['conflict']) {
            $message = $check['message'];
            if (! empty($check['suggestion']['label'])) {
                $message .= ' Suggestion: '.$check['suggestion']['label'].'.';
            }

            return back()->withErrors(['section' => $message]);
        }

        DummyRoutineItem::updateOrCreate(
            [
                'dummy_routine_id' => $routine->id,
                'course_id' => $validated['course_id'],
            ],
            [
                'section_id' => $validated['section_id'],
            ]
        );

        return back()->with('success', "Added {$section->course->course_code} (Section {$section->section_code}) to {$routine->name}.");
    }

    public function removeCourse(Request $request, DummyRoutine $routine, Course $course)
    {
        abort_if((int) $routine->user_id !== (int) $request->user()->id, 403);

        DummyRoutineItem::where('dummy_routine_id', $routine->id)
            ->where('course_id', $course->id)
            ->delete();

        return back()->with('success', "Removed {$course->course_code} from {$routine->name}.");
    }

    public function toggleCompletedCourse(Request $request)
    {
        $validated = $request->validate([
            'course_id' => 'required|integer|exists:courses,id',
        ]);

        $existing = StudentCompletedCourse::where('user_id', $request->user()->id)
            ->where('course_id', $validated['course_id'])
            ->first();

        if ($existing) {
            $existing->delete();
        } else {
            StudentCompletedCourse::create([
                'user_id' => $request->user()->id,
                'course_id' => $validated['course_id'],
            ]);
        }

        return back();
    }

    public function exportPreferredPdf(Request $request, DummyRoutine $routine)
    {
        abort_if((int) $routine->user_id !== (int) $request->user()->id && $request->user()->role !== 'admin', 403);

        $routine->load([
            'items.course.metadata',
            'items.section.classSchedules.timeSlot',
            'items.section.classSchedules.room',
        ]);

        $items = $this->formatRoutineItems($routine);
        $totalCredits = array_sum(array_column($items, 'credits'));

        $pdf = SimplePdfService::routineTimetable(
            $request->user()->name,
            $request->user()->student_id,
            $routine->name,
            $routine->semester,
            $items,
            (float) $totalCredits
        );

        $safeName = preg_replace('/[^A-Za-z0-9_-]+/', '-', $routine->name);

        return response($pdf, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="routine-'.$safeName.'.pdf"',
        ]);
    }

    // --- Admin Metadata, Prerequisites, Degree Plans & Credit Rules ---

    public function adminIndex()
    {
        $courses = Course::with(['metadata', 'prerequisites:id,course_code', 'sections.metadata'])
            ->orderBy('course_code')
            ->get()
            ->map(fn (Course $c) => [
                'id' => $c->id,
                'course_code' => $c->course_code,
                'course_title' => $c->course_title ?? $c->course_code,
                'department' => $c->metadata?->department ?? 'CSE',
                'credits' => (float) ($c->metadata?->credits ?? 3.0),
                'is_lab' => (bool) ($c->metadata?->is_lab ?? false),
                'semester_level' => (int) ($c->metadata?->semester_level ?? 1),
                'is_offered' => $c->metadata ? (bool) $c->metadata->is_offered : true,
                'prerequisite_ids' => $c->prerequisites->pluck('id')->all(),
                'prerequisite_codes' => $c->prerequisites->pluck('course_code')->all(),
                'sections' => $c->sections->map(fn (Section $s) => [
                    'id' => $s->id,
                    'section_code' => $s->section_code,
                    'faculty_name' => $s->metadata?->faculty_name ?? 'TBA',
                    'seat_capacity' => $s->metadata?->seat_capacity ?? 35,
                    'seats_taken' => $s->metadata?->seats_taken ?? 0,
                    'is_offered' => $s->metadata ? (bool) $s->metadata->is_offered : true,
                ]),
            ]);

        $degreePlans = DegreePlanItem::with('course:id,course_code,course_title')
            ->orderBy('department')
            ->orderBy('semester_number')
            ->get();

        $rules = RegistrationRule::orderBy('department')->get();

        return Inertia::render('Registration/Admin', [
            'courses' => $courses,
            'degreePlans' => $degreePlans,
            'rules' => $rules,
        ]);
    }

    public function updateCourseMetadata(Request $request, Course $course)
    {
        $validated = $request->validate([
            'department' => 'required|string|max:30',
            'credits' => 'required|numeric|min:0.5|max:6',
            'is_lab' => 'required|boolean',
            'semester_level' => 'required|integer|min:1|max:12',
            'is_offered' => 'required|boolean',
            'prerequisite_ids' => 'nullable|array',
            'prerequisite_ids.*' => 'integer|exists:courses,id',
        ]);

        CourseMetadata::updateOrCreate(
            ['course_id' => $course->id],
            [
                'department' => $validated['department'],
                'credits' => $validated['credits'],
                'is_lab' => $validated['is_lab'],
                'semester_level' => $validated['semester_level'],
                'is_offered' => $validated['is_offered'],
            ]
        );

        $prereqIds = array_filter($validated['prerequisite_ids'] ?? [], fn ($id) => (int) $id !== (int) $course->id);
        $course->prerequisites()->sync($prereqIds);

        return back()->with('success', "Updated metadata & prerequisites for {$course->course_code}.");
    }

    public function updateSectionMetadata(Request $request, Section $section)
    {
        $validated = $request->validate([
            'faculty_name' => 'nullable|string|max:120',
            'seat_capacity' => 'required|integer|min:1|max:500',
            'seats_taken' => 'required|integer|min:0|max:500',
            'is_offered' => 'required|boolean',
        ]);

        SectionMetadata::updateOrCreate(
            ['section_id' => $section->id],
            [
                'faculty_name' => $validated['faculty_name'],
                'seat_capacity' => $validated['seat_capacity'],
                'seats_taken' => min($validated['seats_taken'], $validated['seat_capacity']),
                'is_offered' => $validated['is_offered'],
            ]
        );

        return back()->with('success', "Updated seat capacity & availability for Section {$section->section_code}.");
    }

    public function storeDegreePlanItem(Request $request)
    {
        $validated = $request->validate([
            'department' => 'required|string|max:30',
            'semester_number' => 'required|integer|min:1|max:12',
            'course_id' => 'required|integer|exists:courses,id',
            'is_required' => 'required|boolean',
        ]);

        DegreePlanItem::updateOrCreate(
            ['department' => $validated['department'], 'course_id' => $validated['course_id']],
            ['semester_number' => $validated['semester_number'], 'is_required' => $validated['is_required']]
        );

        return back()->with('success', 'Degree plan updated.');
    }

    public function destroyDegreePlanItem(DegreePlanItem $item)
    {
        $item->delete();

        return back()->with('success', 'Removed course from degree plan.');
    }

    public function updateRule(Request $request)
    {
        $validated = $request->validate([
            'department' => 'required|string|max:30',
            'min_credits' => 'required|numeric|min:0|max:30',
            'max_credits' => 'required|numeric|gte:min_credits|max:36',
            'active_semester' => 'required|string|max:50',
        ]);

        RegistrationRule::updateOrCreate(
            ['department' => strtoupper($validated['department'])],
            [
                'min_credits' => $validated['min_credits'],
                'max_credits' => $validated['max_credits'],
                'active_semester' => $validated['active_semester'],
            ]
        );

        return back()->with('success', 'Registration rule saved.');
    }

    private function formatRoutineItems(DummyRoutine $routine): array
    {
        return $routine->items->map(function (DummyRoutineItem $it) {
            $c = $it->course;
            $s = $it->section;
            $cap = $s->metadata?->seat_capacity ?? 35;
            $taken = $s->metadata?->seats_taken ?? 0;

            return [
                'id' => $it->id,
                'course_id' => $c->id,
                'section_id' => $s->id,
                'course_code' => $c->course_code,
                'course_title' => $c->course_title ?? $c->course_code,
                'section_code' => $s->section_code,
                'credits' => (float) ($c->metadata?->credits ?? 3.0),
                'is_lab' => (bool) ($c->metadata?->is_lab ?? false),
                'faculty_name' => $s->metadata?->faculty_name ?? 'TBA',
                'seats_left' => max(0, $cap - $taken),
                'schedules' => $this->validator->sectionSchedules($s),
            ];
        })->values()->all();
    }
}
