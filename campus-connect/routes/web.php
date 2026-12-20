
<?php

use App\Http\Controllers\AcademicEventController;
use App\Http\Controllers\AcademicStudyAnalyticsController;
use App\Http\Controllers\Admin\EventController as AdminEventController;
use App\Http\Controllers\AdminAcademicEventController;
use App\Http\Controllers\AdminClassroomController;
use App\Http\Controllers\AdminController;
use App\Http\Controllers\AdminFeedbackController;
use App\Http\Controllers\AdminSemesterCalendarController;
use App\Http\Controllers\AlumniProfileController;
use App\Http\Controllers\AlumniVerificationController;
use App\Http\Controllers\BorrowItemController;
use App\Http\Controllers\BorrowRequestController;
use App\Http\Controllers\ChatbotController;
use App\Http\Controllers\ClassroomController;
use App\Http\Controllers\CollaborationInvitationController;
use App\Http\Controllers\CollaborationPostController;
use App\Http\Controllers\ConsultationRequestController;
use App\Http\Controllers\ConsultationSlotController;
use App\Http\Controllers\ContentReportController;
use App\Http\Controllers\CrowdfundingController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DonorController;
use App\Http\Controllers\EventController;
use App\Http\Controllers\FacultyController;
use App\Http\Controllers\FeedbackController;
use App\Http\Controllers\FeedbackReportController;
use App\Http\Controllers\FoodAdminController;
use App\Http\Controllers\FoodCartController;
use App\Http\Controllers\FoodKitchenController;
use App\Http\Controllers\FoodMenuController;
use App\Http\Controllers\FoodOrderController;
use App\Http\Controllers\GalleryController;
use App\Http\Controllers\HousingInquiryController;
use App\Http\Controllers\HousingPostController;
use App\Http\Controllers\InboxController;
use App\Http\Controllers\ListingController;
use App\Http\Controllers\LostFoundController;
use App\Http\Controllers\MentorshipRequestController;
use App\Http\Controllers\NewsletterController;
use App\Http\Controllers\QueueController;
use App\Http\Controllers\QueueManageController;
use App\Http\Controllers\QuestionController;
use App\Http\Controllers\RegistrationAssistantController;
use App\Http\Controllers\RideController;
use App\Http\Controllers\SeatRequestController;
use App\Http\Controllers\SemesterCalendarController;
use App\Http\Controllers\StudyBuddyController;
use App\Http\Controllers\StudyBuddyMessageController;
use App\Http\Controllers\StudyPlannerController;
use App\Http\Controllers\StudyResourceController;
use App\Http\Controllers\TransportNoticeController;
use App\Http\Controllers\TransportRouteController;
use App\Http\Controllers\WelcomeController;
use Illuminate\Support\Facades\Route;

Route::get('/', [WelcomeController::class, 'index'])->name('home');

Route::middleware(['auth', 'verified'])->group(function () {

    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');

    // Find a Free Classroom (Student)
    Route::get('/classrooms', [ClassroomController::class, 'index'])
        ->name('classrooms.index');

    // Faculty Directory & Consultation Hours (F20)
    Route::get('/faculty', [FacultyController::class, 'index'])
        ->name('faculty.index');
    Route::get('/faculty/manage', [FacultyController::class, 'manage'])
        ->name('faculty.manage');
    Route::get('/faculty/{facultyProfile}', [FacultyController::class, 'show'])
        ->name('faculty.show');
    Route::post('/faculty/{facultyProfile}/slots', [ConsultationSlotController::class, 'store'])
        ->name('faculty.slots.store');
    Route::delete('/consultation-slots/{consultationSlot}', [ConsultationSlotController::class, 'destroy'])
        ->name('faculty.slots.destroy');
    Route::post('/faculty/{facultyProfile}/unavailabilities', [ConsultationSlotController::class, 'storeUnavailability'])
        ->name('faculty.unavailabilities.store');
    Route::delete('/faculty-unavailabilities/{facultyUnavailability}', [ConsultationSlotController::class, 'destroyUnavailability'])
        ->name('faculty.unavailabilities.destroy');
    Route::post('/faculty/{facultyProfile}/consultation-requests', [ConsultationRequestController::class, 'store'])
        ->name('faculty.consultations.store');
    Route::patch('/consultation-requests/{consultationRequest}/accept', [ConsultationRequestController::class, 'accept'])
        ->name('faculty.consultations.accept');
    Route::patch('/consultation-requests/{consultationRequest}/reject', [ConsultationRequestController::class, 'reject'])
        ->name('faculty.consultations.reject');
    Route::patch('/consultation-requests/{consultationRequest}/reschedule', [ConsultationRequestController::class, 'reschedule'])
        ->name('faculty.consultations.reschedule');

    Route::get('/study-planner', [StudyPlannerController::class, 'index'])
        ->name('study-planner.index');

    // Academic Study Analytics (Student)
    Route::get('/study-analytics', [AcademicStudyAnalyticsController::class, 'index'])
        ->name('study-analytics.index');

    Route::post('/study-planner', [StudyPlannerController::class, 'store'])
        ->name('study-planner.store');

    Route::delete('/study-planner/clear-completed', [StudyPlannerController::class, 'clearCompleted'])
        ->name('study-planner.clear-completed');

    Route::put('/study-planner/{studyPlannerItem}', [StudyPlannerController::class, 'update'])
        ->name('study-planner.update');

    Route::delete('/study-planner/{studyPlannerItem}', [StudyPlannerController::class, 'destroy'])
        ->name('study-planner.destroy');

    // Semester Information
    Route::get('/semester-calendar', [SemesterCalendarController::class, 'index'])
        ->name('semester-calendar.index');

    // Academic Deadlines and Exam Schedules
    Route::get('/academic-events', [AcademicEventController::class, 'index'])
        ->name('academic-events.index');

    // Study Buddy Private Messaging
    Route::get('/study-buddy/chat/{connection}', [StudyBuddyMessageController::class, 'show'])
        ->name('study-buddy.chat');

    Route::post('/study-buddy/chat/{connection}/messages', [StudyBuddyMessageController::class, 'store'])
        ->name('study-buddy.chat.messages.store');

    // Study Buddy Finder
    Route::get('/study-buddy', [StudyBuddyController::class, 'index'])
        ->name('study-buddy.index');

    Route::post('/study-buddy/posts', [StudyBuddyController::class, 'storePost'])
        ->name('study-buddy.posts.store');

    Route::put('/study-buddy/posts/{studyBuddyPost}', [StudyBuddyController::class, 'updatePost'])
        ->name('study-buddy.posts.update');

    Route::delete('/study-buddy/posts/{studyBuddyPost}', [StudyBuddyController::class, 'destroyPost'])
        ->name('study-buddy.posts.destroy');

    Route::post('/study-buddy/posts/{studyBuddyPost}/requests', [StudyBuddyController::class, 'sendRequest'])
        ->name('study-buddy.requests.store');

    Route::patch('/study-buddy/requests/{studyBuddyRequest}', [StudyBuddyController::class, 'updateRequestStatus'])
        ->name('study-buddy.requests.update');

    Route::delete('/study-buddy/requests/{studyBuddyRequest}', [StudyBuddyController::class, 'cancelRequest'])
        ->name('study-buddy.requests.cancel');

    // Feedback and Rating
    Route::get('/feedback', [FeedbackController::class, 'index'])
        ->name('feedback.index');

    Route::post('/feedback', [FeedbackController::class, 'store'])
        ->name('feedback.store');

    Route::put('/feedback/{feedback}', [FeedbackController::class, 'update'])
        ->name('feedback.update');

    Route::delete('/feedback/{feedback}', [FeedbackController::class, 'destroy'])
        ->name('feedback.destroy');

    Route::post('/feedback/{feedback}/report', [FeedbackReportController::class, 'store'])
        ->name('feedback.report');

    // Blood Donation
    Route::get('blood/donors', [DonorController::class, 'index'])
        ->name('donors.index');

    Route::get('blood/my-donor', [DonorController::class, 'edit'])
        ->name('donors.edit');

    Route::post('blood/my-donor', [DonorController::class, 'save'])
        ->name('donors.save');

    // Campus Marketplace
    Route::get('marketplace', [ListingController::class, 'index'])
        ->name('listings.index');

    Route::get('marketplace/mine', [ListingController::class, 'mine'])
        ->name('listings.mine');

    Route::get('marketplace/create', [ListingController::class, 'create'])
        ->name('listings.create');

    Route::post('marketplace', [ListingController::class, 'store'])
        ->name('listings.store');

    Route::get('marketplace/{listing}/edit', [ListingController::class, 'edit'])
        ->name('listings.edit');

    Route::put('marketplace/{listing}', [ListingController::class, 'update'])
        ->name('listings.update');

    Route::delete('marketplace/{listing}', [ListingController::class, 'destroy'])
        ->name('listings.destroy');

    Route::patch('marketplace/{listing}/sold', [ListingController::class, 'markSold'])
        ->name('listings.sold');

    // Buyer-Seller Inbox
    Route::get('/inbox', [InboxController::class, 'index'])
        ->name('inbox.index');

    Route::get('/inbox/{conversation}', [InboxController::class, 'show'])
        ->name('inbox.show');

    Route::post('/marketplace/{listing}/conversations', [InboxController::class, 'start'])
        ->name('inbox.start');

    Route::post('/inbox/{conversation}/messages', [InboxController::class, 'send'])
        ->name('inbox.messages.send');

    // Student Collaboration Hub
    Route::get('/collaboration', [CollaborationPostController::class, 'index'])
        ->name('collaboration.index');

    Route::post('/collaboration', [CollaborationPostController::class, 'store'])
        ->name('collaboration.store');

    Route::patch('/collaboration/{collaborationPost}', [CollaborationPostController::class, 'update'])
        ->name('collaboration.update');

    Route::patch('/collaboration/{collaborationPost}/close', [CollaborationPostController::class, 'close'])
        ->name('collaboration.close');

    Route::post('/collaboration/{collaborationPost}/requests', [CollaborationPostController::class, 'sendRequest'])
        ->name('collaboration.requests.store');

    Route::patch('/collaboration-requests/{collaborationRequest}', [CollaborationPostController::class, 'updateRequestStatus'])
        ->name('collaboration.requests.update');

    Route::patch('/collaboration-requests/{collaborationRequest}/cancel', [CollaborationPostController::class, 'cancelRequest'])
        ->name('collaboration.requests.cancel');

    Route::post('/collaboration/{collaborationPost}/invitations', [CollaborationInvitationController::class, 'store'])
        ->name('collaboration.invitations.store');

    Route::patch('/collaboration-invitations/{collaborationInvitation}/accept', [CollaborationInvitationController::class, 'accept'])
        ->name('collaboration.invitations.accept');

    Route::patch('/collaboration-invitations/{collaborationInvitation}/decline', [CollaborationInvitationController::class, 'decline'])
        ->name('collaboration.invitations.decline');

    // Academic Resource and Help Hub
    Route::get('/resources', [StudyResourceController::class, 'index'])
        ->name('resources.index');

    Route::post('/resources', [StudyResourceController::class, 'store'])
        ->name('resources.store');

    Route::patch('/resources/{studyResource}', [StudyResourceController::class, 'update'])
        ->name('resources.update');

    Route::delete('/resources/{studyResource}', [StudyResourceController::class, 'destroy'])
        ->name('resources.destroy');

    Route::get('/resources/{studyResource}/download', [StudyResourceController::class, 'download'])
        ->name('resources.download');

    Route::patch('/resources/{studyResource}/toggle-hidden', [StudyResourceController::class, 'toggleHidden'])
        ->name('resources.toggle-hidden');

    // Questions and Replies
    Route::get('/questions', [QuestionController::class, 'index'])
        ->name('questions.index');

    Route::post('/questions', [QuestionController::class, 'store'])
        ->name('questions.store');

    Route::get('/questions/{question}', [QuestionController::class, 'show'])
        ->name('questions.show');

    Route::post('/questions/{question}/replies', [QuestionController::class, 'storeReply'])
        ->name('questions.replies.store');

    Route::patch('/questions/{question}/toggle-hidden', [QuestionController::class, 'toggleHidden'])
        ->name('questions.toggle-hidden');

    Route::patch('/replies/{reply}/accept', [QuestionController::class, 'acceptReply'])
        ->name('replies.accept');

    Route::patch('/replies/{reply}/toggle-hidden', [QuestionController::class, 'toggleReplyHidden'])
        ->name('replies.toggle-hidden');

    // Content Reports
    Route::post('/content-reports', [ContentReportController::class, 'store'])
        ->name('content-reports.store');

    Route::get('/content-reports', [ContentReportController::class, 'index'])
        ->name('content-reports.index');

    Route::patch('/content-reports/{contentReport}/hide', [ContentReportController::class, 'hide'])
        ->name('content-reports.hide');

    Route::patch('/content-reports/{contentReport}/dismiss', [ContentReportController::class, 'dismiss'])
        ->name('content-reports.dismiss');

    // Campus Food Delivery
    Route::get('/food', [FoodMenuController::class, 'index'])
        ->name('food.index');

    Route::get('/food/sellers/{foodSeller}', [FoodMenuController::class, 'seller'])
        ->name('food.sellers.show');

    Route::post('/food/cart', [FoodCartController::class, 'store'])
        ->name('food.cart.store');

    Route::patch('/food/cart/{foodCartItem}', [FoodCartController::class, 'update'])
        ->name('food.cart.update');

    Route::delete('/food/cart/{foodCartItem}', [FoodCartController::class, 'destroy'])
        ->name('food.cart.destroy');

    Route::post('/food/checkout', [FoodCartController::class, 'checkout'])
        ->name('food.checkout');

    Route::get('/food/orders', [FoodOrderController::class, 'index'])
        ->name('food.orders');

    Route::patch('/food/orders/{foodOrder}/cancel', [FoodOrderController::class, 'cancel'])
        ->name('food.orders.cancel');

    Route::post('/food/orders/{foodOrder}/review', [FoodOrderController::class, 'review'])
        ->name('food.orders.review');

    Route::get('/food/kitchen', [FoodKitchenController::class, 'index'])
        ->name('food.kitchen');

    Route::post('/food/kitchen', [FoodKitchenController::class, 'storeSeller'])
        ->name('food.kitchen.store');

    Route::patch('/food/kitchen', [FoodKitchenController::class, 'updateSeller'])
        ->name('food.kitchen.update');

    Route::post('/food/items', [FoodKitchenController::class, 'storeItem'])
        ->name('food.items.store');

    Route::patch('/food/items/{foodItem}', [FoodKitchenController::class, 'updateItem'])
        ->name('food.items.update');

    Route::delete('/food/items/{foodItem}', [FoodKitchenController::class, 'destroyItem'])
        ->name('food.items.destroy');

    Route::patch('/food/items/{foodItem}/toggle', [FoodKitchenController::class, 'toggleItem'])
        ->name('food.items.toggle');

    Route::patch('/food/kitchen/orders/{foodOrder}', [FoodKitchenController::class, 'updateOrder'])
        ->name('food.kitchen.orders.update');

    // Admin Food Management
    Route::middleware('admin')->group(function () {
        Route::get('/food/admin', [FoodAdminController::class, 'index'])
            ->name('food.admin');

        Route::patch('/food/admin/sellers/{foodSeller}/toggle', [FoodAdminController::class, 'toggleSeller'])
            ->name('food.admin.sellers.toggle');

        Route::patch('/food/admin/items/{foodItem}/toggle', [FoodAdminController::class, 'toggleItem'])
            ->name('food.admin.items.toggle');
    });

    // Smart Campus Borrowing Hub
    Route::get('/borrow', [BorrowItemController::class, 'index'])
        ->name('borrow.index');

    Route::get('/borrow/my', [BorrowRequestController::class, 'mine'])
        ->name('borrow.my');

    Route::get('/borrow/desk', [BorrowRequestController::class, 'desk'])
        ->name('borrow.desk');

    Route::post('/borrow/items', [BorrowItemController::class, 'store'])
        ->name('borrow.items.store');

    Route::patch('/borrow/items/{borrowItem}', [BorrowItemController::class, 'update'])
        ->name('borrow.items.update');

    Route::delete('/borrow/items/{borrowItem}', [BorrowItemController::class, 'destroy'])
        ->name('borrow.items.destroy');

    Route::post('/borrow/items/{borrowItem}/requests', [BorrowRequestController::class, 'store'])
        ->name('borrow.requests.store');

    Route::patch('/borrow-requests/{borrowRequest}/cancel', [BorrowRequestController::class, 'cancel'])
        ->name('borrow.requests.cancel');

    Route::patch('/borrow-requests/{borrowRequest}/approve', [BorrowRequestController::class, 'approve'])
        ->name('borrow.requests.approve');

    Route::patch('/borrow-requests/{borrowRequest}/reject', [BorrowRequestController::class, 'reject'])
        ->name('borrow.requests.reject');

    Route::patch('/borrow-requests/{borrowRequest}/borrowed', [BorrowRequestController::class, 'markBorrowed'])
        ->name('borrow.requests.borrowed');

    Route::patch('/borrow-requests/{borrowRequest}/returned', [BorrowRequestController::class, 'markReturned'])
        ->name('borrow.requests.returned');

    // Smart Campus Queue and Token Management
    Route::get('/queue', [QueueController::class, 'index'])
        ->name('queue.index');

    Route::post('/queue/services/{queueService}/tokens', [QueueController::class, 'store'])
        ->name('queue.tokens.store');

    Route::patch('/queue-tokens/{queueToken}/cancel', [QueueController::class, 'cancel'])
        ->name('queue.tokens.cancel');

    // Admin-only Queue Management
    Route::middleware('admin')->group(function () {
        Route::get('/queue/manage', [QueueManageController::class, 'index'])
            ->name('queue.manage');

        Route::post('/queue/services', [QueueManageController::class, 'store'])
            ->name('queue.services.store');

        Route::patch('/queue/services/{queueService}', [QueueManageController::class, 'update'])
            ->name('queue.services.update');

        Route::delete('/queue/services/{queueService}', [QueueManageController::class, 'destroy'])
            ->name('queue.services.destroy');

        Route::patch('/queue/services/{queueService}/toggle', [QueueManageController::class, 'toggle'])
            ->name('queue.services.toggle');

        Route::post('/queue/services/{queueService}/call-next', [QueueManageController::class, 'callNext'])
            ->name('queue.services.call-next');

        Route::patch('/queue-tokens/{queueToken}/served', [QueueManageController::class, 'served'])
            ->name('queue.tokens.served');

        Route::patch('/queue-tokens/{queueToken}/no-show', [QueueManageController::class, 'noShow'])
            ->name('queue.tokens.no-show');
    });

    // Campus Newsletter
    Route::get('/newsletter', [NewsletterController::class, 'index'])
        ->name('newsletter.index');

    Route::get('/newsletter/submit', [NewsletterController::class, 'createSubmission'])
        ->name('newsletter.submit');

    Route::post('/newsletter/submit', [NewsletterController::class, 'storeSubmission'])
        ->name('newsletter.submit.store');

    Route::get('/newsletter/article/{article}', [NewsletterController::class, 'show'])
        ->name('newsletter.show');

    Route::post('/newsletter/article/{article}/bookmark', [NewsletterController::class, 'toggleBookmark'])
        ->name('newsletter.bookmark');

    Route::get('/newsletter/admin', [NewsletterController::class, 'adminIndex'])
        ->name('newsletter.admin');

    Route::post('/newsletter/admin/editions', [NewsletterController::class, 'storeEdition'])
        ->name('newsletter.editions.store');

    Route::patch('/newsletter/admin/editions/{edition}/publish', [NewsletterController::class, 'publishEdition'])
        ->name('newsletter.editions.publish');

    Route::patch('/newsletter/admin/articles/{article}/status', [NewsletterController::class, 'updateSubmissionStatus'])
        ->name('newsletter.articles.status');

    // Campus Memory Gallery
    Route::get('/gallery', [GalleryController::class, 'index'])
        ->name('gallery.index');

    Route::post('/gallery/albums', [GalleryController::class, 'storeAlbum'])
        ->name('gallery.albums.store');

    Route::get('/gallery/albums/{album}', [GalleryController::class, 'showAlbum'])
        ->name('gallery.album.show');

    Route::post('/gallery/media', [GalleryController::class, 'storeMedia'])
        ->name('gallery.media.store');

    Route::post('/gallery/media/{item}/like', [GalleryController::class, 'toggleLike'])
        ->name('gallery.media.like');

    Route::post('/gallery/media/{item}/comments', [GalleryController::class, 'storeComment'])
        ->name('gallery.comments.store');

    Route::delete('/gallery/comments/{comment}', [GalleryController::class, 'destroyComment'])
        ->name('gallery.comments.destroy');

    Route::delete('/gallery/media/{item}', [GalleryController::class, 'destroyMedia'])
        ->name('gallery.media.destroy');

    // Campus Crowdfunding and Charity Hub
    Route::get('/crowdfunding', [CrowdfundingController::class, 'index'])->name('crowdfunding.index');
    Route::get('/crowdfunding/create', [CrowdfundingController::class, 'create'])->name('crowdfunding.create');
    Route::post('/crowdfunding', [CrowdfundingController::class, 'store'])->name('crowdfunding.store');
    Route::get('/crowdfunding/history', [CrowdfundingController::class, 'history'])->name('crowdfunding.history');
    Route::get('/crowdfunding/donations/{donation}/receipt', [CrowdfundingController::class, 'downloadReceipt'])->name('crowdfunding.receipt');
    Route::get('/crowdfunding/{campaign}', [CrowdfundingController::class, 'show'])->name('crowdfunding.show');
    Route::post('/crowdfunding/{campaign}/donate', [CrowdfundingController::class, 'initiateDonation'])->name('crowdfunding.donate');
    Route::post('/crowdfunding/{campaign}/updates', [CrowdfundingController::class, 'storeUpdate'])->name('crowdfunding.updates.store');

    // Campus AI Chatbot
    Route::get('/chatbot', [ChatbotController::class, 'index'])->name('chatbot.index');
    Route::post('/chatbot/conversations', [ChatbotController::class, 'newConversation'])->name('chatbot.conversations.store');
    Route::delete('/chatbot/conversations/{conversation}', [ChatbotController::class, 'destroyConversation'])->name('chatbot.conversations.destroy');
    Route::delete('/chatbot/history', [ChatbotController::class, 'clearHistory'])->name('chatbot.history.clear');
    Route::post('/chatbot/ask', [ChatbotController::class, 'ask'])->name('chatbot.ask');
    Route::post('/chatbot/messages/{message}/feedback', [ChatbotController::class, 'feedback'])->name('chatbot.messages.feedback');
    Route::post('/chatbot/messages/{message}/report', [ChatbotController::class, 'report'])->name('chatbot.messages.report');

    // Course Registration Assistant
    Route::get('/registration-assistant', [RegistrationAssistantController::class, 'index'])->name('registration.index');
    Route::post('/registration-assistant/routines', [RegistrationAssistantController::class, 'storeRoutine'])->name('registration.routines.store');
    Route::patch('/registration-assistant/routines/{routine}', [RegistrationAssistantController::class, 'updateRoutine'])->name('registration.routines.update');
    Route::post('/registration-assistant/routines/{routine}/duplicate', [RegistrationAssistantController::class, 'duplicateRoutine'])->name('registration.routines.duplicate');
    Route::delete('/registration-assistant/routines/{routine}', [RegistrationAssistantController::class, 'destroyRoutine'])->name('registration.routines.destroy');
    Route::patch('/registration-assistant/routines/{routine}/prefer', [RegistrationAssistantController::class, 'setPreferred'])->name('registration.routines.prefer');
    Route::post('/registration-assistant/routines/{routine}/courses', [RegistrationAssistantController::class, 'addCourse'])->name('registration.routines.courses.add');
    Route::delete('/registration-assistant/routines/{routine}/courses/{course}', [RegistrationAssistantController::class, 'removeCourse'])->name('registration.routines.courses.remove');
    Route::get('/registration-assistant/routines/{routine}/export-pdf', [RegistrationAssistantController::class, 'exportPreferredPdf'])->name('registration.routines.export-pdf');
    Route::post('/registration-assistant/completed-courses/toggle', [RegistrationAssistantController::class, 'toggleCompletedCourse'])->name('registration.completed.toggle');

    // Lost & Found
    Route::get('/lost-found', [LostFoundController::class, 'index'])
        ->name('lost-found.index');

    Route::get('/lost-found/mine', [LostFoundController::class, 'mine'])
        ->name('lost-found.mine');

    Route::get('/lost-found/create', [LostFoundController::class, 'create'])
        ->name('lost-found.create');

    Route::post('/lost-found', [LostFoundController::class, 'store'])
        ->name('lost-found.store');

    Route::get('/lost-found/{item}/edit', [LostFoundController::class, 'edit'])
        ->name('lost-found.edit');

    Route::put('/lost-found/{item}', [LostFoundController::class, 'update'])
        ->name('lost-found.update');

    Route::delete('/lost-found/{item}', [LostFoundController::class, 'destroy'])
        ->name('lost-found.destroy');

    Route::post('/lost-found/{item}/claim', [LostFoundController::class, 'submitClaim'])
        ->name('lost-found.claim');

    Route::patch('/lost-found/claims/{claim}/accept', [LostFoundController::class, 'acceptClaim'])
        ->name('lost-found.claims.accept');

    Route::patch('/lost-found/claims/{claim}/reject', [LostFoundController::class, 'rejectClaim'])
        ->name('lost-found.claims.reject');

    Route::patch('/lost-found/{item}/resolve', [LostFoundController::class, 'resolve'])
        ->name('lost-found.resolve');

    // Campus Events
    Route::get('/events', [EventController::class, 'index'])
        ->name('events.index');

    Route::get('/events/mine', [EventController::class, 'mine'])
        ->name('events.mine');

    Route::get('/events/create', [EventController::class, 'create'])
        ->name('events.create');

    Route::post('/events/notifications/read', [EventController::class, 'markNotificationsRead'])
        ->name('events.notifications.read');

    Route::post('/events', [EventController::class, 'store'])
        ->name('events.store');

    Route::get('/events/{event}/edit', [EventController::class, 'edit'])
        ->name('events.edit');

    Route::put('/events/{event}', [EventController::class, 'update'])
        ->name('events.update');

    Route::get('/events/{event}/attendees', [EventController::class, 'attendees'])
        ->name('events.attendees');

    Route::post('/events/{event}/register', [EventController::class, 'register'])
        ->name('events.register');

    Route::patch('/events/{event}/cancel-registration', [EventController::class, 'cancelRegistration'])
        ->name('events.registration.cancel');

    Route::patch('/events/{event}/cancel', [EventController::class, 'cancel'])
        ->name('events.cancel');

    Route::post('/events/{event}/report', [EventController::class, 'report'])
        ->name('events.report');

    Route::get('/events/{event}', [EventController::class, 'show'])
        ->name('events.show');

    // Transport Schedule (F19)
    Route::get('/transport', [TransportRouteController::class, 'index'])
        ->name('transport.index');
    Route::post('/transport/{transportRoute}/favorite', [TransportRouteController::class, 'toggleFavorite'])
        ->name('transport.favorite');

    // F18: Alumni Directory
    Route::get('/alumni', [AlumniProfileController::class, 'index'])
        ->name('alumni.index');
    Route::get('/alumni/profile', [AlumniProfileController::class, 'editProfile'])
        ->name('alumni.profile');
    Route::post('/alumni/profile', [AlumniProfileController::class, 'saveProfile'])
        ->name('alumni.profile.save');
    Route::get('/alumni/{alumniProfile}', [AlumniProfileController::class, 'show'])
        ->name('alumni.show');
    Route::post('/alumni/{alumniProfile}/mentorship-requests', [MentorshipRequestController::class, 'store'])
        ->name('alumni.mentorship.store');
    Route::patch('/mentorship-requests/{mentorshipRequest}/accept', [MentorshipRequestController::class, 'accept'])
        ->name('alumni.mentorship.accept');
    Route::patch('/mentorship-requests/{mentorshipRequest}/reject', [MentorshipRequestController::class, 'reject'])
        ->name('alumni.mentorship.reject');

    // F16: Carpool / Ride Sharing
    Route::get('/rides', [RideController::class, 'index'])
        ->name('rides.index');
    Route::post('/rides', [RideController::class, 'store'])
        ->name('rides.store');
    Route::get('/rides/my-rides', [RideController::class, 'myRides'])
        ->name('rides.mine');
    Route::get('/rides/{ride}', [RideController::class, 'show'])
        ->name('rides.show');
    Route::patch('/rides/{ride}/complete', [RideController::class, 'complete'])
        ->name('rides.complete');
    Route::patch('/rides/{ride}/cancel', [RideController::class, 'cancel'])
        ->name('rides.cancel');
    Route::post('/rides/{ride}/seat-requests', [SeatRequestController::class, 'store'])
        ->name('rides.seat-requests.store');
    Route::patch('/seat-requests/{seatRequest}/accept', [SeatRequestController::class, 'accept'])
        ->name('rides.seat-requests.accept');
    Route::patch('/seat-requests/{seatRequest}/reject', [SeatRequestController::class, 'reject'])
        ->name('rides.seat-requests.reject');
    Route::patch('/seat-requests/{seatRequest}/cancel', [SeatRequestController::class, 'cancel'])
        ->name('rides.seat-requests.cancel');

    // F17: Housing & Roommate Finder
    Route::get('/housing', [HousingPostController::class, 'index'])
        ->name('housing.index');
    Route::post('/housing', [HousingPostController::class, 'store'])
        ->name('housing.store');
    Route::get('/housing/my-posts', [HousingPostController::class, 'myPosts'])
        ->name('housing.mine');
    Route::get('/housing/{housingPost}', [HousingPostController::class, 'show'])
        ->name('housing.show');
    Route::patch('/housing/{housingPost}/status', [HousingPostController::class, 'updateStatus'])
        ->name('housing.status');
    Route::post('/housing/{housingPost}/favorite', [HousingPostController::class, 'toggleFavorite'])
        ->name('housing.favorite');
    Route::post('/housing/{housingPost}/inquiries', [HousingInquiryController::class, 'store'])
        ->name('housing.inquiries.store');
    Route::patch('/housing-inquiries/{housingInquiry}/accept', [HousingInquiryController::class, 'accept'])
        ->name('housing.inquiries.accept');
    Route::patch('/housing-inquiries/{housingInquiry}/reject', [HousingInquiryController::class, 'reject'])
        ->name('housing.inquiries.reject');
});

// Admin Panel
Route::middleware(['auth', 'admin'])
    ->prefix('admin')
    ->name('admin.')
    ->group(function () {

        Route::get('/', [AdminController::class, 'index'])
            ->name('dashboard');

        // Classroom and Routine Management
        Route::patch('classroom-routines/rooms/{room}', [AdminClassroomController::class, 'updateRoom'])
            ->name('classroom-routines.rooms.update');

        Route::patch('classroom-routines/schedules/{classSchedule}', [AdminClassroomController::class, 'updateSchedule'])
            ->name('classroom-routines.schedules.update');

        Route::post('classroom-routines/reservations', [AdminClassroomController::class, 'storeReservation'])
            ->name('classroom-routines.reservations.store');

        // Semester Information Management
        Route::get('semester-calendars', [AdminSemesterCalendarController::class, 'index'])
            ->name('semester-calendars.index');

        Route::post('semester-calendars', [AdminSemesterCalendarController::class, 'store'])
            ->name('semester-calendars.store');

        Route::put('semester-calendars/{semesterCalendar}', [AdminSemesterCalendarController::class, 'update'])
            ->name('semester-calendars.update');

        Route::patch('semester-calendars/{semesterCalendar}/publish', [AdminSemesterCalendarController::class, 'publish'])
            ->name('semester-calendars.publish');

        // Academic Events Management
        Route::get('academic-events', [AdminAcademicEventController::class, 'index'])
            ->name('admin.academic-events.index');

        Route::post('academic-events', [AdminAcademicEventController::class, 'store'])
            ->name('admin.academic-events.store');

        Route::put('academic-events/{academicEvent}', [AdminAcademicEventController::class, 'update'])
            ->name('admin.academic-events.update');

        Route::patch('academic-events/{academicEvent}/publish', [AdminAcademicEventController::class, 'publish'])
            ->name('admin.academic-events.publish');

        // Campus Events Management
        Route::get('events', [AdminEventController::class, 'index'])
            ->name('events.index');

        Route::post('events', [AdminEventController::class, 'store'])
            ->name('events.store');

        Route::patch('events/{event}/approve', [AdminEventController::class, 'approve'])
            ->name('events.approve');

        Route::patch('events/{event}/reject', [AdminEventController::class, 'reject'])
            ->name('events.reject');

        Route::put('events/{event}', [AdminEventController::class, 'update'])
            ->name('events.update');

        Route::patch('events/{event}/cancel', [AdminEventController::class, 'cancel'])
            ->name('events.cancel');

        Route::delete('events/{event}', [AdminEventController::class, 'destroy'])
            ->name('events.destroy');

        Route::patch('events/reports/{eventReport}/review', [AdminEventController::class, 'reviewReport'])
            ->name('events.reports.review');

        // Classroom Routine Management (Admin)
        Route::get('classroom-routines', [AdminClassroomController::class, 'index'])
            ->name('classroom-routines.index');

        Route::post('classroom-routines/upload', [AdminClassroomController::class, 'uploadRoutine'])
            ->name('classroom-routines.upload');

        // Marketplace Moderation
        Route::patch('listings/{listing}/approve', [AdminController::class, 'approveListing'])
            ->name('listings.approve');

        Route::patch('listings/{listing}/reject', [AdminController::class, 'rejectListing'])
            ->name('listings.reject');

        // Blood Donation Moderation
        Route::patch('donors/{donor}/approve', [AdminController::class, 'approveDonor'])
            ->name('donors.approve');

        Route::patch('donors/{donor}/reject', [AdminController::class, 'rejectDonor'])
            ->name('donors.reject');

        // Study Buddy Moderation
        Route::patch('study-buddy-posts/{studyBuddyPost}/approve', [AdminController::class, 'approveStudyBuddyPost'])
            ->name('study-buddy-posts.approve');

        Route::patch('study-buddy-posts/{studyBuddyPost}/reject', [AdminController::class, 'rejectStudyBuddyPost'])
            ->name('study-buddy-posts.reject');

        // Feedback Moderation
        Route::patch('feedback/{feedback}/hide', [AdminController::class, 'hideFeedback'])
            ->name('feedback.hide');

        Route::delete('feedback/{feedback}', [AdminController::class, 'deleteFeedback'])
            ->name('feedback.delete');

        // Feedback Category and Target Management
        Route::post('feedback/categories', [AdminFeedbackController::class, 'storeCategory'])
            ->name('feedback.categories.store');

        Route::delete('feedback/categories/{feedbackCategory}', [AdminFeedbackController::class, 'deleteCategory'])
            ->name('feedback.categories.delete');

        Route::post('feedback/targets', [AdminFeedbackController::class, 'storeTarget'])
            ->name('feedback.targets.store');

        Route::delete('feedback/targets/{feedbackTarget}', [AdminFeedbackController::class, 'deleteTarget'])
            ->name('feedback.targets.delete');

        // Lost & Found Report Moderation
        Route::patch('lost-found/{item}/approve', [AdminController::class, 'approveLostFoundItem'])
            ->name('lost-found.approve');

        Route::patch('lost-found/{item}/reject', [AdminController::class, 'rejectLostFoundItem'])
            ->name('lost-found.reject');

        // F18: Alumni Verification
        Route::get('alumni', [AlumniVerificationController::class, 'index'])
            ->name('alumni.index');

        Route::patch('alumni/{alumniProfile}/verify', [AlumniVerificationController::class, 'verify'])
            ->name('alumni.verify');

        Route::patch('alumni/{alumniProfile}/reject', [AlumniVerificationController::class, 'reject'])
            ->name('alumni.reject');

        // F19: Transport Admin Management
        Route::post('transport/routes', [TransportRouteController::class, 'store'])
            ->name('transport.routes.store');
        Route::delete('transport/routes/{transportRoute}', [TransportRouteController::class, 'destroy'])
            ->name('transport.routes.destroy');
        Route::post('transport/routes/{transportRoute}/stops', [TransportRouteController::class, 'storeStop'])
            ->name('transport.stops.store');
        Route::delete('transport/stops/{routeStop}', [TransportRouteController::class, 'destroyStop'])
            ->name('transport.stops.destroy');
        Route::post('transport/notices', [TransportNoticeController::class, 'store'])
            ->name('transport.notices.store');
        Route::delete('transport/notices/{transportNotice}', [TransportNoticeController::class, 'destroy'])
            ->name('transport.notices.destroy');

        // F20: Faculty Admin Management
        Route::post('faculty', [FacultyController::class, 'store'])
            ->name('faculty.store');
        Route::patch('faculty/{facultyProfile}/toggle-verify', [FacultyController::class, 'toggleVerify'])
            ->name('faculty.toggle-verify');

        // Member 5 Admin: Crowdfunding & Clubs
        Route::get('crowdfunding', [CrowdfundingController::class, 'adminIndex'])->name('crowdfunding.index');
        Route::patch('crowdfunding/{campaign}/approve', [CrowdfundingController::class, 'approve'])->name('crowdfunding.approve');
        Route::patch('crowdfunding/{campaign}/reject', [CrowdfundingController::class, 'reject'])->name('crowdfunding.reject');
        Route::patch('crowdfunding/{campaign}/suspend', [CrowdfundingController::class, 'suspend'])->name('crowdfunding.suspend');
        Route::patch('crowdfunding/{campaign}/deadline', [CrowdfundingController::class, 'extendDeadline'])->name('crowdfunding.deadline');
        Route::post('clubs', [CrowdfundingController::class, 'storeClub'])->name('clubs.store');
        Route::patch('clubs/{club}/representative', [CrowdfundingController::class, 'assignClubRep'])->name('clubs.rep');

        // Member 5 Admin: AI Chatbot Knowledge Base & Review
        Route::get('chatbot', [ChatbotController::class, 'adminIndex'])->name('chatbot.index');
        Route::post('chatbot/documents', [ChatbotController::class, 'storeDocument'])->name('chatbot.documents.store');
        Route::patch('chatbot/documents/{document}/status', [ChatbotController::class, 'updateDocumentStatus'])->name('chatbot.documents.status');
        Route::patch('chatbot/documents/{document}', [ChatbotController::class, 'updateDocument'])->name('chatbot.documents.update');
        Route::delete('chatbot/documents/{document}', [ChatbotController::class, 'destroyDocument'])->name('chatbot.documents.destroy');
        Route::post('chatbot/settings', [ChatbotController::class, 'updateSettings'])->name('chatbot.settings.update');

        // Member 5 Admin: Course Registration Assistant Rules & Metadata
        Route::get('registration-assistant', [RegistrationAssistantController::class, 'adminIndex'])->name('registration.index');
        Route::patch('registration-assistant/courses/{course}', [RegistrationAssistantController::class, 'updateCourseMetadata'])->name('registration.courses.update');
        Route::patch('registration-assistant/sections/{section}', [RegistrationAssistantController::class, 'updateSectionMetadata'])->name('registration.sections.update');
        Route::post('registration-assistant/degree-plan', [RegistrationAssistantController::class, 'storeDegreePlanItem'])->name('registration.degree-plan.store');
        Route::delete('registration-assistant/degree-plan/{item}', [RegistrationAssistantController::class, 'destroyDegreePlanItem'])->name('registration.degree-plan.destroy');
        Route::post('registration-assistant/rules', [RegistrationAssistantController::class, 'updateRule'])->name('registration.rules.update');
    });

require __DIR__.'/settings.php';
