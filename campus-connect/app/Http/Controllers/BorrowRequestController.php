<?php

namespace App\Http\Controllers;

use App\Models\BorrowItem;
use App\Models\BorrowRequest;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

// Borrowing lifecycle: Requested -> Approved -> Borrowed -> Returned
// Other outcomes: Rejected, Cancelled (by the borrower before pickup), Overdue
class BorrowRequestController extends Controller
{
    // A student asks to borrow one unit
    public function store(Request $request, BorrowItem $borrowItem)
    {
        $user = $request->user();
        $today = BorrowRequest::today();

        $validated = $request->validate([
            'start_date' => "required|date|after_or_equal:{$today}",
            'return_date' => 'required|date|after_or_equal:start_date',
            'message' => 'nullable|string|max:300',
        ], [
            'start_date.after_or_equal' => 'The start date cannot be in the past.',
            'return_date.after_or_equal' => 'The return date must be on or after the start date.',
        ]);

        if ($borrowItem->isOwnedBy($user)) {
            return back()->withErrors(['borrow' => 'You cannot borrow your own item.']);
        }

        if ($borrowItem->available_quantity < 1) {
            return back()->withErrors(['borrow' => "{$borrowItem->name} has no units available right now."]);
        }

        $start = CarbonImmutable::parse($validated['start_date']);
        $latestReturn = $start->addDays($borrowItem->max_borrow_days);

        if (CarbonImmutable::parse($validated['return_date'])->greaterThan($latestReturn)) {
            return back()->withErrors([
                'return_date' => "This item can be borrowed for at most {$borrowItem->max_borrow_days} days, so return it by {$latestReturn->toDateString()}.",
            ]);
        }

        $alreadyOpen = BorrowRequest::where('borrow_item_id', $borrowItem->id)
            ->where('user_id', $user->id)
            ->whereIn('status', BorrowRequest::OPEN_STATUSES)
            ->exists();

        if ($alreadyOpen) {
            return back()->withErrors(['borrow' => "You already have an open request for {$borrowItem->name}."]);
        }

        BorrowRequest::create([
            'borrow_item_id' => $borrowItem->id,
            'user_id' => $user->id,
            'start_date' => $validated['start_date'],
            'return_date' => $validated['return_date'],
            'message' => $validated['message'] ?? null,
            'status' => 'requested',
        ]);

        return redirect()->route('borrow.my');
    }

    // The borrower's status and history
    public function mine(Request $request)
    {
        BorrowRequest::markOverdue();

        $requests = BorrowRequest::with('item.owner:id,name,email,phone,department')
            ->where('user_id', $request->user()->id)
            ->orderByRaw("case status when 'overdue' then 0 when 'borrowed' then 1 when 'approved' then 2 when 'requested' then 3 else 4 end")
            ->latest()
            ->get()
            ->map(function (BorrowRequest $borrow) {
                $item = $borrow->item;
                // Contact details are shared only after approval
                $showContact = $item && ! $item->isUniversityItem() && in_array($borrow->status, BorrowRequest::UNIT_OUT_STATUSES);

                return $this->requestData($borrow) + [
                    'item_name' => $item?->name,
                    'item_category' => $item?->category,
                    'item_image' => $item?->imageUrl(),
                    'owner_type' => $item?->owner_type,
                    'owner_name' => $item?->isUniversityItem() ? 'University' : $item?->owner?->name,
                    'owner_contact' => $showContact ? ['email' => $item->owner->email, 'phone' => $item->owner->phone] : null,
                ];
            });

        return inertia('Borrow/Mine', [
            'requests' => $requests,
        ]);
    }

    // The lending desk: requests for items this user approves
    public function desk(Request $request)
    {
        BorrowRequest::markOverdue();

        $user = $request->user();
        $isAdmin = $user->isAdmin();

        // Everyone manages their own items. Admins also manage all university items.
        $items = BorrowItem::query()
            ->where(function ($query) use ($user, $isAdmin) {
                $query->where(fn ($q) => $q->where('owner_type', 'student')->where('user_id', $user->id))
                    ->when($isAdmin, fn ($q) => $q->orWhere('owner_type', 'university'));
            })
            ->orderBy('owner_type', 'desc')
            ->orderBy('name')
            ->get();

        $requests = BorrowRequest::with(['item', 'borrower:id,name,student_id,department,email,phone'])
            ->whereIn('borrow_item_id', $items->pluck('id'))
            ->orderByRaw("case status when 'overdue' then 0 when 'requested' then 1 when 'approved' then 2 when 'borrowed' then 3 else 4 end")
            ->orderBy('start_date')
            ->get()
            ->map(function (BorrowRequest $borrow) use ($user) {
                $showContact = in_array($borrow->status, BorrowRequest::UNIT_OUT_STATUSES);

                return $this->requestData($borrow) + [
                    'item_id' => $borrow->borrow_item_id,
                    'item_name' => $borrow->item->name,
                    'item_available' => $borrow->item->available_quantity,
                    'borrower_name' => $borrow->borrower->name,
                    'borrower_student_id' => $borrow->borrower->student_id,
                    'borrower_department' => $borrow->borrower->department,
                    'borrower_contact' => $showContact ? ['email' => $borrow->borrower->email, 'phone' => $borrow->borrower->phone] : null,
                    // An admin's own request for a university item: another admin must handle it
                    'is_own_request' => (int) $borrow->user_id === (int) $user->id,
                ];
            });

        return inertia('Borrow/Desk', [
            'items' => $items->map(fn (BorrowItem $item) => [
                'id' => $item->id,
                'name' => $item->name,
                'category' => $item->category,
                'description' => $item->description,
                'image_url' => $item->imageUrl(),
                'owner_type' => $item->owner_type,
                'total_quantity' => $item->total_quantity,
                'available_quantity' => $item->available_quantity,
                'max_borrow_days' => $item->max_borrow_days,
            ]),
            'requests' => $requests,
            'categories' => BorrowItem::CATEGORIES,
            'maxDaysLimit' => BorrowItem::MAX_BORROW_DAYS_LIMIT,
            'minUniversityDays' => BorrowItem::MIN_UNIVERSITY_DAYS,
            'isAdmin' => $isAdmin,
        ]);
    }

    // The borrower can cancel before pickup. An approved unit goes back on the shelf.
    public function cancel(Request $request, BorrowRequest $borrowRequest)
    {
        abort_unless((int) $borrowRequest->user_id === (int) $request->user()->id, 403);

        if (! in_array($borrowRequest->status, ['requested', 'approved'])) {
            return back()->withErrors(['borrow' => 'Only a request that has not been picked up can be cancelled.']);
        }

        DB::transaction(function () use ($borrowRequest) {
            if ($borrowRequest->status === 'approved') {
                BorrowItem::whereKey($borrowRequest->borrow_item_id)->increment('available_quantity');
            }

            $borrowRequest->update(['status' => 'cancelled']);
        });

        return back();
    }

    // Approving takes one unit off the shelf
    public function approve(Request $request, BorrowRequest $borrowRequest)
    {
        if ($denied = $this->approverError($request, $borrowRequest)) {
            return $denied;
        }

        $note = $request->validate(['note' => 'nullable|string|max:300'])['note'] ?? null;

        // Lock the request and the item, so two approvals cannot take the same unit
        $error = DB::transaction(function () use ($borrowRequest, $note) {
            $borrowRequest = BorrowRequest::lockForUpdate()->findOrFail($borrowRequest->id);

            if ($borrowRequest->status !== 'requested') {
                return 'Only a new request can be approved.';
            }

            $item = BorrowItem::whereKey($borrowRequest->borrow_item_id)->lockForUpdate()->first();

            if ($item->available_quantity < 1) {
                return "No units of {$item->name} are left. Wait for a return, or reject this request.";
            }

            $item->decrement('available_quantity');
            $borrowRequest->update([
                'status' => 'approved',
                'approver_note' => $note,
                'decided_at' => now(),
            ]);

            return null;
        });

        return $error ? back()->withErrors(['borrow' => $error]) : back();
    }

    public function reject(Request $request, BorrowRequest $borrowRequest)
    {
        if ($denied = $this->approverError($request, $borrowRequest)) {
            return $denied;
        }

        if ($borrowRequest->status !== 'requested') {
            return back()->withErrors(['borrow' => 'Only a new request can be rejected.']);
        }

        $note = $request->validate(['note' => 'nullable|string|max:300'])['note'] ?? null;

        $borrowRequest->update([
            'status' => 'rejected',
            'approver_note' => $note,
            'decided_at' => now(),
        ]);

        return back();
    }

    // At pickup
    public function markBorrowed(Request $request, BorrowRequest $borrowRequest)
    {
        if ($denied = $this->approverError($request, $borrowRequest)) {
            return $denied;
        }

        if ($borrowRequest->status !== 'approved') {
            return back()->withErrors(['borrow' => 'Only an approved request can be marked as borrowed.']);
        }

        $borrowRequest->update([
            'status' => 'borrowed',
            'borrowed_at' => now(),
        ]);

        // Picked up after the return date already passed
        BorrowRequest::markOverdue();

        return back();
    }

    // At return the unit goes back on the shelf
    public function markReturned(Request $request, BorrowRequest $borrowRequest)
    {
        if ($denied = $this->approverError($request, $borrowRequest)) {
            return $denied;
        }

        if (! in_array($borrowRequest->status, ['borrowed', 'overdue'])) {
            return back()->withErrors(['borrow' => 'Only a borrowed or overdue item can be marked as returned.']);
        }

        DB::transaction(function () use ($borrowRequest) {
            BorrowItem::whereKey($borrowRequest->borrow_item_id)->increment('available_quantity');
            $borrowRequest->update([
                'status' => 'returned',
                'returned_at' => now(),
            ]);
        });

        return back();
    }

    // Only the approver may act, and never on their own request (an admin borrowing a university item)
    private function approverError(Request $request, BorrowRequest $borrowRequest)
    {
        abort_unless($borrowRequest->item->isManagedBy($request->user()), 403);

        if ((int) $borrowRequest->user_id === (int) $request->user()->id) {
            return back()->withErrors(['borrow' => 'This is your own request. Another admin must handle it.']);
        }

        return null;
    }

    private function requestData(BorrowRequest $borrow): array
    {
        return [
            'id' => $borrow->id,
            'status' => $borrow->status,
            'start_date' => $borrow->start_date->toDateString(),
            'return_date' => $borrow->return_date->toDateString(),
            'days_left' => in_array($borrow->status, ['borrowed', 'overdue']) ? $borrow->daysUntilReturn() : null,
            'message' => $borrow->message,
            'approver_note' => $borrow->approver_note,
            'created_at' => $borrow->created_at,
        ];
    }
}
