<?php

namespace App\Http\Controllers;

use App\Models\Conversation;
use App\Models\Listing;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class InboxController extends Controller
{
    // Display all conversations belonging to the logged-in user
    public function index(Request $request): Response
    {
        $user = $request->user();

        $conversations = Conversation::with([
            'listing',
            'lostFoundClaim.item',
            'buyer:id,name,student_id',
            'seller:id,name,student_id',
            'messages' => function ($query) {
                $query->latest()->limit(1);
            },
        ])
            ->where(function ($query) use ($user) {
                $query->where('buyer_id', $user->id)
                    ->orWhere('seller_id', $user->id);
            })
            ->latest('updated_at')
            ->get();

        return Inertia::render('inbox/index', [
            'conversations' => $conversations,
            'currentUserId' => $user->id,
        ]);
    }

    // Start a Marketplace conversation with a seller
    public function start(
        Request $request,
        Listing $listing
    ): RedirectResponse {
        $user = $request->user();

        abort_unless($listing->status === 'available', 404);

        abort_if(
            $listing->user_id === $user->id,
            403,
            'You cannot message yourself.'
        );

        $conversation = Conversation::firstOrCreate(
            [
                'listing_id' => $listing->id,
                'buyer_id' => $user->id,
            ],
            [
                'seller_id' => $listing->user_id,
            ]
        );

        return redirect()->route('inbox.show', $conversation);
    }

    // Display a particular conversation
    public function show(
        Request $request,
        Conversation $conversation
    ): Response {
        $user = $request->user();

        abort_unless(
            $conversation->buyer_id === $user->id ||
            $conversation->seller_id === $user->id,
            403
        );

        $conversation->load([
            'listing',
            'lostFoundClaim.item',
            'lostFoundClaim.claimant:id,name,student_id',
            'buyer:id,name,student_id',
            'seller:id,name,student_id',
            'messages.sender:id,name',
        ]);

        return Inertia::render('inbox/show', [
            'conversation' => $conversation,
            'currentUserId' => $user->id,
        ]);
    }

    // Send a message
    public function send(
        Request $request,
        Conversation $conversation
    ): RedirectResponse {
        $user = $request->user();

        abort_unless(
            $conversation->buyer_id === $user->id ||
            $conversation->seller_id === $user->id,
            403
        );

        $data = $request->validate([
            'body' => ['required', 'string', 'max:2000'],
        ]);

        $conversation->messages()->create([
            'sender_id' => $user->id,
            'body' => $data['body'],
        ]);

        $conversation->touch();

        return back();
    }
}
