<?php

namespace App\Http\Controllers;

use App\Models\HousingInquiry;
use App\Models\HousingListing;
use App\Models\HousingPost;
use App\Models\RoommateRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class HousingPostController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $filters = $request->only(['type', 'location', 'max_amount', 'housing_type', 'gender', 'available_from']);

        $favoriteIds = DB::table('housing_favorites')
            ->where('user_id', $user->id)
            ->pluck('housing_post_id')
            ->all();

        $posts = HousingPost::with('user:id,name,department')
            ->where('is_hidden', false)
            ->where('status', 'open')
            ->when($filters['type'] ?? null, fn ($q, $v) => $q->where('type', $v))
            ->when($filters['location'] ?? null, fn ($q, $v) => $q->where('location', 'like', "%{$v}%"))
            ->when($filters['housing_type'] ?? null, fn ($q, $v) => $q->where('housing_type', $v))
            ->when($filters['gender'] ?? null, fn ($q, $v) => $q->where('gender_preference', $v))
            ->when($filters['available_from'] ?? null, fn ($q, $v) => $q->whereDate('available_from', '<=', $v))
            ->when($filters['max_amount'] ?? null, function ($query, $max) {
                $amount = (float) $max;
                $query->where(function ($q) use ($amount) {
                    $q->where(fn ($l) => $l->where('type', 'listing')->where('monthly_rent', '<=', $amount))
                        ->orWhere(fn ($r) => $r->where('type', 'roommate')->where('budget', '<=', $amount));
                });
            })
            ->latest()
            ->paginate(20)
            ->withQueryString()
            ->through(fn (HousingPost $post) => [
                'id' => $post->id,
                'type' => $post->type,
                'title' => $post->title,
                'location' => $post->location,
                'housing_type' => $post->housing_type,
                'gender_preference' => $post->gender_preference,
                'available_from' => $post->available_from->format('Y-m-d'),
                'amount' => (float) ($post->type === 'listing' ? $post->monthly_rent : $post->budget),
                'status' => $post->status,
                'poster_name' => $post->user?->name,
                'poster_department' => $post->user?->department,
                'is_favorite' => in_array($post->id, $favoriteIds, true),
            ]);

        return Inertia::render('housing/index', [
            'posts' => $posts,
            'filters' => $filters,
            'canPost' => in_array($user->role, ['student', 'admin'], true),
        ]);
    }

    public function store(Request $request)
    {
        $user = $request->user();

        // Only active student accounts can post (admins are also students in Campus Connect)
        abort_unless(in_array($user->role, ['student', 'admin'], true), 403, 'Only active student accounts can post.');

        $validated = $request->validate([
            'type' => 'required|in:listing,roommate',
            'title' => 'required|string|max:150',
            'description' => 'nullable|string|max:1500',
            'location' => 'required|string|max:150',
            'housing_type' => 'required|in:seat,room,flat',
            'gender_preference' => 'required|in:any,male,female',
            'available_from' => 'required|date',
            'amount' => 'required|numeric|min:0|max:500000',
        ]);

        $common = [
            'user_id' => $user->id,
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'location' => $validated['location'],
            'housing_type' => $validated['housing_type'],
            'gender_preference' => $validated['gender_preference'],
            'available_from' => $validated['available_from'],
            'status' => 'open',
        ];

        $post = $validated['type'] === 'listing'
            ? HousingListing::create([...$common, 'monthly_rent' => $validated['amount']])
            : RoommateRequest::create([...$common, 'budget' => $validated['amount']]);

        return redirect("/housing/{$post->id}")->with('success', 'Housing post created.');
    }

    public function show(Request $request, HousingPost $housingPost)
    {
        $user = $request->user();
        $isOwner = (int) $housingPost->user_id === (int) $user->id;
        $isAdmin = $user->isAdmin();

        abort_if($housingPost->is_hidden && ! $isOwner && ! $isAdmin, 404);

        $housingPost->load('user:id,name,department,email,phone');

        $myInquiry = HousingInquiry::where('housing_post_id', $housingPost->id)
            ->where('seeker_id', $user->id)
            ->latest()
            ->first();

        $canSeeContact = $isOwner || $isAdmin || $myInquiry?->status === 'accepted';

        $isFavorite = DB::table('housing_favorites')
            ->where('user_id', $user->id)
            ->where('housing_post_id', $housingPost->id)
            ->exists();

        $inquiries = $isOwner
            ? $housingPost->inquiries()
                ->with('seeker:id,name,department,email,phone')
                ->latest()
                ->get()
                ->map(fn (HousingInquiry $inq) => [
                    'id' => $inq->id,
                    'message' => $inq->message,
                    'status' => $inq->status,
                    'created_at' => $inq->created_at?->toISOString(),
                    'seeker' => [
                        'name' => $inq->seeker?->name,
                        'department' => $inq->seeker?->department,
                        'phone' => $inq->status === 'accepted' ? $inq->seeker?->phone : null,
                        'email' => $inq->status === 'accepted' ? $inq->seeker?->email : null,
                    ],
                ])
            : collect();

        return Inertia::render('housing/show', [
            'post' => [
                'id' => $housingPost->id,
                'user_id' => $housingPost->user_id,
                'type' => $housingPost->type,
                'title' => $housingPost->title,
                'description' => $housingPost->description,
                'location' => $housingPost->location,
                'housing_type' => $housingPost->housing_type,
                'gender_preference' => $housingPost->gender_preference,
                'available_from' => $housingPost->available_from->format('Y-m-d'),
                'amount' => (float) ($housingPost->type === 'listing' ? $housingPost->monthly_rent : $housingPost->budget),
                'status' => $housingPost->status,
                'poster_name' => $housingPost->user?->name,
                'poster_department' => $housingPost->user?->department,
                'poster_phone' => $canSeeContact ? $housingPost->user?->phone : null,
                'poster_email' => $canSeeContact ? $housingPost->user?->email : null,
            ],
            'isOwner' => $isOwner,
            'canSeeContact' => $canSeeContact,
            'isFavorite' => $isFavorite,
            'myInquiry' => $myInquiry ? [
                'id' => $myInquiry->id,
                'status' => $myInquiry->status,
                'message' => $myInquiry->message,
            ] : null,
            'inquiries' => $inquiries,
        ]);
    }

    public function myPosts(Request $request)
    {
        $user = $request->user();

        $posts = HousingPost::with(['inquiries.seeker:id,name,department,email,phone'])
            ->where('user_id', $user->id)
            ->latest()
            ->get()
            ->map(fn (HousingPost $post) => [
                'id' => $post->id,
                'type' => $post->type,
                'title' => $post->title,
                'location' => $post->location,
                'housing_type' => $post->housing_type,
                'amount' => (float) ($post->type === 'listing' ? $post->monthly_rent : $post->budget),
                'status' => $post->status,
                'inquiries' => $post->inquiries->map(fn (HousingInquiry $inq) => [
                    'id' => $inq->id,
                    'message' => $inq->message,
                    'status' => $inq->status,
                    'seeker' => [
                        'name' => $inq->seeker?->name,
                        'phone' => $inq->status === 'accepted' ? $inq->seeker?->phone : null,
                        'email' => $inq->status === 'accepted' ? $inq->seeker?->email : null,
                    ],
                ]),
            ]);

        $sentInquiries = HousingInquiry::with('housingPost.user:id,name,email,phone')
            ->where('seeker_id', $user->id)
            ->latest()
            ->get()
            ->map(fn (HousingInquiry $inq) => [
                'id' => $inq->id,
                'housing_post_id' => $inq->housing_post_id,
                'message' => $inq->message,
                'status' => $inq->status,
                'post' => $inq->housingPost ? [
                    'title' => $inq->housingPost->title,
                    'location' => $inq->housingPost->location,
                    'type' => $inq->housingPost->type,
                    'status' => $inq->housingPost->status,
                    'poster_name' => $inq->housingPost->user?->name,
                    'poster_phone' => $inq->status === 'accepted' ? $inq->housingPost->user?->phone : null,
                    'poster_email' => $inq->status === 'accepted' ? $inq->housingPost->user?->email : null,
                ] : null,
            ]);

        $favorites = HousingPost::whereIn(
            'id',
            DB::table('housing_favorites')->where('user_id', $user->id)->pluck('housing_post_id')
        )
            ->where('is_hidden', false)
            ->get()
            ->map(fn (HousingPost $post) => [
                'id' => $post->id,
                'type' => $post->type,
                'title' => $post->title,
                'location' => $post->location,
                'amount' => (float) ($post->type === 'listing' ? $post->monthly_rent : $post->budget),
                'status' => $post->status,
            ]);

        return Inertia::render('housing/my-posts', [
            'posts' => $posts,
            'sentInquiries' => $sentInquiries,
            'favorites' => $favorites,
        ]);
    }

    public function updateStatus(Request $request, HousingPost $housingPost)
    {
        abort_unless((int) $housingPost->user_id === (int) $request->user()->id, 403);

        $validated = $request->validate([
            'status' => 'required|in:open,filled,closed',
        ]);

        $housingPost->update(['status' => $validated['status']]);

        return back()->with('success', 'Post status updated.');
    }

    public function toggleFavorite(Request $request, HousingPost $housingPost)
    {
        $userId = $request->user()->id;

        $exists = DB::table('housing_favorites')
            ->where('user_id', $userId)
            ->where('housing_post_id', $housingPost->id)
            ->exists();

        if ($exists) {
            DB::table('housing_favorites')
                ->where('user_id', $userId)
                ->where('housing_post_id', $housingPost->id)
                ->delete();
        } else {
            DB::table('housing_favorites')->insert([
                'user_id' => $userId,
                'housing_post_id' => $housingPost->id,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        return back();
    }
}
