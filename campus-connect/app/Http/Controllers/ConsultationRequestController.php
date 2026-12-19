<?php

namespace App\Http\Controllers;

use App\Models\ConsultationRequest;
use App\Models\FacultyProfile;
use App\Notifications\SimpleAlertNotification;
use Illuminate\Http\Request;

class ConsultationRequestController extends Controller
{
    public function store(Request $request, FacultyProfile $facultyProfile)
    {
        $user = $request->user();

        if (! $facultyProfile->is_verified) {
            return back()->withErrors(['consultation' => 'This faculty profile is not verified yet.']);
        }
        if ($facultyProfile->user_id !== null && (int) $facultyProfile->user_id === (int) $user->id) {
            return back()->withErrors(['consultation' => 'You cannot book a consultation with yourself.']);
        }

        $validated = $request->validate([
            'consultation_slot_id' => 'nullable|exists:consultation_slots,id',
            'requested_date' => 'required|date|after_or_equal:today',
            'topic' => 'required|string|min:3|max:150',
            'message' => 'nullable|string|max:1000',
        ]);

        // Block requests on unavailable dates
        $isUnavailable = $facultyProfile->unavailabilities()
            ->whereDate('unavailable_date', $validated['requested_date'])
            ->exists();

        if ($isUnavailable) {
            return back()->withErrors(['requested_date' => 'The faculty member is unavailable on this date. Please choose another date.']);
        }

        // Verify selected slot belongs to this faculty member
        if (! empty($validated['consultation_slot_id'])) {
            $slotBelongs = $facultyProfile->consultationSlots()
                ->whereKey($validated['consultation_slot_id'])
                ->exists();
            if (! $slotBelongs) {
                return back()->withErrors(['consultation_slot_id' => 'Selected slot does not belong to this faculty member.']);
            }
        }

        ConsultationRequest::create([
            'faculty_profile_id' => $facultyProfile->id,
            'consultation_slot_id' => $validated['consultation_slot_id'] ?: null,
            'student_id' => $user->id,
            'requested_date' => $validated['requested_date'],
            'topic' => $validated['topic'],
            'message' => $validated['message'] ?? null,
            'status' => 'pending',
        ]);

        $facultyProfile->user?->notify(new SimpleAlertNotification(
            'New Consultation Request',
            "{$user->name} requested a consultation on {$validated['requested_date']} about \"{$validated['topic']}\".",
            '/faculty/manage',
        ));

        return back()->with('success', 'Consultation request submitted.');
    }

    public function accept(Request $request, ConsultationRequest $consultationRequest)
    {
        $this->authorizeFaculty($request, $consultationRequest->facultyProfile);

        $validated = $request->validate([
            'faculty_note' => 'nullable|string|max:500',
        ]);

        $consultationRequest->update([
            'status' => 'accepted',
            'faculty_note' => $validated['faculty_note'] ?? null,
        ]);

        $consultationRequest->student?->notify(new SimpleAlertNotification(
            'Consultation Accepted',
            "{$consultationRequest->facultyProfile->name} accepted your consultation request for {$consultationRequest->requested_date->format('Y-m-d')}.",
            "/faculty/{$consultationRequest->faculty_profile_id}",
        ));

        return back()->with('success', 'Consultation request accepted.');
    }

    public function reject(Request $request, ConsultationRequest $consultationRequest)
    {
        $this->authorizeFaculty($request, $consultationRequest->facultyProfile);

        $validated = $request->validate([
            'faculty_note' => 'required|string|min:5|max:500',
        ]);

        $consultationRequest->update([
            'status' => 'rejected',
            'faculty_note' => $validated['faculty_note'],
        ]);

        $consultationRequest->student?->notify(new SimpleAlertNotification(
            'Consultation Declined',
            "{$consultationRequest->facultyProfile->name} declined your request: {$validated['faculty_note']}",
            "/faculty/{$consultationRequest->faculty_profile_id}",
        ));

        return back()->with('success', 'Consultation request rejected.');
    }

    public function reschedule(Request $request, ConsultationRequest $consultationRequest)
    {
        $this->authorizeFaculty($request, $consultationRequest->facultyProfile);

        $validated = $request->validate([
            'rescheduled_date' => 'required|date|after_or_equal:today',
            'rescheduled_time' => 'required|date_format:H:i',
            'faculty_note' => 'nullable|string|max:500',
        ]);

        $consultationRequest->update([
            'status' => 'rescheduled',
            'rescheduled_date' => $validated['rescheduled_date'],
            'rescheduled_time' => $validated['rescheduled_time'],
            'faculty_note' => $validated['faculty_note'] ?? null,
        ]);

        $consultationRequest->student?->notify(new SimpleAlertNotification(
            'Consultation Rescheduled',
            "{$consultationRequest->facultyProfile->name} rescheduled your consultation to {$validated['rescheduled_date']} at {$validated['rescheduled_time']}.",
            "/faculty/{$consultationRequest->faculty_profile_id}",
        ));

        return back()->with('success', 'Consultation rescheduled.');
    }

    private function authorizeFaculty(Request $request, FacultyProfile $facultyProfile): void
    {
        $user = $request->user();
        $isOwner = $facultyProfile->user_id !== null && (int) $facultyProfile->user_id === (int) $user->id;
        abort_unless($isOwner || $user->isAdmin(), 403);
    }
}
