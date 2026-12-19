<?php

namespace App\Http\Controllers;

use App\Models\HousingInquiry;
use App\Models\HousingPost;
use App\Notifications\SimpleAlertNotification;
use Illuminate\Http\Request;

class HousingInquiryController extends Controller
{
    public function store(Request $request, HousingPost $housingPost)
    {
        $user = $request->user();

        if ((int) $housingPost->user_id === (int) $user->id) {
            return back()->withErrors(['housing' => 'You cannot send an inquiry to your own post.']);
        }
        if ($housingPost->is_hidden || $housingPost->status !== 'open') {
            return back()->withErrors(['housing' => 'This post is not accepting inquiries.']);
        }

        $validated = $request->validate([
            'message' => 'nullable|string|max:500',
        ]);

        $alreadyActive = HousingInquiry::where('housing_post_id', $housingPost->id)
            ->where('seeker_id', $user->id)
            ->whereIn('status', ['pending', 'accepted'])
            ->exists();

        if ($alreadyActive) {
            return back()->withErrors(['housing' => 'You already sent an inquiry for this post.']);
        }

        HousingInquiry::create([
            'housing_post_id' => $housingPost->id,
            'seeker_id' => $user->id,
            'message' => $validated['message'] ?? null,
            'status' => 'pending',
        ]);

        $housingPost->user?->notify(new SimpleAlertNotification(
            'New Housing Inquiry',
            "{$user->name} sent an inquiry for \"{$housingPost->title}\".",
            "/housing/{$housingPost->id}",
        ));

        return back()->with('success', 'Inquiry sent.');
    }

    public function accept(Request $request, HousingInquiry $housingInquiry)
    {
        abort_unless((int) $housingInquiry->housingPost->user_id === (int) $request->user()->id, 403);

        if ($housingInquiry->status !== 'pending') {
            return back()->withErrors(['housing' => 'Only pending inquiries can be accepted.']);
        }

        $housingInquiry->update(['status' => 'accepted']);

        $housingInquiry->seeker?->notify(new SimpleAlertNotification(
            'Housing Inquiry Accepted',
            "{$request->user()->name} accepted your inquiry for \"{$housingInquiry->housingPost->title}\". Contact details are now visible.",
            "/housing/{$housingInquiry->housing_post_id}",
        ));

        return back()->with('success', 'Inquiry accepted.');
    }

    public function reject(Request $request, HousingInquiry $housingInquiry)
    {
        abort_unless((int) $housingInquiry->housingPost->user_id === (int) $request->user()->id, 403);

        if ($housingInquiry->status !== 'pending') {
            return back()->withErrors(['housing' => 'Only pending inquiries can be rejected.']);
        }

        $housingInquiry->update(['status' => 'rejected']);

        $housingInquiry->seeker?->notify(new SimpleAlertNotification(
            'Housing Inquiry Declined',
            "{$request->user()->name} declined your inquiry for \"{$housingInquiry->housingPost->title}\".",
            '/housing/my-posts',
        ));

        return back()->with('success', 'Inquiry rejected.');
    }
}
