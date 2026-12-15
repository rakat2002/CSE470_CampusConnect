<?php

namespace App\Http\Controllers;

use App\Models\Conversation;
use App\Models\LostFoundClaim;
use App\Models\LostFoundItem;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class LostFoundController extends Controller
{
    // Browse approved, unresolved reports
    public function index(Request $request): Response
    {
        $filters = $request->only(['search', 'type', 'category']);

        $items = LostFoundItem::query()
            ->where('status', 'approved')
            ->with('user:id,name,department')
            ->when($filters['search'] ?? null, function ($q, $search) {
                $q->where(function ($query) use ($search) {
                    $query->where('title', 'like', "%{$search}%")
                        ->orWhere('description', 'like', "%{$search}%")
                        ->orWhere('location', 'like', "%{$search}%");
                });
            })
            ->when($filters['type'] ?? null, fn ($q, $type) => $q->where('type', $type))
            ->when($filters['category'] ?? null, fn ($q, $category) => $q->where('category', $category))
            ->latest()
            ->get()
            ->map(fn (LostFoundItem $item) => [
                'id' => $item->id,
                'type' => $item->type,
                'title' => $item->title,
                'description' => $item->description,
                'category' => $item->category,
                'location' => $item->location,
                'event_date' => $item->event_date->format('Y-m-d'),
                'image_url' => $item->image ? Storage::url($item->image) : null,
                'student' => $item->user->name,
                'department' => $item->user->department,
                'is_mine' => $item->user()->is($request->user()),
                'posted' => $item->created_at->diffForHumans(),
            ]);

        return Inertia::render('LostFound/index', [
            'items' => $items,
            'filters' => $filters,
            'categories' => LostFoundItem::CATEGORIES,
        ]);
    }

    // Student's own reports and claims
    public function mine(Request $request): Response
    {
        $items = $request->user()
            ->lostFoundItems()
            ->with([
                'claims.claimant:id,name,department',
                'claims.conversation',
            ])
            ->latest()
            ->get();

        return Inertia::render('LostFound/mine', [
            'items' => $items,
        ]);
    }

    // Show report form
    public function create(): Response
    {
        return Inertia::render('LostFound/form', [
            'item' => null,
            'categories' => LostFoundItem::CATEGORIES,
        ]);
    }

    // Submit a new report: requires admin approval
    public function store(Request $request): RedirectResponse
    {
        $data = $this->validatedData($request);

        if ($request->hasFile('image')) {
            $data['image'] = $request->file('image')->store('lost-found', 'public');
        }

        $data['status'] = 'pending';
        $data['rejection_reason'] = null;

        $request->user()->lostFoundItems()->create($data);

        return redirect()->route('lost-found.mine');
    }

    // Edit own report
    public function edit(Request $request, LostFoundItem $item): Response
    {
        $this->ensureOwner($request, $item);

        abort_if($item->status === 'resolved', 403, 'Resolved reports cannot be edited.');

        return Inertia::render('LostFound/form', [
            'item' => $item,
            'categories' => LostFoundItem::CATEGORIES,
        ]);
    }

    // Updating a report sends it for admin approval again
    public function update(Request $request, LostFoundItem $item): RedirectResponse
    {
        $this->ensureOwner($request, $item);

        abort_if($item->status === 'resolved', 403, 'Resolved reports cannot be edited.');

        $data = $this->validatedData($request);
        unset($data['image']);

        if ($request->hasFile('image')) {
            if ($item->image) {
                Storage::disk('public')->delete($item->image);
            }

            $data['image'] = $request->file('image')->store('lost-found', 'public');
        }

        $data['status'] = 'pending';
        $data['rejection_reason'] = null;

        $item->update($data);

        return redirect()->route('lost-found.mine');
    }

    // Submit a claim and automatically create a private Inbox conversation
    public function submitClaim(Request $request, LostFoundItem $item): RedirectResponse
    {
        $data = $request->validate([
            'message' => ['required', 'string', 'max:1000'],
        ]);

        DB::transaction(function () use ($request, $item, $data) {
            $lockedItem = LostFoundItem::whereKey($item->id)
                ->lockForUpdate()
                ->firstOrFail();

            abort_unless(
                $lockedItem->status === 'approved' && $lockedItem->type === 'found',
                403,
                'You can only claim approved found items.'
            );

            abort_if(
                $lockedItem->user_id === $request->user()->id,
                403,
                'You cannot claim your own report.'
            );

            $existingClaim = $lockedItem->claims()
                ->where('claimant_id', $request->user()->id)
                ->whereIn('status', ['pending', 'accepted'])
                ->exists();

            if ($existingClaim) {
                throw ValidationException::withMessages([
                    'message' => 'You already have an active claim for this item.',
                ]);
            }

            $claim = $lockedItem->claims()->create([
                'claimant_id' => $request->user()->id,
                'message' => $data['message'],
                'status' => 'pending',
            ]);

            Conversation::create([
                'listing_id' => null,
                'lost_found_claim_id' => $claim->id,
                'buyer_id' => $request->user()->id,
                'seller_id' => $lockedItem->user_id,
            ]);
        });

        return back()->with(
            'success',
            'Claim submitted! You can now contact the finder through your Inbox.'
        );
    }

    // Finder accepts a claim
    public function acceptClaim(Request $request, LostFoundClaim $claim): RedirectResponse
    {
        abort_unless(
            $claim->item->user_id === $request->user()->id,
            403,
            'Only the finder can accept this claim.'
        );

        DB::transaction(function () use ($request, $claim) {
            $lockedClaim = LostFoundClaim::whereKey($claim->id)
                ->lockForUpdate()
                ->firstOrFail();

            $item = LostFoundItem::whereKey($lockedClaim->lost_found_item_id)
                ->lockForUpdate()
                ->firstOrFail();

            abort_unless($item->user_id === $request->user()->id, 403);
            abort_unless($lockedClaim->status === 'pending', 422);
            abort_unless(
                $item->type === 'found' && $item->status === 'approved',
                422
            );

            $lockedClaim->update([
                'status' => 'accepted',
                'rejection_reason' => null,
            ]);

            $item->update([
                'status' => 'resolved',
            ]);

            // Reject all other pending claims for this item
            $item->claims()
                ->where('id', '!=', $lockedClaim->id)
                ->where('status', 'pending')
                ->update([
                    'status' => 'rejected',
                    'rejection_reason' => 'Another claim was accepted.',
                ]);
        });

        return back()->with(
            'success',
            'Claim accepted. The item is now resolved.'
        );
    }

    // Finder rejects a claim
    public function rejectClaim(Request $request, LostFoundClaim $claim): RedirectResponse
    {
        abort_unless(
            $claim->item->user_id === $request->user()->id,
            403,
            'Only the finder can reject this claim.'
        );

        DB::transaction(function () use ($request, $claim) {
            $lockedClaim = LostFoundClaim::whereKey($claim->id)
                ->lockForUpdate()
                ->firstOrFail();

            $item = LostFoundItem::whereKey($lockedClaim->lost_found_item_id)
                ->lockForUpdate()
                ->firstOrFail();

            abort_unless($item->user_id === $request->user()->id, 403);
            abort_unless($lockedClaim->status === 'pending', 422);

            $lockedClaim->update([
                'status' => 'rejected',
                'rejection_reason' => 'The finder declined this claim.',
            ]);
        });

        return back()->with('success', 'Claim rejected.');
    }

    // Mark own report resolved
    public function resolve(Request $request, LostFoundItem $item): RedirectResponse
    {
        $this->ensureOwner($request, $item);

        abort_unless(
            $item->status === 'approved',
            403,
            'Only approved reports can be resolved.'
        );

        if ($item->type === 'found') {
            abort_unless(
                $item->claims()->where('status', 'accepted')->exists(),
                403,
                'The finder must accept a claim before resolving a found item.'
            );
        }

        $item->update(['status' => 'resolved']);

        return redirect()->route('lost-found.mine');
    }

    // Delete own report
    public function destroy(Request $request, LostFoundItem $item): RedirectResponse
    {
        $this->ensureOwner($request, $item);

        if ($item->image) {
            Storage::disk('public')->delete($item->image);
        }

        $item->delete();

        return redirect()->route('lost-found.mine');
    }

    // Shared validation
    private function validatedData(Request $request): array
    {
        return $request->validate([
            'type' => ['required', Rule::in(['lost', 'found'])],
            'title' => ['required', 'string', 'max:100'],
            'description' => ['required', 'string', 'max:1000'],
            'category' => ['required', Rule::in(LostFoundItem::CATEGORIES)],
            'location' => ['required', 'string', 'max:255'],
            'event_date' => ['required', 'date', 'before_or_equal:today'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);
    }

    // Students can only manage their own reports
    private function ensureOwner(Request $request, LostFoundItem $item): void
    {
        abort_unless(
            $item->user()->is($request->user()),
            403,
            'You can only manage your own reports.'
        );
    }
}
