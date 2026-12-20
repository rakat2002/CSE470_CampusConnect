<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ContentReport extends Model
{
    // What students can report in the Resource and Help Hub, Collaboration Hub, Gallery, Newsletter and Food Delivery
    public const TYPES = [
        'resource' => StudyResource::class,
        'question' => Question::class,
        'reply' => Reply::class,
        'gallery_item' => GalleryItem::class,
        'newsletter_article' => NewsletterArticle::class,
        'food_seller' => FoodSeller::class,
        'food_item' => FoodItem::class,
        'collaboration_post' => CollaborationPost::class,
        'alumni_profile' => AlumniProfile::class,
        'ride' => Ride::class,
        'housing_post' => HousingPost::class,
        'transport_route' => TransportRoute::class,
        'crowdfunding_campaign' => CrowdfundingCampaign::class,
    ];

    protected $fillable = [
        'user_id',
        'reportable_type',
        'reportable_id',
        'reason',
        'status',
    ];

    // Number of reports waiting for an admin (shown as a counter on the Reports tab)
    public static function pendingCount(): int
    {
        return static::where('status', 'pending')->count();
    }

    // The student who reported
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    // The reported resource, question or reply
    public function reportable()
    {
        return $this->morphTo();
    }
}
