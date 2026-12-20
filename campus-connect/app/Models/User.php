<?php

namespace App\Models;

use App\Models\CollaborationPost;
use App\Models\CollaborationRequest;
use App\Models\StudyBuddyProfile;
use App\Models\StudyBuddyRequest;
use App\Models\StudyBuddyConnection;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

#[Fillable(['name', 'student_id', 'department', 'phone', 'role', 'email', 'password'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    // Shared: roles

    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    // Blood Donation and Marketplace

    public function donor(): HasOne
    {
        return $this->hasOne(Donor::class);
    }

    public function listings(): HasMany
    {
        return $this->hasMany(Listing::class);
    }
    // Lost & Found

public function lostFoundItems(): HasMany
{
    return $this->hasMany(LostFoundItem::class);
}

public function lostFoundClaims(): HasMany
{
    return $this->hasMany(LostFoundClaim::class, 'claimant_id');
}

    // Buyer-Seller Inbox

    public function buyerConversations(): HasMany
    {
        return $this->hasMany(Conversation::class, 'buyer_id');
    }

    public function sellerConversations(): HasMany
    {
        return $this->hasMany(Conversation::class, 'seller_id');
    }

    public function sentMessages(): HasMany
    {
        return $this->hasMany(Message::class, 'sender_id');
    }

    // Student Collaboration Hub

    public function collaborationPosts(): HasMany
    {
        return $this->hasMany(CollaborationPost::class);
    }

    public function collaborationRequests(): HasMany
    {
        return $this->hasMany(CollaborationRequest::class);
    }

    public function receivedCollaborationRequests(): HasManyThrough
    {
        return $this->hasManyThrough(
            CollaborationRequest::class,
            CollaborationPost::class,
            'user_id',
            'collaboration_post_id'
        );
    }

    // Campus Newsletter and Memory Gallery

    public function newsletterArticles(): HasMany
    {
        return $this->hasMany(NewsletterArticle::class);
    }

    public function newsletterBookmarks(): HasMany
    {
        return $this->hasMany(NewsletterBookmark::class);
    }

    public function galleryAlbums(): HasMany
    {
        return $this->hasMany(GalleryAlbum::class);
    }

    public function galleryItems(): HasMany
    {
        return $this->hasMany(GalleryItem::class);
    }

    // Member 5: Crowdfunding, Clubs, Chatbot, Course Registration Assistant

    public function representedClubs(): HasMany
    {
        return $this->hasMany(Club::class, 'representative_id');
    }

    public function crowdfundingCampaigns(): HasMany
    {
        return $this->hasMany(CrowdfundingCampaign::class);
    }

    public function crowdfundingDonations(): HasMany
    {
        return $this->hasMany(CrowdfundingDonation::class);
    }

    public function chatbotConversations(): HasMany
    {
        return $this->hasMany(ChatbotConversation::class);
    }

    public function completedCourses(): HasMany
    {
        return $this->hasMany(StudentCompletedCourse::class);
    }

    public function dummyRoutines(): HasMany
    {
        return $this->hasMany(DummyRoutine::class);
    }

    // Study Buddy Finder
public function studyBuddyPosts(): HasMany
{
    return $this->hasMany(StudyBuddyPost::class);
}
    public function studyBuddyProfile(): HasOne
    {
        return $this->hasOne(StudyBuddyProfile::class);
    }

    public function sentStudyBuddyRequests(): HasMany
    {
        return $this->hasMany(StudyBuddyRequest::class, 'sender_id');
    }

    public function receivedStudyBuddyRequests(): HasMany
    {
        return $this->hasMany(StudyBuddyRequest::class, 'receiver_id');
    }

    public function studyBuddyConnectionsAsUserOne(): HasMany
    {
        return $this->hasMany(StudyBuddyConnection::class, 'user_one_id');
    }

    public function studyBuddyConnectionsAsUserTwo(): HasMany
    {
        return $this->hasMany(StudyBuddyConnection::class, 'user_two_id');
    }

    // Member 4: Alumni Directory (F18), Carpool (F16), Housing (F17)

    public function alumniProfile(): HasOne
    {
        return $this->hasOne(AlumniProfile::class);
    }

    public function mentorshipRequests(): HasMany
    {
        return $this->hasMany(MentorshipRequest::class, 'student_id');
    }

    public function offeredRides(): HasMany
    {
        return $this->hasMany(Ride::class, 'driver_id');
    }

    public function seatRequests(): HasMany
    {
        return $this->hasMany(SeatRequest::class, 'passenger_id');
    }

    public function housingPosts(): HasMany
    {
        return $this->hasMany(HousingPost::class);
    }

    public function housingInquiries(): HasMany
    {
        return $this->hasMany(HousingInquiry::class, 'seeker_id');
    }

    // Member 4: Transport (F19) & Faculty Consultation (F20)

    public function facultyProfile(): HasOne
    {
        return $this->hasOne(FacultyProfile::class);
    }

    public function consultationRequests(): HasMany
    {
        return $this->hasMany(ConsultationRequest::class, 'student_id');
    }
    // Campus Events

    public function organizedEvents(): HasMany
    {
        return $this->hasMany(Event::class);
    }

    public function eventRegistrations(): HasMany
    {
        return $this->hasMany(EventRegistration::class);
    }

    public function eventReports(): HasMany
    {
        return $this->hasMany(EventReport::class);
    }

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }
}
