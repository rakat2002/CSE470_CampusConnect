<?php

namespace App\Http\Controllers;

use App\Models\StudyBuddyConnection;
use App\Models\StudyBuddyMessage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class StudyBuddyMessageController extends Controller
{
    /**
     * Display the private chat for an accepted Study Buddy connection.
     */
    public function show(StudyBuddyConnection $connection)
    {
        $userId = Auth::id();

        // Only members of this connection can access its chat.
        abort_unless(
            $connection->user_one_id == $userId ||
            $connection->user_two_id == $userId,
            403
        );

        $messages = StudyBuddyMessage::with('sender:id,name,profile_picture')
            ->where('connection_id', $connection->id)
            ->orderBy('created_at')
            ->get();

        $otherUserId = $connection->user_one_id == $userId
            ? $connection->user_two_id
            : $connection->user_one_id;

        $otherUser = \App\Models\User::select(
            'id',
            'name',
            'student_id',
            'department',
            'profile_picture'
        )->findOrFail($otherUserId);

        return Inertia::render('StudyBuddy/Chat', [
            'connection' => $connection->id,
            'currentUserId' => $userId,
            'otherUser' => $otherUser,
            'messages' => $messages,
        ]);
    }

    /**
     * Store a message in this connection's private chat.
     */
    public function store(Request $request, StudyBuddyConnection $connection)
    {
        $userId = Auth::id();

        // Only members of this connection can send messages.
        abort_unless(
            $connection->user_one_id == $userId ||
            $connection->user_two_id == $userId,
            403
        );

        $validated = $request->validate([
            'body' => ['required', 'string', 'max:5000'],
        ]);

        StudyBuddyMessage::create([
            'connection_id' => $connection->id,
            'sender_id' => $userId,
            'body' => $validated['body'],
        ]);

        return back();
    }
}
