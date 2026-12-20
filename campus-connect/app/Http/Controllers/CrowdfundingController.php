<?php

namespace App\Http\Controllers;

use App\Models\Club;
use App\Models\CrowdfundingCampaign;
use App\Models\CrowdfundingDonation;
use App\Models\CrowdfundingUpdate;
use App\Models\User;
use App\Notifications\CrowdfundingNotification;
use App\Services\SimplePdfService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class CrowdfundingController extends Controller
{
    public const DEMO_BKASH_RECIPIENT = '01700-000000';

    public function index(Request $request)
    {
        $user = $request->user();
        $search = trim((string) $request->query('search', ''));
        $category = trim((string) $request->query('category', ''));
        $statusFilter = trim((string) $request->query('status', 'active'));

        $query = CrowdfundingCampaign::with(['user:id,name,department,student_id', 'club:id,name,code'])
            ->withCount(['verifiedDonations as donors_count' => function ($q) {
                $q->select(DB::raw('count(distinct user_id)'));
            }])
            ->where('status', 'approved')
            ->where('is_hidden', false);

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhere('beneficiary_info', 'like', "%{$search}%");
            });
        }

        if ($category !== '' && $category !== 'All') {
            $query->where('category', $category);
        }

        if ($statusFilter === 'active') {
            $query->whereDate('deadline', '>=', now()->toDateString());
        } elseif ($statusFilter === 'ended') {
            $query->whereDate('deadline', '<', now()->toDateString());
        } elseif ($statusFilter === 'funded') {
            $query->whereColumn('raised_amount', '>=', 'target_amount');
        }

        $campaigns = $query->latest()->get()->map(fn (CrowdfundingCampaign $c) => $this->formatCampaign($c));

        $myCampaigns = CrowdfundingCampaign::with(['club:id,name,code'])
            ->where('user_id', $user->id)
            ->latest()
            ->get()
            ->map(fn (CrowdfundingCampaign $c) => $this->formatCampaign($c));

        $stats = [
            'active_campaigns' => CrowdfundingCampaign::where('status', 'approved')
                ->where('is_hidden', false)
                ->whereDate('deadline', '>=', now()->toDateString())
                ->count(),
            'total_raised' => (float) CrowdfundingDonation::whereIn('status', ['successful', 'verified'])->sum('amount'),
            'total_donors' => (int) CrowdfundingDonation::whereIn('status', ['successful', 'verified'])->distinct('user_id')->count('user_id'),
        ];

        $representedClubs = Club::where('representative_id', $user->id)->where('is_active', true)->get();

        return Inertia::render('Crowdfunding/Index', [
            'campaigns' => $campaigns,
            'myCampaigns' => $myCampaigns,
            'categories' => CrowdfundingCampaign::CATEGORIES,
            'filters' => [
                'search' => $search,
                'category' => $category ?: 'All',
                'status' => $statusFilter,
            ],
            'stats' => $stats,
            'isClubRep' => $representedClubs->isNotEmpty(),
            'isAdmin' => $user->role === 'admin',
        ]);
    }

    public function create(Request $request)
    {
        $user = $request->user();
        $representedClubs = Club::where('representative_id', $user->id)->where('is_active', true)->get(['id', 'name', 'code']);

        return Inertia::render('Crowdfunding/Create', [
            'categories' => CrowdfundingCampaign::CATEGORIES,
            'representedClubs' => $representedClubs,
        ]);
    }

    public function store(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'title' => 'required|string|max:160',
            'description' => 'required|string|min:20|max:5000',
            'category' => ['required', Rule::in(CrowdfundingCampaign::CATEGORIES)],
            'beneficiary_info' => 'required|string|max:1000',
            'target_amount' => 'required|numeric|min:100|max:50000000',
            'deadline' => 'required|date|after_or_equal:today',
            'club_id' => 'nullable|integer|exists:clubs,id',
            'cover_image' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:4096',
        ]);

        // Ensure user can only submit on behalf of a club they actually represent (or if admin)
        $clubId = null;
        if (! empty($validated['club_id'])) {
            $club = Club::findOrFail($validated['club_id']);
            abort_if((int) $club->representative_id !== (int) $user->id && $user->role !== 'admin', 403, 'You are not the assigned representative for this club.');
            $clubId = $club->id;
        }

        $imagePath = null;
        if ($request->hasFile('cover_image')) {
            $imagePath = $request->file('cover_image')->store('crowdfunding', 'public');
        }

        CrowdfundingCampaign::create([
            'user_id' => $user->id,
            'club_id' => $clubId,
            'title' => $validated['title'],
            'description' => $validated['description'],
            'category' => $validated['category'],
            'beneficiary_info' => $validated['beneficiary_info'],
            'target_amount' => $validated['target_amount'],
            'raised_amount' => 0,
            'deadline' => $validated['deadline'],
            'cover_image' => $imagePath,
            'status' => 'pending',
        ]);

        return redirect()->route('crowdfunding.index')
            ->with('success', 'Your campaign has been submitted and is pending Admin approval before publication.');
    }

    public function show(Request $request, CrowdfundingCampaign $campaign)
    {
        $user = $request->user();
        $isOwner = (int) $campaign->user_id === (int) $user->id;
        $isClubRepForCampaign = $campaign->club_id && Club::where('id', $campaign->club_id)->where('representative_id', $user->id)->exists();
        $isAdmin = $user->role === 'admin';

        // Unapproved/hidden campaigns only visible to owner, club rep, or admin
        if (($campaign->status !== 'approved' || $campaign->is_hidden) && ! $isOwner && ! $isClubRepForCampaign && ! $isAdmin) {
            abort(404);
        }

        $campaign->load(['user:id,name,department,student_id', 'club:id,name,code', 'updates.user:id,name']);
        $campaign->loadCount(['verifiedDonations as donors_count' => function ($q) {
            $q->select(DB::raw('count(distinct user_id)'));
        }]);

        $recentDonors = $campaign->verifiedDonations()
            ->with('user:id,name,department')
            ->latest('verified_at')
            ->limit(15)
            ->get()
            ->map(fn (CrowdfundingDonation $d) => [
                'id' => $d->id,
                'donor_name' => $d->donor_name ?? $d->user?->name ?? 'Campus Member',
                'department' => $d->user?->department ?? '',
                'amount' => (float) $d->amount,
                'note' => $d->donor_note,
                'payment_method' => $d->payment_method ?? 'bKash',
                'verified_at' => $d->verified_at?->toDateTimeString(),
            ]);

        return Inertia::render('Crowdfunding/Show', [
            'campaign' => $this->formatCampaign($campaign),
            'updates' => $campaign->updates->map(fn (CrowdfundingUpdate $u) => [
                'id' => $u->id,
                'title' => $u->title,
                'body' => $u->body,
                'author' => $u->user?->name ?? 'Organizer',
                'created_at' => $u->created_at?->diffForHumans(),
            ]),
            'recentDonors' => $recentDonors,
            'canManage' => $isOwner || $isClubRepForCampaign || $isAdmin,
            'canDonate' => $campaign->status === 'approved' && ! $campaign->is_hidden && ! $campaign->isExpired(),
            'demoRecipientNumber' => self::DEMO_BKASH_RECIPIENT,
            'userPhone' => $user->phone ?? '',
        ]);
    }

    public function storeUpdate(Request $request, CrowdfundingCampaign $campaign)
    {
        $user = $request->user();
        $isOwner = (int) $campaign->user_id === (int) $user->id;
        $isClubRepForCampaign = $campaign->club_id && Club::where('id', $campaign->club_id)->where('representative_id', $user->id)->exists();
        abort_if(! $isOwner && ! $isClubRepForCampaign && $user->role !== 'admin', 403);

        $validated = $request->validate([
            'title' => 'required|string|max:160',
            'body' => 'required|string|min:10|max:2000',
        ]);

        CrowdfundingUpdate::create([
            'campaign_id' => $campaign->id,
            'user_id' => $user->id,
            'title' => $validated['title'],
            'body' => $validated['body'],
        ]);

        // Notify unique successful donors
        $donorIds = $campaign->verifiedDonations()->distinct()->pluck('user_id');
        User::whereIn('id', $donorIds)->get()->each(function (User $donor) use ($campaign, $validated) {
            $donor->notify(new CrowdfundingNotification(
                "Campaign Update: {$campaign->title}",
                $validated['title'],
                "/crowdfunding/{$campaign->id}",
                'update'
            ));
        });

        return back()->with('success', 'Campaign update published.');
    }

    /**
     * Process a simulated bKash demo donation on the backend.
     * Creates a pending record, validates inputs & uniqueness, and transitions status to successful or failed.
     */
    public function initiateDonation(Request $request, CrowdfundingCampaign $campaign)
    {
        if ($campaign->status !== 'approved' || $campaign->is_hidden) {
            return $this->donationError($request, ['amount' => 'This campaign is not accepting donations.']);
        }

        if ($campaign->isExpired()) {
            return $this->donationError($request, ['amount' => 'This campaign deadline has passed and donations are closed.']);
        }

        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:10', 'max:1000000'],
            'donor_note' => ['nullable', 'string', 'max:250'],
            'payment_method' => ['required', Rule::in(['bkash'])],
            'donor_phone' => ['required', 'string', 'regex:/^01[3-9]\d{8}$/'],
            'transaction_id' => [
                'required',
                'string',
                'min:6',
                'max:40',
                'regex:/^[A-Za-z0-9_-]+$/',
                Rule::unique('crowdfunding_donations', 'transaction_id'),
            ],
            'simulate_outcome' => ['nullable', Rule::in(['success', 'failed'])],
        ], [
            'donor_phone.regex' => 'Enter a valid 11-digit Bangladeshi mobile number (e.g. 01712345678).',
            'transaction_id.regex' => 'Transaction ID may only contain letters, numbers, hyphens, or underscores.',
            'transaction_id.unique' => 'This Transaction ID has already been used. Please enter a unique ID.',
        ]);

        $user = $request->user();
        $tranId = strtoupper(trim($validated['transaction_id']));
        $outcome = ($validated['simulate_outcome'] ?? 'success') === 'failed' || str_starts_with($tranId, 'FAIL')
            ? 'failed'
            : 'successful';

        $donation = DB::transaction(function () use ($campaign, $user, $validated, $tranId, $outcome) {
            // Step 1: Create record in pending state
            $record = CrowdfundingDonation::create([
                'campaign_id' => $campaign->id,
                'user_id' => $user->id,
                'donor_name' => $user->name,
                'donor_phone' => $validated['donor_phone'],
                'amount' => $validated['amount'],
                'transaction_id' => $tranId,
                'payment_gateway' => 'bkash_demo',
                'payment_method' => 'bKash',
                'status' => 'pending',
                'card_type' => 'bKash',
                'donor_note' => $validated['donor_note'] ?? null,
                'gateway_response' => [
                    'mode' => 'demo_simulation',
                    'recipient' => self::DEMO_BKASH_RECIPIENT,
                    'initiated_at' => now()->toIso8601String(),
                ],
            ]);

            // Step 2: Backend payment simulation decision
            if ($outcome === 'failed') {
                $record->update([
                    'status' => 'failed',
                    'gateway_response' => [
                        'mode' => 'demo_simulation',
                        'recipient' => self::DEMO_BKASH_RECIPIENT,
                        'result' => 'failed',
                        'reason' => 'bKash payment could not be completed.',
                        'processed_at' => now()->toIso8601String(),
                    ],
                ]);

                return $record->fresh();
            }

            $receiptRef = 'BK-RCPT-'.now()->format('Ymd').'-'.strtoupper(Str::random(6));

            $record->update([
                'status' => 'successful',
                'receipt_reference' => $receiptRef,
                'verified_at' => now(),
                'gateway_response' => [
                    'mode' => 'demo_simulation',
                    'recipient' => self::DEMO_BKASH_RECIPIENT,
                    'result' => 'successful',
                    'receipt_reference' => $receiptRef,
                    'processed_at' => now()->toIso8601String(),
                ],
            ]);

            $campaign->recalculateRaisedAmount();

            return $record->fresh();
        });

        $campaign->refresh();
        $campaign->loadCount(['verifiedDonations as donors_count' => function ($q) {
            $q->select(DB::raw('count(distinct user_id)'));
        }]);

        if ($request->wantsJson()) {
            return response()->json([
                'status' => $donation->status,
                'message' => $donation->status === 'successful'
                    ? "bKash donation successful! Receipt {$donation->receipt_reference} generated."
                    : 'bKash payment failed. No amount was added to the campaign.',
                'donation' => [
                    'id' => $donation->id,
                    'donor_name' => $donation->donor_name,
                    'donor_phone' => $donation->donor_phone,
                    'amount' => (float) $donation->amount,
                    'transaction_id' => $donation->transaction_id,
                    'receipt_reference' => $donation->receipt_reference,
                    'payment_method' => $donation->payment_method,
                    'donor_note' => $donation->donor_note,
                    'status' => $donation->status,
                    'receipt_url' => $donation->status === 'successful'
                        ? route('crowdfunding.receipt', $donation->id)
                        : null,
                    'timestamp' => ($donation->verified_at ?? $donation->created_at)?->format('M d, Y h:i A'),
                ],
                'campaign' => [
                    'raised_amount' => (float) $campaign->raised_amount,
                    'progress_percent' => $campaign->progressPercent(),
                    'donors_count' => (int) ($campaign->donors_count ?? 0),
                ],
            ], $donation->status === 'successful' ? 200 : 422);
        }

        if ($donation->status === 'failed') {
            return back()->withErrors(['amount' => 'bKash payment failed. No amount was added to the campaign.']);
        }

        return redirect()->route('crowdfunding.history')
            ->with('success', "bKash donation successful! Receipt {$donation->receipt_reference} generated.");
    }

    private function donationError(Request $request, array $errors)
    {
        if ($request->wantsJson()) {
            return response()->json([
                'message' => reset($errors),
                'errors' => $errors,
            ], 422);
        }

        return back()->withErrors($errors);
    }

    public function history(Request $request)
    {
        $donations = CrowdfundingDonation::with('campaign:id,title,category,status')
            ->where('user_id', $request->user()->id)
            ->latest()
            ->get()
            ->map(fn (CrowdfundingDonation $d) => [
                'id' => $d->id,
                'campaign_id' => $d->campaign_id,
                'campaign_title' => $d->campaign?->title ?? 'Deleted Campaign',
                'campaign_category' => $d->campaign?->category ?? '',
                'donor_name' => $d->donor_name ?? $request->user()->name,
                'donor_phone' => $d->donor_phone,
                'amount' => (float) $d->amount,
                'transaction_id' => $d->transaction_id,
                'receipt_reference' => $d->receipt_reference,
                'payment_method' => $d->payment_method ?? 'bKash',
                'donor_note' => $d->donor_note,
                'status' => $d->status,
                'payment_date' => ($d->verified_at ?? $d->created_at)?->format('M d, Y h:i A'),
                'can_download_receipt' => in_array($d->status, ['successful', 'verified'], true),
            ]);

        $totalContributed = $donations
            ->whereIn('status', ['successful', 'verified'])
            ->sum('amount');

        return Inertia::render('Crowdfunding/History', [
            'donations' => $donations->values(),
            'totalContributed' => round((float) $totalContributed, 2),
        ]);
    }

    public function downloadReceipt(Request $request, CrowdfundingDonation $donation)
    {
        abort_if((int) $donation->user_id !== (int) $request->user()->id && $request->user()->role !== 'admin', 403);
        abort_if(! in_array($donation->status, ['successful', 'verified'], true), 404, 'Receipt is available only for successful donations.');

        $donation->load(['campaign.user', 'campaign.club', 'user']);

        $organizer = $donation->campaign?->club?->name
            ?? $donation->campaign?->user?->name
            ?? 'CampusConnect Organizer';

        $pdf = SimplePdfService::donationReceipt([
            'receipt_reference' => $donation->receipt_reference ?? $donation->transaction_id,
            'transaction_id' => $donation->transaction_id,
            'payment_date' => ($donation->verified_at ?? $donation->created_at)?->format('Y-m-d H:i'),
            'campaign_title' => $donation->campaign?->title ?? 'Campaign',
            'organizer' => $organizer,
            'donor_name' => $donation->donor_name ?? $donation->user?->name ?? 'Donor',
            'student_id' => $donation->user?->student_id ?? 'N/A',
            'gateway' => 'bKash',
            'card_type' => $donation->payment_method ?? 'bKash',
            'amount' => (float) $donation->amount,
        ]);

        return response($pdf, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="receipt-'.$donation->transaction_id.'.pdf"',
        ]);
    }

    // --- Admin Routes ---

    public function adminIndex(Request $request)
    {
        $campaigns = CrowdfundingCampaign::with(['user:id,name,student_id,department', 'club:id,name,code'])
            ->withCount(['verifiedDonations as donors_count' => function ($q) {
                $q->select(DB::raw('count(distinct user_id)'));
            }])
            ->latest()
            ->get()
            ->map(fn (CrowdfundingCampaign $c) => $this->formatCampaign($c));

        $transactions = CrowdfundingDonation::with(['user:id,name,student_id', 'campaign:id,title'])
            ->latest()
            ->limit(150)
            ->get()
            ->map(fn (CrowdfundingDonation $d) => [
                'id' => $d->id,
                'transaction_id' => $d->transaction_id,
                'receipt_reference' => $d->receipt_reference,
                'campaign_title' => $d->campaign?->title ?? 'N/A',
                'donor_name' => $d->donor_name ?? $d->user?->name ?? 'N/A',
                'donor_phone' => $d->donor_phone ?? '—',
                'student_id' => $d->user?->student_id ?? '',
                'payment_method' => $d->payment_method ?? 'bKash',
                'donor_note' => $d->donor_note,
                'amount' => (float) $d->amount,
                'status' => $d->status,
                'date' => ($d->verified_at ?? $d->created_at)?->format('M d, Y H:i'),
            ]);

        $clubs = Club::with('representative:id,name,student_id,email')->orderBy('name')->get();
        $users = User::orderBy('name')->get(['id', 'name', 'student_id', 'department', 'role']);

        $totals = [
            'overall_raised' => (float) CrowdfundingDonation::whereIn('status', ['successful', 'verified'])->sum('amount'),
            'total_donations' => CrowdfundingDonation::count(),
            'verified_count' => CrowdfundingDonation::whereIn('status', ['successful', 'verified'])->count(),
            'failed_count' => CrowdfundingDonation::where('status', 'failed')->count(),
            'pending_count' => CrowdfundingDonation::where('status', 'pending')->count(),
            'pending_campaigns' => CrowdfundingCampaign::where('status', 'pending')->count(),
            'approved_campaigns' => CrowdfundingCampaign::where('status', 'approved')->count(),
        ];

        return Inertia::render('Crowdfunding/Admin', [
            'campaigns' => $campaigns,
            'transactions' => $transactions,
            'clubs' => $clubs,
            'users' => $users,
            'totals' => $totals,
        ]);
    }

    public function approve(Request $request, CrowdfundingCampaign $campaign)
    {
        if ((int) $campaign->user_id === (int) $request->user()->id) {
            return back()->withErrors(['admin' => 'Campaign creators cannot approve their own campaigns. Another admin must review it.']);
        }

        $campaign->update([
            'status' => 'approved',
            'is_hidden' => false,
            'approved_by' => $request->user()->id,
            'approved_at' => now(),
            'admin_feedback' => $request->input('admin_feedback'),
        ]);

        $campaign->user?->notify(new CrowdfundingNotification(
            'Campaign Approved',
            "Your campaign \"{$campaign->title}\" is now live and accepting donations.",
            "/crowdfunding/{$campaign->id}",
            'approved'
        ));

        return back()->with('success', 'Campaign approved and published.');
    }

    public function reject(Request $request, CrowdfundingCampaign $campaign)
    {
        if ((int) $campaign->user_id === (int) $request->user()->id) {
            return back()->withErrors(['admin' => 'Campaign creators cannot review their own campaigns.']);
        }

        $validated = $request->validate([
            'admin_feedback' => 'required|string|min:5|max:1000',
        ]);

        $campaign->update([
            'status' => 'rejected',
            'admin_feedback' => $validated['admin_feedback'],
        ]);

        $campaign->user?->notify(new CrowdfundingNotification(
            'Campaign Rejected',
            "Your campaign \"{$campaign->title}\" was rejected: {$validated['admin_feedback']}",
            '/crowdfunding',
            'rejected'
        ));

        return back()->with('success', 'Campaign rejected with feedback.');
    }

    public function suspend(Request $request, CrowdfundingCampaign $campaign)
    {
        $campaign->update([
            'status' => 'suspended',
            'is_hidden' => true,
            'admin_feedback' => $request->input('admin_feedback', 'Suspended by administrator.'),
        ]);

        return back()->with('success', 'Campaign suspended.');
    }

    public function extendDeadline(Request $request, CrowdfundingCampaign $campaign)
    {
        $validated = $request->validate([
            'deadline' => 'required|date|after_or_equal:today',
        ]);

        $campaign->update(['deadline' => $validated['deadline']]);

        return back()->with('success', 'Campaign deadline updated.');
    }

    public function storeClub(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:120',
            'code' => 'required|string|max:30|unique:clubs,code',
            'description' => 'nullable|string|max:500',
            'representative_id' => 'nullable|integer|exists:users,id',
        ]);

        Club::create($validated);

        return back()->with('success', 'Club created successfully.');
    }

    public function assignClubRep(Request $request, Club $club)
    {
        $validated = $request->validate([
            'representative_id' => 'nullable|integer|exists:users,id',
        ]);

        $club->update(['representative_id' => $validated['representative_id']]);

        return back()->with('success', "Club representative updated for {$club->name}.");
    }

    private function formatCampaign(CrowdfundingCampaign $c): array
    {
        $daysLeft = null;
        if ($c->deadline) {
            $diff = (int) now()->startOfDay()->diffInDays($c->deadline->copy()->startOfDay(), false);
            $daysLeft = $diff;
        }

        return [
            'id' => $c->id,
            'user_id' => $c->user_id,
            'title' => $c->title,
            'description' => $c->description,
            'category' => $c->category,
            'beneficiary_info' => $c->beneficiary_info,
            'target_amount' => (float) $c->target_amount,
            'raised_amount' => (float) $c->raised_amount,
            'progress_percent' => $c->progressPercent(),
            'donors_count' => (int) ($c->donors_count ?? 0),
            'deadline' => $c->deadline?->format('Y-m-d'),
            'days_left' => $daysLeft,
            'is_expired' => $c->isExpired(),
            'cover_image_url' => $c->cover_image ? Storage::disk('public')->url($c->cover_image) : null,
            'status' => $c->status,
            'admin_feedback' => $c->admin_feedback,
            'organizer_name' => $c->club?->name ?? $c->user?->name ?? 'Campus Member',
            'organizer_type' => $c->club_id ? 'Club' : 'Student',
            'organizer_department' => $c->club ? $c->club->code : ($c->user?->department ?? ''),
            'creator_name' => $c->user?->name ?? '',
            'club_id' => $c->club_id,
            'created_at' => $c->created_at?->format('M d, Y'),
        ];
    }
}
