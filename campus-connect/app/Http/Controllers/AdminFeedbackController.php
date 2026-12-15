<?php

namespace App\Http\Controllers;

use App\Models\FeedbackCategory;
use App\Models\FeedbackTarget;
use Illuminate\Http\Request;
use Illuminate\Http\RedirectResponse;

class AdminFeedbackController extends Controller
{
    public function storeCategory(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100', 'unique:feedback_categories,name'],
        ]);

        FeedbackCategory::create($data);

        return back();
    }

    public function deleteCategory(FeedbackCategory $feedbackCategory): RedirectResponse
    {
        FeedbackTarget::where('category', $feedbackCategory->name)->delete();

        $feedbackCategory->delete();

        return back();
    }

    public function storeTarget(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'category' => ['required', 'exists:feedback_categories,name'],
            'name' => ['required', 'string', 'max:150'],
        ]);

        $exists = FeedbackTarget::where('category', $data['category'])
            ->where('name', $data['name'])
            ->exists();

        if ($exists) {
            return back()->withErrors([
                'name' => 'This target already exists in this category.',
            ]);
        }

        FeedbackTarget::create($data);

        return back();
    }

    public function deleteTarget(FeedbackTarget $feedbackTarget): RedirectResponse
    {
        $feedbackTarget->delete();

        return back();
    }
}