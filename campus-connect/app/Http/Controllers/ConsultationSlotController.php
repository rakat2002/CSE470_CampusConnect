<?php

namespace App\Http\Controllers;

use App\Models\ConsultationSlot;
use App\Models\FacultyProfile;
use App\Models\FacultyUnavailability;
use Illuminate\Http\Request;

class ConsultationSlotController extends Controller
{
    public function store(Request $request, FacultyProfile $facultyProfile)
    {
        $this->authorizeFaculty($request, $facultyProfile);

        $validated = $request->validate([
            'day_of_week' => 'required|in:Sunday,Monday,Tuesday,Wednesday,Thursday,Friday,Saturday',
            'start_time' => 'required|date_format:H:i',
            'end_time' => 'required|date_format:H:i|after:start_time',
            'location' => 'nullable|string|max:150',
        ]);

        $facultyProfile->consultationSlots()->create([
            ...$validated,
            'is_active' => true,
        ]);

        return back()->with('success', 'Consultation slot added.');
    }

    public function destroy(Request $request, ConsultationSlot $consultationSlot)
    {
        $this->authorizeFaculty($request, $consultationSlot->facultyProfile);
        $consultationSlot->delete();

        return back()->with('success', 'Consultation slot removed.');
    }

    public function storeUnavailability(Request $request, FacultyProfile $facultyProfile)
    {
        $this->authorizeFaculty($request, $facultyProfile);

        $validated = $request->validate([
            'unavailable_date' => 'required|date|after_or_equal:today',
            'reason' => 'nullable|string|max:255',
        ]);

        $facultyProfile->unavailabilities()->create($validated);

        return back()->with('success', 'Unavailable date added.');
    }

    public function destroyUnavailability(Request $request, FacultyUnavailability $facultyUnavailability)
    {
        $this->authorizeFaculty($request, $facultyUnavailability->facultyProfile);
        $facultyUnavailability->delete();

        return back()->with('success', 'Unavailable date removed.');
    }

    private function authorizeFaculty(Request $request, FacultyProfile $facultyProfile): void
    {
        $user = $request->user();
        $isOwner = $facultyProfile->user_id !== null && (int) $facultyProfile->user_id === (int) $user->id;
        abort_unless($isOwner || $user->isAdmin(), 403);
    }
}
