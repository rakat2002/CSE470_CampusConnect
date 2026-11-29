<?php

namespace App\Http\Controllers;

use App\Models\ContentReport;
use App\Models\FoodItem;
use App\Models\FoodSeller;

// Admin: suspend sellers and remove dish listings. Every route here uses the team's "admin" middleware.
class FoodAdminController extends Controller
{
    public function index()
    {
        $sellers = FoodSeller::with(['user:id,name,student_id', 'items'])
            ->withCount(['orders', 'reports' => fn ($query) => $query->where('status', 'pending')])
            ->orderBy('kitchen_name')
            ->get()
            ->map(fn (FoodSeller $seller) => [
                'id' => $seller->id,
                'kitchen_name' => $seller->kitchen_name,
                'owner' => $seller->user?->name.' ('.$seller->user?->student_id.')',
                'status' => $seller->status,
                'rating' => $seller->ratingSummary(),
                'orders_count' => $seller->orders_count,
                'pending_reports' => $seller->reports_count,
                'items' => $seller->items->sortBy('name')->values()->map(fn (FoodItem $item) => [
                    'id' => $item->id,
                    'name' => $item->name,
                    'price' => $item->price,
                    'is_hidden' => $item->is_hidden,
                    'pending_reports' => $item->reports()->where('status', 'pending')->count(),
                ]),
            ]);

        return inertia('Food/Admin', [
            'sellers' => $sellers,
            'pendingFoodReports' => ContentReport::where('status', 'pending')
                ->whereIn('reportable_type', [FoodSeller::class, FoodItem::class])
                ->count(),
        ]);
    }

    // Active <-> Suspended. A suspended kitchen disappears from the menu and cannot accept orders.
    public function toggleSeller(FoodSeller $foodSeller)
    {
        $foodSeller->update(['status' => $foodSeller->isActive() ? 'suspended' : 'active']);

        return back();
    }

    // Remove a dish listing from the menu, or put it back
    public function toggleItem(FoodItem $foodItem)
    {
        $foodItem->update(['is_hidden' => ! $foodItem->is_hidden]);

        return back();
    }
}
