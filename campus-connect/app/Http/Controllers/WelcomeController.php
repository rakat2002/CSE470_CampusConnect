<?php

namespace App\Http\Controllers;

use App\Models\CrowdfundingCampaign;
use App\Models\NewsletterEdition;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;

class WelcomeController extends Controller
{
    public function index()
    {
        $payload = Cache::remember('welcome_page_snapshot_v1', 20, function () {
            $tables = array_flip(Schema::getTableListing());
            $has = fn (string $t) => isset($tables[$t]) || isset($tables['main.'.$t]);

            $stats = [
                'members' => $has('users') ? DB::table('users')->count() : 0,
                'active_campaigns' => $has('crowdfunding_campaigns') ? DB::table('crowdfunding_campaigns')->where('status', 'approved')->where('is_hidden', false)->count() : 0,
                'total_raised' => $has('crowdfunding_donations') ? (float) DB::table('crowdfunding_donations')->whereIn('status', ['successful', 'verified'])->sum('amount') : 0,
                'kb_documents' => $has('chatbot_documents') ? DB::table('chatbot_documents')->where('status', 'approved')->where('is_active', true)->count() : 0,
                'newsletter_editions' => $has('newsletter_editions') ? DB::table('newsletter_editions')->where('status', 'published')->count() : 0,
                'gallery_items' => $has('gallery_items') ? DB::table('gallery_items')->count() : 0,
                'listings' => $has('listings') ? DB::table('listings')->where('status', 'available')->count() : 0,
                'donors' => $has('donors') ? DB::table('donors')->where('approval_status', 'approved')->count() : 0,
                'faculty' => $has('faculty_profiles') ? DB::table('faculty_profiles')->count() : 0,
                'rooms' => $has('rooms') ? DB::table('rooms')->count() : 0,
                'resources' => $has('study_resources') ? DB::table('study_resources')->where('is_hidden', false)->count() : 0,
                'questions' => $has('questions') ? DB::table('questions')->where('is_hidden', false)->count() : 0,
                'food_items' => $has('food_items') ? DB::table('food_items')->where('is_available', true)->count() : 0,
                'borrow_items' => $has('borrow_items') ? DB::table('borrow_items')->count() : 0,
                'queue_services' => $has('queue_services') ? DB::table('queue_services')->count() : 0,
                'collab_posts' => $has('collaboration_posts') ? DB::table('collaboration_posts')->where('status', 'open')->count() : 0,
                'study_buddy_posts' => $has('study_buddy_posts') ? DB::table('study_buddy_posts')->where('status', 'open')->count() : 0,
                'lost_found_items' => $has('lost_found_items') ? DB::table('lost_found_items')->count() : 0,
                'transport_routes' => $has('transport_routes') ? DB::table('transport_routes')->count() : 0,
                'academic_events' => $has('academic_events') ? DB::table('academic_events')->where('status', 'published')->count() : 0,
                'campus_events' => $has('events') ? DB::table('events')->where('status', 'published')->count() : 0,
                'rides' => $has('rides') ? DB::table('rides')->where('status', 'open')->count() : 0,
                'housing_posts' => $has('housing_posts') ? DB::table('housing_posts')->where('status', 'open')->count() : 0,
                'alumni' => $has('alumni_profiles') ? DB::table('alumni_profiles')->where('verification_status', 'verified')->count() : 0,
            ];

            $featuredCampaigns = $has('crowdfunding_campaigns')
                ? CrowdfundingCampaign::with('club:id,name')
                    ->where('status', 'approved')
                    ->where('is_hidden', false)
                    ->latest()
                    ->limit(3)
                    ->get()
                    ->map(fn (CrowdfundingCampaign $c) => [
                        'id' => $c->id,
                        'title' => $c->title,
                        'category' => $c->category,
                        'organizer' => $c->club?->name ?? 'Student Initiative',
                        'raised_amount' => (float) $c->raised_amount,
                        'target_amount' => (float) $c->target_amount,
                        'progress_percent' => $c->progressPercent(),
                    ])
                    ->all()
                : [];

            $latestEdition = $has('newsletter_editions')
                ? NewsletterEdition::where('status', 'published')->latest('published_at')->first()
                : null;

            return [
                'stats' => $stats,
                'featuredCampaigns' => $featuredCampaigns,
                'latestEdition' => $latestEdition ? [
                    'id' => $latestEdition->id,
                    'edition_number' => $latestEdition->edition_number,
                    'title' => $latestEdition->title,
                    'summary' => $latestEdition->summary,
                    'published_at' => $latestEdition->published_at?->format('M d, Y'),
                ] : null,
            ];
        });

        return Inertia::render('welcome', $payload);
    }
}
