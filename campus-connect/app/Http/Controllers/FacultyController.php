<?php

namespace App\Http\Controllers;

use App\Models\ConsultationRequest;
use App\Models\ConsultationSlot;
use App\Models\FacultyProfile;
use App\Models\FacultyUnavailability;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;

class FacultyController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $search = $request->input('search');
        $department = $request->input('department');

        $faculty = FacultyProfile::withCount(['consultationSlots' => fn ($q) => $q->where('is_active', true)])
            ->where('is_verified', true)
            ->when($search, function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('department', 'like', "%{$search}%")
                        ->orWhere('designation', 'like', "%{$search}%")
                        ->orWhere('courses', 'like', "%{$search}%")
                        ->orWhere('research_interests', 'like', "%{$search}%");
                });
            })
            ->when($department, fn ($q) => $q->where('department', $department))
            ->orderBy('name')
            ->get()
            ->map(fn (FacultyProfile $f) => [
                'id' => $f->id,
                'name' => $f->name,
                'department' => $f->department,
                'designation' => $f->designation,
                'email' => $f->email,
                'office_location' => $f->office_location,
                'courses' => $f->courses,
                'research_interests' => $f->research_interests,
                'consultation_days' => $f->consultation_days,
                'consultation_hours' => $f->consultation_hours,
                'slots_count' => $f->consultation_slots_count,
            ]);

        $departments = FacultyProfile::where('is_verified', true)
            ->distinct()
            ->orderBy('department')
            ->pluck('department');

        $isFaculty = FacultyProfile::where('user_id', $user->id)->exists() || $user->role === 'faculty';

        return Inertia::render('faculty/index', [
            'faculty' => $faculty,
            'departments' => $departments,
            'filters' => ['search' => $search, 'department' => $department],
            'canManage' => $isFaculty || $user->isAdmin(),
        ]);
    }

    public function show(Request $request, FacultyProfile $facultyProfile)
    {
        $user = $request->user();
        $isOwner = $facultyProfile->user_id !== null && (int) $facultyProfile->user_id === (int) $user->id;
        $isAdmin = $user->isAdmin();

        abort_if(! $facultyProfile->is_verified && ! $isOwner && ! $isAdmin, 404);

        $slots = $facultyProfile->consultationSlots()
            ->where('is_active', true)
            ->get()
            ->map(fn (ConsultationSlot $s) => [
                'id' => $s->id,
                'day_of_week' => $s->day_of_week,
                'start_time' => substr((string) $s->start_time, 0, 5),
                'end_time' => substr((string) $s->end_time, 0, 5),
                'location' => $s->location ?? $facultyProfile->office_location,
            ]);

        $unavailabilities = $facultyProfile->unavailabilities()
            ->whereDate('unavailable_date', '>=', now()->toDateString())
            ->get()
            ->map(fn (FacultyUnavailability $u) => [
                'id' => $u->id,
                'unavailable_date' => $u->unavailable_date->format('Y-m-d'),
                'reason' => $u->reason,
            ]);

        $myRequests = ConsultationRequest::where('faculty_profile_id', $facultyProfile->id)
            ->where('student_id', $user->id)
            ->latest()
            ->get()
            ->map(fn (ConsultationRequest $r) => [
                'id' => $r->id,
                'requested_date' => $r->requested_date->format('Y-m-d'),
                'topic' => $r->topic,
                'status' => $r->status,
                'faculty_note' => $r->faculty_note,
                'rescheduled_date' => $r->rescheduled_date?->format('Y-m-d'),
                'rescheduled_time' => $r->rescheduled_time ? substr((string) $r->rescheduled_time, 0, 5) : null,
            ]);

        return Inertia::render('faculty/show', [
            'faculty' => [
                'id' => $facultyProfile->id,
                'name' => $facultyProfile->name,
                'department' => $facultyProfile->department,
                'designation' => $facultyProfile->designation,
                'email' => $facultyProfile->email,
                'office_location' => $facultyProfile->office_location,
                'courses' => $facultyProfile->courses,
                'research_interests' => $facultyProfile->research_interests,
                'consultation_days' => $facultyProfile->consultation_days,
                'consultation_hours' => $facultyProfile->consultation_hours,
                'is_verified' => $facultyProfile->is_verified,
            ],
            'slots' => $slots,
            'unavailabilities' => $unavailabilities,
            'myRequests' => $myRequests,
            'canManage' => $isOwner || $isAdmin,
        ]);
    }

    // Student requests + Faculty slot/request management + Admin faculty account management
    public function manage(Request $request)
    {
        $user = $request->user();
        $isAdmin = $user->isAdmin();

        $myProfile = FacultyProfile::with(['consultationSlots', 'unavailabilities'])
            ->where('user_id', $user->id)
            ->first();

        $sentRequests = ConsultationRequest::with(['facultyProfile:id,name,department,office_location', 'slot'])
            ->where('student_id', $user->id)
            ->latest()
            ->get()
            ->map(fn (ConsultationRequest $r) => [
                'id' => $r->id,
                'faculty_profile_id' => $r->faculty_profile_id,
                'faculty_name' => $r->facultyProfile?->name,
                'faculty_department' => $r->facultyProfile?->department,
                'requested_date' => $r->requested_date->format('Y-m-d'),
                'slot_label' => $r->slot ? $r->slot->day_of_week.' '.substr((string) $r->slot->start_time, 0, 5).'-'.substr((string) $r->slot->end_time, 0, 5) : 'Custom date',
                'topic' => $r->topic,
                'message' => $r->message,
                'status' => $r->status,
                'faculty_note' => $r->faculty_note,
                'rescheduled_date' => $r->rescheduled_date?->format('Y-m-d'),
                'rescheduled_time' => $r->rescheduled_time ? substr((string) $r->rescheduled_time, 0, 5) : null,
            ]);

        $managedFaculty = $isAdmin
            ? FacultyProfile::with(['consultationSlots', 'unavailabilities', 'user:id,name,email'])
                ->orderBy('name')
                ->get()
            : ($myProfile ? collect([$myProfile]) : collect());

        $incomingRequests = ConsultationRequest::with(['student:id,name,student_id,department', 'facultyProfile:id,name', 'slot'])
            ->whereIn('faculty_profile_id', $managedFaculty->pluck('id')->all() ?: [0])
            ->latest()
            ->get()
            ->map(fn (ConsultationRequest $r) => [
                'id' => $r->id,
                'faculty_name' => $r->facultyProfile?->name,
                'student_name' => $r->student?->name,
                'student_id' => $r->student?->student_id,
                'student_department' => $r->student?->department,
                'requested_date' => $r->requested_date->format('Y-m-d'),
                'slot_label' => $r->slot ? $r->slot->day_of_week.' '.substr((string) $r->slot->start_time, 0, 5).'-'.substr((string) $r->slot->end_time, 0, 5) : 'General',
                'topic' => $r->topic,
                'message' => $r->message,
                'status' => $r->status,
                'faculty_note' => $r->faculty_note,
                'rescheduled_date' => $r->rescheduled_date?->format('Y-m-d'),
                'rescheduled_time' => $r->rescheduled_time ? substr((string) $r->rescheduled_time, 0, 5) : null,
            ]);

        $users = $isAdmin
            ? User::select('id', 'name', 'email', 'role')->orderBy('name')->get()
            : collect();

        return Inertia::render('faculty/manage', [
            'isAdmin' => $isAdmin,
            'hasFacultyProfile' => $myProfile !== null || $isAdmin,
            'sentRequests' => $sentRequests,
            'incomingRequests' => $incomingRequests,
            'managedFaculty' => $managedFaculty->map(fn (FacultyProfile $f) => [
                'id' => $f->id,
                'user_id' => $f->user_id,
                'name' => $f->name,
                'department' => $f->department,
                'designation' => $f->designation,
                'email' => $f->email,
                'office_location' => $f->office_location,
                'courses' => $f->courses,
                'research_interests' => $f->research_interests,
                'is_verified' => $f->is_verified,
                'slots' => $f->consultationSlots->map(fn (ConsultationSlot $s) => [
                    'id' => $s->id,
                    'day_of_week' => $s->day_of_week,
                    'start_time' => substr((string) $s->start_time, 0, 5),
                    'end_time' => substr((string) $s->end_time, 0, 5),
                    'location' => $s->location,
                ]),
                'unavailabilities' => $f->unavailabilities->map(fn (FacultyUnavailability $u) => [
                    'id' => $u->id,
                    'unavailable_date' => $u->unavailable_date->format('Y-m-d'),
                    'reason' => $u->reason,
                ]),
            ])->values(),
            'users' => $users,
        ]);
    }

    // Admin: create a new faculty profile
    public function store(Request $request)
    {
        $validated = $request->validate([
            'user_id' => 'nullable|exists:users,id|unique:faculty_profiles,user_id',
            'name' => 'required|string|max:150',
            'department' => 'required|string|max:100',
            'designation' => 'nullable|string|max:100',
            'email' => 'nullable|email|max:150',
            'office_location' => 'nullable|string|max:150',
            'courses' => 'nullable|string|max:255',
            'research_interests' => 'nullable|string|max:500',
        ]);

        FacultyProfile::create([
            ...$validated,
            'is_verified' => true,
        ]);

        return back()->with('success', 'Faculty profile added.');
    }

    // Admin: verify or unverify a faculty profile
    public function toggleVerify(FacultyProfile $facultyProfile)
    {
        $facultyProfile->update(['is_verified' => ! $facultyProfile->is_verified]);

        return back()->with('success', 'Faculty verification status updated.');
    }
}
