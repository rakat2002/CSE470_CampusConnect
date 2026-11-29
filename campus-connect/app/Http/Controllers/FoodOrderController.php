<?php

namespace App\Http\Controllers;

use App\Models\FoodOrder;
use App\Models\FoodReview;
use Illuminate\Http\Request;

// Customer side of orders: status, history, cancel and review
class FoodOrderController extends Controller
{
    public function index(Request $request)
    {
        $orders = FoodOrder::with(['items', 'seller', 'review'])
            ->where('user_id', $request->user()->id)
            ->orderByRaw("case when status in ('placed', 'accepted', 'preparing', 'ready') then 0 else 1 end")
            ->latest()
            ->get()
            ->map(fn (FoodOrder $order) => [
                'id' => $order->id,
                'status' => $order->status,
                'order_date' => $order->order_date->toDateString(),
                'fulfilment' => $order->fulfilment,
                'delivery_location' => $order->delivery_location,
                'note' => $order->note,
                'total' => $order->total,
                'rejection_reason' => $order->rejection_reason,
                'created_at' => $order->created_at,
                'seller_id' => $order->food_seller_id,
                'seller_name' => $order->seller?->kitchen_name,
                'pickup_location' => $order->seller?->pickup_location,
                // The kitchen's contact number is shared once the seller accepts the order
                'seller_phone' => in_array($order->status, ['accepted', 'preparing', 'ready', 'completed']) ? $order->seller?->contact_phone : null,
                'items' => $order->items->map(fn ($line) => [
                    'name' => $line->item_name,
                    'quantity' => $line->quantity,
                    'unit_price' => $line->unit_price,
                    'line_total' => $line->line_total,
                ]),
                'can_cancel' => $order->status === 'placed',
                'can_review' => $order->status === 'completed' && ! $order->review,
                'review' => $order->review ? ['rating' => $order->review->rating, 'comment' => $order->review->comment] : null,
            ]);

        return inertia('Food/Orders', [
            'orders' => $orders,
        ]);
    }

    // Only while the order is still Placed
    public function cancel(Request $request, FoodOrder $foodOrder)
    {
        abort_unless((int) $foodOrder->user_id === (int) $request->user()->id, 403);

        if ($foodOrder->status !== 'placed') {
            return back()->withErrors(['food' => 'This order can no longer be cancelled, because the seller has already accepted it.']);
        }

        $foodOrder->update(['status' => 'cancelled']);

        return back();
    }

    // Once per order, only after it is Completed
    public function review(Request $request, FoodOrder $foodOrder)
    {
        abort_unless((int) $foodOrder->user_id === (int) $request->user()->id, 403);

        $validated = $request->validate([
            'rating' => 'required|integer|min:1|max:5',
            'comment' => 'nullable|string|max:500',
        ]);

        if (! $foodOrder->canBeReviewed()) {
            return back()->withErrors(['food' => 'You can review an order only once, after it is completed.']);
        }

        FoodReview::create([
            'food_order_id' => $foodOrder->id,
            'food_seller_id' => $foodOrder->food_seller_id,
            'user_id' => $foodOrder->user_id,
            'rating' => $validated['rating'],
            'comment' => $validated['comment'] ?? null,
        ]);

        return back();
    }
}
