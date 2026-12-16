<?php

namespace App\Http\Controllers;

use App\Models\BorrowItem;
use App\Models\BorrowRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

// The catalog of borrowable items, and adding, editing and removing items
class BorrowItemController extends Controller
{
    public function index(Request $request)
    {
        BorrowRequest::markOverdue();

        $user = $request->user();
        $filters = $request->only(['search', 'category', 'owner', 'available']);

        // This student's open requests, so each card can show "Requested" or "Borrowed"
        $myOpen = BorrowRequest::where('user_id', $user->id)
            ->whereIn('status', BorrowRequest::OPEN_STATUSES)
            ->pluck('status', 'borrow_item_id');

        $items = BorrowItem::with('owner:id,name,department')
            ->when($filters['search'] ?? null, fn ($query, $search) => $query->where('name', 'like', "%{$search}%"))
            ->when($filters['category'] ?? null, fn ($query, $category) => $query->where('category', $category))
            ->when(in_array($filters['owner'] ?? null, ['university', 'student']), fn ($query) => $query->where('owner_type', $filters['owner']))
            ->when(($filters['available'] ?? null) === '1', fn ($query) => $query->where('available_quantity', '>', 0))
            ->orderBy('name')
            ->get()
            ->map(function (BorrowItem $item) use ($user, $myOpen) {
                // Admins are also students: they may borrow university items, but never their own item
                $isMine = $item->isOwnedBy($user);
                $myStatus = $myOpen[$item->id] ?? null;

                return [
                    'id' => $item->id,
                    'name' => $item->name,
                    'category' => $item->category,
                    'description' => $item->description,
                    'image_url' => $item->imageUrl(),
                    'owner_type' => $item->owner_type,
                    'owner_name' => $item->isUniversityItem() ? 'University' : $item->owner?->name,
                    'owner_department' => $item->isUniversityItem() ? null : $item->owner?->department,
                    'total_quantity' => $item->total_quantity,
                    'available_quantity' => $item->available_quantity,
                    'max_borrow_days' => $item->max_borrow_days,
                    'is_mine' => $isMine,
                    'can_manage' => $item->isManagedBy($user),
                    'my_status' => $myStatus,
                    'can_request' => ! $isMine && ! $myStatus && $item->available_quantity > 0,
                ];
            });

        return inertia('Borrow/Index', [
            'items' => $items,
            'filters' => $filters,
            'categories' => BorrowItem::CATEGORIES,
            'maxDaysLimit' => BorrowItem::MAX_BORROW_DAYS_LIMIT,
            'minUniversityDays' => BorrowItem::MIN_UNIVERSITY_DAYS,
            'today' => BorrowRequest::today(),
            'isAdmin' => $user->isAdmin(),
        ]);
    }

    // Admins list university items (many units), or their own item like any student.
    // Students list their own item (always one unit).
    public function store(Request $request)
    {
        $user = $request->user();
        $isUniversity = $user->isAdmin() && $request->input('owner_type', 'university') === 'university';
        $validated = $this->validateItem($request, $isUniversity);

        $quantity = $isUniversity ? (int) $validated['total_quantity'] : 1;

        BorrowItem::create([
            'user_id' => $user->id,
            'owner_type' => $isUniversity ? 'university' : 'student',
            'name' => $validated['name'],
            'category' => $validated['category'],
            'description' => $validated['description'] ?? null,
            'image_path' => $request->hasFile('image') ? $request->file('image')->store('borrow-items', 'public') : null,
            'total_quantity' => $quantity,
            'available_quantity' => $quantity,
            'max_borrow_days' => $validated['max_borrow_days'],
        ]);

        return back();
    }

    public function update(Request $request, BorrowItem $borrowItem)
    {
        abort_unless($borrowItem->isManagedBy($request->user()), 403);

        $isUniversity = $borrowItem->isUniversityItem();
        $validated = $this->validateItem($request, $isUniversity);

        $changes = [
            'name' => $validated['name'],
            'category' => $validated['category'],
            'description' => $validated['description'] ?? null,
            'max_borrow_days' => $validated['max_borrow_days'],
        ];

        // The total can change, but never below the units students have right now
        if ($isUniversity) {
            $newTotal = (int) $validated['total_quantity'];
            $out = $borrowItem->unitsOut();

            if ($newTotal < $out) {
                return back()->withErrors(['total_quantity' => "{$out} units are with students now, so the total cannot be less than {$out}."]);
            }

            $changes['total_quantity'] = $newTotal;
            $changes['available_quantity'] = $newTotal - $out;
        }

        if ($request->hasFile('image')) {
            if ($borrowItem->image_path) {
                Storage::disk('public')->delete($borrowItem->image_path);
            }
            $changes['image_path'] = $request->file('image')->store('borrow-items', 'public');
        }

        $borrowItem->update($changes);

        return back();
    }

    // An item cannot be removed while a unit is approved, borrowed or overdue
    public function destroy(Request $request, BorrowItem $borrowItem)
    {
        abort_unless($borrowItem->isManagedBy($request->user()), 403);

        if ($borrowItem->requests()->whereIn('status', BorrowRequest::UNIT_OUT_STATUSES)->exists()) {
            return back()->withErrors(['borrow' => "{$borrowItem->name} cannot be removed while it is approved or borrowed."]);
        }

        if ($borrowItem->image_path) {
            Storage::disk('public')->delete($borrowItem->image_path);
        }

        $borrowItem->delete();

        return back();
    }

    private function validateItem(Request $request, bool $withQuantity): array
    {
        return $request->validate([
            'name' => 'required|string|max:100',
            'category' => ['required', Rule::in(BorrowItem::CATEGORIES)],
            'description' => 'nullable|string|max:1000',
            'image' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
            // University items: at least a week. Student items: the owner decides (1 day or more).
            'max_borrow_days' => 'required|integer|min:'.($withQuantity ? BorrowItem::MIN_UNIVERSITY_DAYS : 1).'|max:'.BorrowItem::MAX_BORROW_DAYS_LIMIT,
            'total_quantity' => ($withQuantity ? 'required' : 'nullable').'|integer|min:1|max:100',
        ], [
            'image.max' => 'The image must be 2 MB or smaller.',
            'max_borrow_days.min' => $withQuantity ? 'University items must allow at least '.BorrowItem::MIN_UNIVERSITY_DAYS.' days.' : 'Allow at least 1 day.',
        ]);
    }
}
