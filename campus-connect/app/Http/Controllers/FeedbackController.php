<?php

namespace App\Http\Controllers;

use App\Models\Feedback;
use App\Models\FeedbackCategory;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class FeedbackController extends Controller
{
    public function index(Request $request)
    {
        $query = Feedback::where('status', 'visible')
            ->with('user:id,name');

        if ($request->filled('category')) {
            $query->where('category', $request->category);
        }

        if ($request->filled('target')) {
            $query->where('target', 'like', '%' . $request->target . '%');
        }

        if ($request->filled('rating')) {
            $query->where('rating', $request->rating);
        }

        $isAdmin = Auth::user()->role === 'admin';

        $feedbacks = $query->latest()->get()->map(function ($feedback) use ($isAdmin) {
            $feedback->display_name = $feedback->is_anonymous && !$isAdmin
                ? 'Anonymous'
                : $feedback->user->name;

            return $feedback;
        });

        $averageRating = Feedback::where('status', 'visible')
            ->avg('rating');

        $categories = FeedbackCategory::with('targets:id,category,name')
            ->orderBy('name')
            ->get(['id', 'name']);

        return Inertia::render('Feedback/Index', [
            'feedbacks' => $feedbacks,
            'currentUserId' => Auth::id(),
            'isAdmin' => $isAdmin,
            'averageRating' => round($averageRating ?? 0, 1),
            'categories' => $categories,
            'filters' => [
                'category' => $request->category ?? '',
                'target' => $request->target ?? '',
                'rating' => $request->rating ?? '',
            ],
        ]);
    }

    public function store(Request $request)
    {
        abort_if(Auth::user()->role === 'admin', 403);

        $validated = $request->validate([
            'category' => [
                'required',
                'string',
                Rule::exists('feedback_categories', 'name'),
            ],
            'target' => [
                'required',
                'string',
                'max:150',
                Rule::exists('feedback_targets', 'name')
                    ->where(function ($query) use ($request) {
                        $query->where('category', $request->input('category'));
                    }),
            ],
            'rating' => 'required|integer|min:1|max:5',
            'comment' => 'required|string|max:1000',
            'is_anonymous' => 'required|boolean',
        ]);

        $alreadyReviewed = Feedback::where('user_id', Auth::id())
            ->where('category', $validated['category'])
            ->where('target', $validated['target'])
            ->where('status', 'visible')
            ->exists();

        if ($alreadyReviewed) {
            return back()->withErrors([
                'target' => 'You have already reviewed this target. Please edit your existing review.',
            ]);
        }

        Feedback::create([
            ...$validated,
            'user_id' => Auth::id(),
            'status' => 'visible',
        ]);

        return redirect()->route('feedback.index');
    }

    public function update(Request $request, Feedback $feedback)
    {
        abort_if(Auth::user()->role === 'admin', 403);
        abort_unless($feedback->user_id === Auth::id(), 403);

        $validated = $request->validate([
            'category' => [
                'required',
                'string',
                Rule::exists('feedback_categories', 'name'),
            ],
            'target' => [
                'required',
                'string',
                'max:150',
                Rule::exists('feedback_targets', 'name')
                    ->where(function ($query) use ($request) {
                        $query->where('category', $request->input('category'));
                    }),
            ],
            'rating' => 'required|integer|min:1|max:5',
            'comment' => 'required|string|max:1000',
            'is_anonymous' => 'required|boolean',
        ]);

        $duplicate = Feedback::where('user_id', Auth::id())
            ->where('category', $validated['category'])
            ->where('target', $validated['target'])
            ->where('status', 'visible')
            ->where('id', '!=', $feedback->id)
            ->exists();

        if ($duplicate) {
            return back()->withErrors([
                'target' => 'You already have a review for this target.',
            ]);
        }

        $feedback->update($validated);

        return redirect()->route('feedback.index');
    }

    public function destroy(Feedback $feedback)
    {
        abort_if(Auth::user()->role === 'admin', 403);
        abort_unless($feedback->user_id === Auth::id(), 403);

        $feedback->delete();

        return redirect()->route('feedback.index');
    }
}
