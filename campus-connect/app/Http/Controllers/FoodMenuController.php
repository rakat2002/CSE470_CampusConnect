<?php

namespace App\Http\Controllers;

use App\Models\FoodCartItem;
use App\Models\FoodItem;
use App\Models\FoodReview;
use App\Models\FoodSeller;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

// Customer side: browse the menu, see the cart, and open a seller's page
class FoodMenuController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $filters = $request->only(['search', 'category', 'seller', 'max_price', 'all_days']);
        $todayOnly = ($filters['all_days'] ?? null) !== '1';

        $items = FoodItem::with('seller')
            ->where('is_hidden', false)
            ->whereHas('seller', fn ($query) => $query->where('status', 'active'))
            ->when($filters['search'] ?? null, fn ($query, $search) => $query->where(function ($inner) use ($search) {
                $inner->where('name', 'like', "%{$search}%")
                    ->orWhereHas('seller', fn ($seller) => $seller->where('kitchen_name', 'like', "%{$search}%"));
            }))
            ->when($filters['category'] ?? null, fn ($query, $category) => $query->where('category', $category))
            ->when($filters['seller'] ?? null, fn ($query, $seller) => $query->where('food_seller_id', $seller))
            ->when((int) ($filters['max_price'] ?? 0) > 0, fn ($query) => $query->where('price', '<=', (int) $filters['max_price']))
            ->orderBy('name')
            ->get();

        // Today's menu: only dishes the seller switched on for today
        if ($todayOnly) {
            $items = $items->filter(fn (FoodItem $item) => $item->isOnTodaysMenu())->values();
        }

        $sellers = FoodSeller::where('status', 'active')->orderBy('kitchen_name')->get();

        return inertia('Food/Index', [
            'items' => self::dishCards($items, $user->id),
            'cart' => self::cart($user->id),
            'filters' => $filters,
            'categories' => FoodItem::CATEGORIES,
            'sellers' => $sellers->map(fn (FoodSeller $seller) => ['id' => $seller->id, 'name' => $seller->kitchen_name]),
            'ratings' => self::ratings($sellers->pluck('id')),
            'isAdmin' => $user->isAdmin(),
        ]);
    }

    // A seller's public page: kitchen details, rating, reviews and dishes
    public function seller(Request $request, FoodSeller $foodSeller)
    {
        $user = $request->user();
        $isAdmin = $user->isAdmin();
        $isOwner = (int) $foodSeller->user_id === (int) $user->id;

        abort_if(! $foodSeller->isActive() && ! $isAdmin && ! $isOwner, 404);

        $items = $foodSeller->items()->with('seller')->where('is_hidden', false)->orderBy('name')->get();

        $reviews = $foodSeller->reviews()->with('author:id,name')->latest()->take(20)->get()->map(fn ($review) => [
            'id' => $review->id,
            'rating' => $review->rating,
            'comment' => $review->comment,
            'author' => $review->author?->name,
            'created_at' => $review->created_at,
        ]);

        return inertia('Food/Seller', [
            'seller' => [
                'id' => $foodSeller->id,
                'kitchen_name' => $foodSeller->kitchen_name,
                'pickup_location' => $foodSeller->pickup_location,
                'offers_delivery' => $foodSeller->offers_delivery,
                'description' => $foodSeller->description,
                'status' => $foodSeller->status,
                'rating' => $foodSeller->ratingSummary(),
                'is_owner' => $isOwner,
            ],
            'items' => self::dishCards($items, $user->id),
            'reviews' => $reviews,
            'cart' => self::cart($user->id),
            'isAdmin' => $isAdmin,
        ]);
    }

    // Dish data for the cards, with today's remaining portions
    public static function dishCards(Collection $items, int $userId): Collection
    {
        $ordered = FoodItem::portionsOrderedToday($items->pluck('id'));

        return $items->map(function (FoodItem $item) use ($ordered, $userId) {
            $remaining = max(0, $item->daily_limit - ($ordered[$item->id] ?? 0));
            $onMenu = $item->isOnTodaysMenu();
            $isMine = (int) $item->seller->user_id === $userId;

            return [
                'id' => $item->id,
                'name' => $item->name,
                'description' => $item->description,
                'price' => $item->price,
                'category' => $item->category,
                'image_url' => $item->imageUrl(),
                'days' => collect($item->available_days)->map(fn ($day) => FoodItem::DAY_NAMES[(int) $day] ?? null)->filter()->values(),
                'seller_id' => $item->food_seller_id,
                'seller_name' => $item->seller->kitchen_name,
                'offers_delivery' => $item->seller->offers_delivery,
                'on_menu_today' => $onMenu,
                'remaining' => $remaining,
                'sold_out' => $onMenu && $remaining === 0,
                'is_mine' => $isMine,
                'can_order' => $onMenu && $remaining > 0 && ! $isMine,
            ];
        });
    }

    // The cart grouped by seller, because checkout makes one order per seller
    public static function cart(int $userId): array
    {
        $lines = FoodCartItem::with('item.seller')->where('user_id', $userId)->get()->filter(fn ($line) => $line->item);
        $ordered = FoodItem::portionsOrderedToday($lines->pluck('food_item_id'));

        $groups = $lines->groupBy(fn ($line) => $line->item->food_seller_id)->map(function ($sellerLines) use ($ordered) {
            $seller = $sellerLines->first()->item->seller;

            $rows = $sellerLines->map(function (FoodCartItem $line) use ($ordered) {
                $item = $line->item;
                $remaining = max(0, $item->daily_limit - ($ordered[$item->id] ?? 0));
                $problem = match (true) {
                    ! $item->isOnTodaysMenu() => 'Not on today\'s menu',
                    $remaining === 0 => 'Sold out',
                    $line->quantity > $remaining => "Only {$remaining} left",
                    default => null,
                };

                return [
                    'id' => $line->id,
                    'item_id' => $item->id,
                    'name' => $item->name,
                    'image_url' => $item->imageUrl(),
                    'category' => $item->category,
                    'price' => $item->price,
                    'quantity' => $line->quantity,
                    'line_total' => $item->price * $line->quantity,
                    'remaining' => $remaining,
                    'problem' => $problem,
                ];
            })->values();

            return [
                'seller_id' => $seller->id,
                'seller_name' => $seller->kitchen_name,
                'pickup_location' => $seller->pickup_location,
                'offers_delivery' => $seller->offers_delivery,
                'lines' => $rows,
                'subtotal' => $rows->sum('line_total'),
            ];
        })->values();

        return [
            'groups' => $groups,
            'count' => $lines->sum('quantity'),
            'total' => $groups->sum('subtotal'),
        ];
    }

    private static function ratings(Collection $sellerIds): array
    {
        return FoodReview::whereIn('food_seller_id', $sellerIds)
            ->groupBy('food_seller_id')
            ->selectRaw('food_seller_id, AVG(rating) as average, COUNT(*) as total')
            ->get()
            ->mapWithKeys(fn ($row) => [$row->food_seller_id => ['average' => round((float) $row->average, 1), 'count' => (int) $row->total]])
            ->all();
    }
}
