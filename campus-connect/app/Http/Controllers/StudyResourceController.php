<?php

namespace App\Http\Controllers;

use App\Models\ContentReport;
use App\Models\StudyResource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class StudyResourceController extends Controller
{
    // Browse and search resources
    public function index(Request $request)
    {
        $user = $request->user();
        $isAdmin = $user->isAdmin();
        $search = trim((string) $request->input('search', ''));

        $resources = StudyResource::with('user:id,name,department')
            // Hidden resources: only the admin and the uploader can still see them
            ->when(! $isAdmin, function ($query) use ($user) {
                $query->where(fn ($q) => $q->where('is_hidden', false)->orWhere('user_id', $user->id));
            })
            // One search box: title, course code or topic
            ->when($search !== '', function ($query) use ($search) {
                $compact = str_replace(' ', '', $search);

                $query->where(function ($q) use ($search, $compact) {
                    $q->where('title', 'like', "%{$search}%")
                        ->orWhere('course_code', 'like', "%{$compact}%")
                        ->orWhere('topic', 'like', "%{$search}%");
                });
            })
            ->latest()
            ->latest('id')
            ->get()
            ->map(fn (StudyResource $resource) => [
                'id' => $resource->id,
                'title' => $resource->title,
                'course_code' => $resource->course_code,
                'topic' => $resource->topic,
                'description' => $resource->description,
                'original_name' => $resource->original_name,
                'file_type' => $resource->file_type,
                'file_size_kb' => $resource->file_size_kb,
                'is_hidden' => $resource->is_hidden,
                'created_at' => $resource->created_at?->toIso8601String(),
                'owner_name' => $resource->user?->name,
                'owner_department' => $resource->user?->department,
                'is_mine' => (int) $resource->user_id === (int) $user->id,
            ]);

        return inertia('ResourceHub/Resources', [
            'resources' => $resources,
            'filters' => ['search' => $search],
            'isAdmin' => $isAdmin,
            'reportCount' => $isAdmin ? ContentReport::pendingCount() : 0,
            'maxSizeMb' => StudyResource::MAX_SIZE_KB / 1024,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate($this->detailRules() + [
            'file' => 'required|file|mimes:'.implode(',', StudyResource::ALLOWED_TYPES).'|max:'.StudyResource::MAX_SIZE_KB,
        ], [
            'file.required' => 'Choose a file to upload.',
            'file.mimes' => 'Only PDF, DOCX, PPTX, JPG and PNG files are allowed.',
            'file.max' => 'The file must not be larger than 10 MB.',
        ]);

        $file = $request->file('file');

        StudyResource::create([
            'user_id' => $request->user()->id,
            'title' => $validated['title'],
            'course_code' => $this->courseCode($validated['course_code']),
            'topic' => $validated['topic'],
            'description' => $validated['description'] ?? null,
            // Stored privately; students download it through this app
            'file_path' => $file->store('study-resources', 'local'),
            'original_name' => $file->getClientOriginalName(),
            'file_type' => strtolower($file->getClientOriginalExtension()),
            'file_size_kb' => (int) ceil($file->getSize() / 1024),
        ]);

        return back();
    }

    // The uploader can edit the details (not the file)
    public function update(Request $request, StudyResource $studyResource)
    {
        abort_if(! $this->isOwner($request, $studyResource), 403);

        $validated = $request->validate($this->detailRules());
        $validated['course_code'] = $this->courseCode($validated['course_code']);

        $studyResource->update($validated);

        return back();
    }

    // The uploader, or an admin, can delete a resource
    public function destroy(Request $request, StudyResource $studyResource)
    {
        abort_if(! $this->isOwner($request, $studyResource) && ! $request->user()->isAdmin(), 403);

        Storage::disk('local')->delete($studyResource->file_path);
        $studyResource->delete();

        return back();
    }

    public function download(Request $request, StudyResource $studyResource)
    {
        // A hidden resource cannot be downloaded by other students
        if ($studyResource->is_hidden && ! $this->isOwner($request, $studyResource) && ! $request->user()->isAdmin()) {
            abort(404);
        }

        return Storage::disk('local')->download($studyResource->file_path, $studyResource->original_name);
    }

    // Admin: hide or show again. Admins are also students, so not for their own resource.
    public function toggleHidden(Request $request, StudyResource $studyResource)
    {
        abort_if(! $request->user()->isAdmin(), 403);

        if ($this->isOwner($request, $studyResource)) {
            return back()->withErrors(['hub' => 'This is your own resource. Another admin must hide or restore it.']);
        }

        $studyResource->update(['is_hidden' => ! $studyResource->is_hidden]);

        return back();
    }

    private function detailRules(): array
    {
        return [
            'title' => 'required|string|max:255',
            'course_code' => 'required|string|max:20',
            'topic' => 'required|string|max:100',
            'description' => 'nullable|string|max:1000',
        ];
    }

    // "cse 470" and "CSE470" are the same course
    private function courseCode(string $value): string
    {
        return strtoupper(str_replace(' ', '', $value));
    }

    private function isOwner(Request $request, StudyResource $studyResource): bool
    {
        return (int) $studyResource->user_id === (int) $request->user()->id;
    }
}
