<?php

namespace App\Http\Controllers;

use App\Models\FoodItem;
use App\Models\FoodOrder;
use App\Models\FoodSeller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

// Seller side: turn on seller functions, manage dishes, and handle incoming orders
class FoodKitchenController extends Controller
{
    public function index(Request $request)
    {
        $seller = FoodSeller::where('user_id', $request->user()->id)->first();

        if (! $seller) {
            return inertia('Food/Kitchen', ['seller' => null, 'items' => [], 'orders' => [], 'categories' => FoodItem::CATEGORIES]);
        }

        $items = $seller->items()->with('seller')->orderBy('name')->get();
        $ordered = FoodItem::portionsOrderedToday($items->pluck('id'));

        $orders = $seller->orders()
            ->with(['items', 'customer:id,name,student_id,phone'])
            ->where(fn ($query) => $query->whereIn('status', array_keys(FoodOrder::SELLER_STEPS))->orWhereDate('order_date', FoodOrder::today()))
            ->orderByRaw("case status when 'placed' then 0 when 'accepted' then 1 when 'preparing' then 2 when 'ready' then 3 else 4 end")
            ->oldest()
            ->get()
            ->map(fn (FoodOrder $order) => [
                'id' => $order->id,
                'status' => $order->status,
                'fulfilment' => $order->fulfilment,
                'delivery_location' => $order->delivery_location,
                'note' => $order->note,
                'total' => $order->total,
                'rejection_reason' => $order->rejection_reason,
                'created_at' => $order->created_at,
                'customer_name' => $order->customer?->name,
                'customer_student_id' => $order->customer?->student_id,
                // The customer's phone is shared once the order is accepted
                'customer_phone' => in_array($order->status, ['accepted', 'preparing', 'ready', 'completed']) ? $order->customer?->phone : null,
                'items' => $order->items->map(fn ($line) => ['name' => $line->item_name, 'quantity' => $line->quantity, 'line_total' => $line->line_total]),
                'next_actions' => array_keys(FoodOrder::SELLER_STEPS[$order->status] ?? []),
            ]);

        return inertia('Food/Kitchen', [
            'seller' => [
                'id' => $seller->id,
                'kitchen_name' => $seller->kitchen_name,
                'pickup_location' => $seller->pickup_location,
                'contact_phone' => $seller->contact_phone,
                'offers_delivery' => $seller->offers_delivery,
                'description' => $seller->description,
                'status' => $seller->status,
                'rating' => $seller->ratingSummary(),
            ],
            'items' => $items->map(fn (FoodItem $item) => [
                'id' => $item->id,
                'name' => $item->name,
                'description' => $item->description,
                'price' => $item->price,
                'category' => $item->category,
                'image_url' => $item->imageUrl(),
                'available_days' => array_map('intval', $item->available_days ?? []),
                'daily_limit' => $item->daily_limit,
                'is_available' => $item->is_available,
                'is_hidden' => $item->is_hidden,
                'on_menu_today' => $item->isOnTodaysMenu(),
                'remaining' => max(0, $item->daily_limit - ($ordered[$item->id] ?? 0)),
            ]),
            'orders' => $orders,
            'categories' => FoodItem::CATEGORIES,
        ]);
    }

    // Any student can turn on seller functions
    public function storeSeller(Request $request)
    {
        abort_if(FoodSeller::where('user_id', $request->user()->id)->exists(), 409);

        FoodSeller::create($this->validateSeller($request) + ['user_id' => $request->user()->id, 'status' => 'active']);

        return back();
    }

    public function updateSeller(Request $request)
    {
        $seller = FoodSeller::where('user_id', $request->user()->id)->firstOrFail();
        $seller->update($this->validateSeller($request));

        return back();
    }

    public function storeItem(Request $request)
    {
        $seller = FoodSeller::where('user_id', $request->user()->id)->firstOrFail();
        $validated = $this->validateItem($request);

        $seller->items()->create([
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'price' => $validated['price'],
            'category' => $validated['category'],
            'available_days' => array_values(array_unique(array_map('intval', $validated['available_days']))),
            'daily_limit' => $validated['daily_limit'],
            'image_path' => $request->hasFile('image') ? $request->file('image')->store('food-items', 'public') : null,
            'is_available' => true,
        ]);

        return back();
    }

    public function updateItem(Request $request, FoodItem $foodItem)
    {
        $this->authorizeSeller($request, $foodItem);
        $validated = $this->validateItem($request);

        $changes = [
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'price' => $validated['price'],
            'category' => $validated['category'],
            'available_days' => array_values(array_unique(array_map('intval', $validated['available_days']))),
            'daily_limit' => $validated['daily_limit'],
        ];

        if ($request->hasFile('image')) {
            if ($foodItem->image_path) {
                Storage::disk('public')->delete($foodItem->image_path);
            }
            $changes['image_path'] = $request->file('image')->store('food-items', 'public');
        }

        $foodItem->update($changes);

        return back();
    }

    // Available <-> Unavailable
    public function toggleItem(Request $request, FoodItem $foodItem)
    {
        $this->authorizeSeller($request, $foodItem);
        $foodItem->update(['is_available' => ! $foodItem->is_available]);

        return back();
    }

    // A dish in an order that is still in progress cannot be deleted
    public function destroyItem(Request $request, FoodItem $foodItem)
    {
        $this->authorizeSeller($request, $foodItem);

        $inProgress = FoodOrder::whereIn('status', array_keys(FoodOrder::SELLER_STEPS))
            ->whereHas('items', fn ($query) => $query->where('food_item_id', $foodItem->id))
            ->exists();

        if ($inProgress) {
            return back()->withErrors(['food' => "{$foodItem->name} is in an order that is still in progress. Mark it Unavailable instead."]);
        }

        if ($foodItem->image_path) {
            Storage::disk('public')->delete($foodItem->image_path);
        }

        $foodItem->delete();

        return back();
    }

    // Placed -> Accepted (or Rejected) -> Preparing -> Ready -> Completed
    public function updateOrder(Request $request, FoodOrder $foodOrder)
    {
        abort_unless((int) $foodOrder->seller->user_id === (int) $request->user()->id, 403);

        $validated = $request->validate([
            'action' => 'required|in:accept,reject,prepare,ready,complete',
            'reason' => 'nullable|string|max:300',
        ]);

        $next = FoodOrder::SELLER_STEPS[$foodOrder->status][$validated['action']] ?? null;

        if (! $next) {
            return back()->withErrors(['food' => "Order #{$foodOrder->id} cannot do that from its current status."]);
        }

        if ($next === 'accepted' && ! $foodOrder->seller->isActive()) {
            return back()->withErrors(['food' => 'Your kitchen is suspended, so it cannot accept new orders.']);
        }

        $foodOrder->update([
            'status' => $next,
            'rejection_reason' => $next === 'rejected' ? ($validated['reason'] ?? null) : $foodOrder->rejection_reason,
            'completed_at' => $next === 'completed' ? now() : $foodOrder->completed_at,
        ]);

        return back();
    }

    private function authorizeSeller(Request $request, FoodItem $foodItem): void
    {
        abort_unless((int) $foodItem->seller->user_id === (int) $request->user()->id, 403);
    }

    private function validateSeller(Request $request): array
    {
        return $request->validate([
            'kitchen_name' => 'required|string|max:80',
            'pickup_location' => 'required|string|max:150',
            'contact_phone' => ['required', 'string', 'regex:/^(\+?88)?01[3-9]\d{8}$/'],
            // "I can deliver on campus": off means pickup only
            'offers_delivery' => 'required|boolean',
            'description' => 'nullable|string|max:500',
        ], [
            'contact_phone.regex' => 'Enter a valid Bangladeshi mobile number, for example 01712345678.',
        ]);
    }

    private function validateItem(Request $request): array
    {
        return $request->validate([
            'name' => 'required|string|max:80',
            'description' => 'nullable|string|max:500',
            'price' => 'required|integer|min:1|max:5000',
            'category' => ['required', Rule::in(FoodItem::CATEGORIES)],
            'available_days' => 'required|array|min:1',
            'available_days.*' => 'integer|between:0,6',
            'daily_limit' => 'required|integer|min:1|max:200',
            'image' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
        ], [
            'available_days.required' => 'Choose at least one day.',
            'image.max' => 'The photo must be 2 MB or smaller.',
        ]);
    }
}
