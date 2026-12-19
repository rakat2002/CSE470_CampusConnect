<?php

namespace App\Http\Controllers;

use App\Models\AlumniProfile;
use App\Models\MentorshipRequest;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AlumniProfileController extends Controller
{
    // Searchable directory of verified alumni
    public function index(Request $request)
    {
        $filters = $request->only(['search', 'department', 'batch', 'industry', 'location', 'mentorship']);

        $alumni = AlumniProfile::with('user:id,name,department')
            ->where('verification_status', 'verified')
            ->where('is_hidden', false)
            ->when($filters['search'] ?? null, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->whereHas('user', fn ($u) => $u->where('name', 'like', "%{$search}%"))
                        ->orWhere('company', 'like', "%{$search}%")
                        ->orWhere('job_title', 'like', "%{$search}%")
                        ->orWhere('skills', 'like', "%{$search}%")
                        ->orWhere('industry', 'like', "%{$search}%")
                        ->orWhere('location', 'like', "%{$search}%")
                        ->orWhere('batch', 'like', "%{$search}%");
                });
            })
            ->when($filters['department'] ?? null, fn ($q, $v) => $q->where('department', $v))
            ->when($filters['batch'] ?? null, fn ($q, $v) => $q->where('batch', 'like', "%{$v}%"))
            ->when($filters['industry'] ?? null, fn ($q, $v) => $q->where('industry', 'like', "%{$v}%"))
            ->when($filters['location'] ?? null, fn ($q, $v) => $q->where('location', 'like', "%{$v}%"))
            ->when(($filters['mentorship'] ?? null) === '1', fn ($q) => $q->where('mentorship_available', true))
            ->latest('verified_at')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (AlumniProfile $profile) => $this->presentPublicProfile($profile));

        $departments = AlumniProfile::where('verification_status', 'verified')
            ->where('is_hidden', false)
            ->distinct()
            ->orderBy('department')
            ->pluck('department');

        return Inertia::render('alumni/index', [
            'alumni' => $alumni,
            'departments' => $departments,
            'filters' => $filters,
            'hasProfile' => AlumniProfile::where('user_id', $request->user()->id)->exists(),
            'isAdmin' => $request->user()->isAdmin(),
        ]);
    }

    // Show one verified alumni profile (or own profile while pending/rejected)
    public function show(Request $request, AlumniProfile $alumniProfile)
    {
        $user = $request->user();
        $isOwner = (int) $alumniProfile->user_id === (int) $user->id;
        $isAdmin = $user->isAdmin();

        abort_if(
            ($alumniProfile->verification_status !== 'verified' || $alumniProfile->is_hidden) && ! $isOwner && ! $isAdmin,
            404
        );

        $alumniProfile->load('user:id,name,email,phone,department');

        $myRequest = MentorshipRequest::where('alumni_profile_id', $alumniProfile->id)
            ->where('student_id', $user->id)
            ->latest()
            ->first();

        $canSeeContact = $isOwner || $isAdmin || $myRequest?->status === 'accepted';

        return Inertia::render('alumni/show', [
            'profile' => [
                ...$this->presentPublicProfile($alumniProfile),
                'bio' => $alumniProfile->bio,
                'verification_status' => $alumniProfile->verification_status,
                'rejection_reason' => $isOwner || $isAdmin ? $alumniProfile->rejection_reason : null,
                'email' => $canSeeContact ? $alumniProfile->user?->email : null,
                'phone' => $canSeeContact ? $alumniProfile->user?->phone : null,
            ],
            'isOwner' => $isOwner,
            'isAdmin' => $isAdmin,
            'canSeeContact' => $canSeeContact,
            'myRequest' => $myRequest ? [
                'id' => $myRequest->id,
                'status' => $myRequest->status,
                'message' => $myRequest->message,
                'response_note' => $myRequest->response_note,
                'created_at' => $myRequest->created_at?->toISOString(),
            ] : null,
        ]);
    }

    // Manage own alumni profile + incoming/outgoing mentorship requests
    public function editProfile(Request $request)
    {
        $user = $request->user();
        $profile = AlumniProfile::where('user_id', $user->id)->first();

        $incoming = $profile
            ? MentorshipRequest::with('student:id,name,department,student_id,email,phone')
                ->where('alumni_profile_id', $profile->id)
                ->latest()
                ->get()
                ->map(fn (MentorshipRequest $req) => [
                    'id' => $req->id,
                    'status' => $req->status,
                    'message' => $req->message,
                    'response_note' => $req->response_note,
                    'created_at' => $req->created_at?->toISOString(),
                    'student' => [
                        'name' => $req->student?->name,
                        'department' => $req->student?->department,
                        'student_id' => $req->student?->student_id,
                        'email' => $req->status === 'accepted' ? $req->student?->email : null,
                        'phone' => $req->status === 'accepted' ? $req->student?->phone : null,
                    ],
                ])
            : collect();

        $outgoing = MentorshipRequest::with('alumniProfile.user:id,name,email,phone')
            ->where('student_id', $user->id)
            ->latest()
            ->get()
            ->map(fn (MentorshipRequest $req) => [
                'id' => $req->id,
                'alumni_profile_id' => $req->alumni_profile_id,
                'status' => $req->status,
                'message' => $req->message,
                'response_note' => $req->response_note,
                'created_at' => $req->created_at?->toISOString(),
                'alumni' => [
                    'name' => $req->alumniProfile?->user?->name,
                    'department' => $req->alumniProfile?->department,
                    'email' => $req->status === 'accepted' ? $req->alumniProfile?->user?->email : null,
                    'phone' => $req->status === 'accepted' ? $req->alumniProfile?->user?->phone : null,
                ],
            ]);

        return Inertia::render('alumni/profile', [
            'profile' => $profile,
            'defaultDepartment' => $user->department,
            'incoming' => $incoming,
            'outgoing' => $outgoing,
            'isAdmin' => $user->isAdmin(),
        ]);
    }

    // Create or update own alumni profile (resubmitting after rejection sets status back to pending)
    public function saveProfile(Request $request)
    {
        $validated = $request->validate([
            'department' => 'required|string|max:100',
            'graduation_year' => 'required|integer|min:2001|max:'.(date('Y') + 2),
            'batch' => 'nullable|string|max:50',
            'company' => 'nullable|string|max:150',
            'job_title' => 'nullable|string|max:150',
            'industry' => 'nullable|string|max:100',
            'location' => 'nullable|string|max:150',
            'skills' => 'nullable|string|max:500',
            'bio' => 'nullable|string|max:1000',
            'mentorship_available' => 'boolean',
            'show_company' => 'boolean',
            'show_location' => 'boolean',
            'show_batch' => 'boolean',
        ]);

        $user = $request->user();
        $existing = AlumniProfile::where('user_id', $user->id)->first();

        $payload = [
            ...$validated,
            'mentorship_available' => (bool) ($validated['mentorship_available'] ?? true),
            'show_company' => (bool) ($validated['show_company'] ?? true),
            'show_location' => (bool) ($validated['show_location'] ?? true),
            'show_batch' => (bool) ($validated['show_batch'] ?? true),
        ];

        if (! $existing) {
            $payload['user_id'] = $user->id;
            $payload['verification_status'] = 'pending';
            AlumniProfile::create($payload);
        } else {
            if ($existing->verification_status === 'rejected') {
                $payload['verification_status'] = 'pending';
                $payload['rejection_reason'] = null;
            }
            $existing->update($payload);
        }

        return back()->with('success', 'Alumni profile saved.');
    }

    private function presentPublicProfile(AlumniProfile $profile): array
    {
        return [
            'id' => $profile->id,
            'user_id' => $profile->user_id,
            'name' => $profile->user?->name ?? 'Alumni',
            'department' => $profile->department,
            'graduation_year' => $profile->graduation_year,
            'batch' => $profile->show_batch ? $profile->batch : null,
            'company' => $profile->show_company ? $profile->company : null,
            'job_title' => $profile->job_title,
            'industry' => $profile->industry,
            'location' => $profile->show_location ? $profile->location : null,
            'skills' => $profile->skills,
            'mentorship_available' => $profile->mentorship_available,
        ];
    }
}
