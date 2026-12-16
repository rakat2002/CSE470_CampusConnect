<?php

namespace App\Http\Controllers;

use App\Models\FoodCartItem;
use App\Models\FoodItem;
use App\Models\FoodOrder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

// The cart and checkout. Checkout creates one separate order for each seller.
class FoodCartController extends Controller
{
    public const MAX_QUANTITY = 20;

    public function store(Request $request)
    {
        $validated = $request->validate([
            'food_item_id' => 'required|integer|exists:food_items,id',
            'quantity' => 'nullable|integer|min:1|max:'.self::MAX_QUANTITY,
        ]);

        $user = $request->user();
        $item = FoodItem::with('seller')->findOrFail($validated['food_item_id']);

        if ($error = $this->cannotOrder($item, $user->id)) {
            return back()->withErrors(['food' => $error]);
        }

        $line = FoodCartItem::firstOrNew(['user_id' => $user->id, 'food_item_id' => $item->id]);
        $wanted = ($line->quantity ?? 0) + ($validated['quantity'] ?? 1);
        $remaining = $item->remainingToday();

        if ($wanted > $remaining) {
            return back()->withErrors(['food' => "Only {$remaining} portion(s) of {$item->name} are left today."]);
        }

        $line->quantity = min($wanted, self::MAX_QUANTITY);
        $line->save();

        return back();
    }

    public function update(Request $request, FoodCartItem $foodCartItem)
    {
        abort_unless((int) $foodCartItem->user_id === (int) $request->user()->id, 403);

        $quantity = $request->validate(['quantity' => 'required|integer|min:0|max:'.self::MAX_QUANTITY])['quantity'];

        if ($quantity === 0) {
            $foodCartItem->delete();

            return back();
        }

        $remaining = $foodCartItem->item->remainingToday();

        if ($quantity > $remaining) {
            return back()->withErrors(['food' => "Only {$remaining} portion(s) of {$foodCartItem->item->name} are left today."]);
        }

        $foodCartItem->update(['quantity' => $quantity]);

        return back();
    }

    public function destroy(Request $request, FoodCartItem $foodCartItem)
    {
        abort_unless((int) $foodCartItem->user_id === (int) $request->user()->id, 403);

        $foodCartItem->delete();

        return back();
    }

    // One order per seller. Every line is checked again, inside a transaction, just before ordering.
    public function checkout(Request $request)
    {
        $validated = $request->validate([
            'fulfilment' => 'required|in:pickup,delivery',
            'delivery_location' => 'required_if:fulfilment,delivery|nullable|string|max:150',
            'note' => 'nullable|string|max:300',
        ], [
            'delivery_location.required_if' => 'Enter a campus location for delivery.',
        ]);

        $user = $request->user();

        $result = DB::transaction(function () use ($user, $validated) {
            $lines = FoodCartItem::where('user_id', $user->id)->get();

            if ($lines->isEmpty()) {
                return ['error' => 'Your cart is empty.'];
            }

            // Lock the dishes so two customers cannot take the last portion at the same time
            $items = FoodItem::with('seller')->whereIn('id', $lines->pluck('food_item_id'))->lockForUpdate()->get()->keyBy('id');
            $ordered = FoodItem::portionsOrderedToday($items->keys());

            foreach ($lines as $line) {
                $item = $items[$line->food_item_id];

                if ($error = $this->cannotOrder($item, $user->id)) {
                    return ['error' => $error];
                }

                $remaining = max(0, $item->daily_limit - ($ordered[$item->id] ?? 0));

                if ($line->quantity > $remaining) {
                    return ['error' => "Only {$remaining} portion(s) of {$item->name} are left today. Update your cart."];
                }
            }

            // Delivery is possible only if every kitchen in the order delivers
            if ($validated['fulfilment'] === 'delivery') {
                $pickupOnly = $items->map(fn ($item) => $item->seller)->unique('id')->reject(fn ($seller) => $seller->offers_delivery);

                if ($pickupOnly->isNotEmpty()) {
                    return ['error' => $pickupOnly->pluck('kitchen_name')->join(', ', ' and ').' offers pickup only. Choose pickup, or remove those dishes.'];
                }
            }

            $orderIds = [];

            foreach ($lines->groupBy(fn ($line) => $items[$line->food_item_id]->food_seller_id) as $sellerId => $sellerLines) {
                $order = FoodOrder::create([
                    'user_id' => $user->id,
                    'food_seller_id' => $sellerId,
                    'order_date' => FoodOrder::today(),
                    'status' => 'placed',
                    'fulfilment' => $validated['fulfilment'],
                    'delivery_location' => $validated['fulfilment'] === 'delivery' ? $validated['delivery_location'] : null,
                    'note' => $validated['note'] ?? null,
                    'total' => 0,
                ]);

                $total = 0;

                foreach ($sellerLines as $line) {
                    $item = $items[$line->food_item_id];
                    $lineTotal = $item->price * $line->quantity;
                    $total += $lineTotal;

                    // The price is saved at the time of ordering
                    $order->items()->create([
                        'food_item_id' => $item->id,
                        'item_name' => $item->name,
                        'unit_price' => $item->price,
                        'quantity' => $line->quantity,
                        'line_total' => $lineTotal,
                    ]);
                }

                $order->update(['total' => $total]);
                $orderIds[] = $order->id;
            }

            FoodCartItem::where('user_id', $user->id)->delete();

            return ['orders' => $orderIds];
        });

        if (isset($result['error'])) {
            return back()->withErrors(['food' => $result['error']]);
        }

        return redirect()->route('food.orders');
    }

    private function cannotOrder(FoodItem $item, int $userId): ?string
    {
        if ((int) $item->seller->user_id === $userId) {
            return 'You cannot order your own food.';
        }

        if (! $item->isOnTodaysMenu()) {
            return "{$item->name} is not available today.";
        }

        if ($item->remainingToday() < 1) {
            return "{$item->name} is sold out for today.";
        }

        return null;
    }
}
