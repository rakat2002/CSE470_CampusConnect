
import { Head, Link, router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';

type Person = {
    id: number;
    name: string;
    student_id: string;
    department: string;
};

type PendingListing = {
    id: number;
    name: string;
    description: string;
    price: string;
    category: string;
    condition: string;
    image_url: string | null;
    created_at: string;
    user: Person;
};

type PendingDonor = {
    id: number;
    blood_group: string;
    area: string;
    phone: string;
    is_available: boolean;
    last_donation_date: string | null;
    user: Person;
};

type ReportedFeedback = {
    id: number;
    reason: string;
    details: string | null;
    user: { id: number; name: string };
    feedback: {
        id: number;
        category: string;
        target: string;
        rating: number;
        comment: string;
        is_anonymous: boolean;
        user: { id: number; name: string };
    };
};

type FeedbackTarget = {
    id: number;
    category: string;
    name: string;
};

type FeedbackCategory = {
    id: number;
    name: string;
    targets: FeedbackTarget[];
};

type FeedbackTrend = {
    month: string;
    total: number;
    average_rating: number;
};

type CategoryRating = {
    category: string;
    total: number;
    average_rating: number;
};

type PendingLostFoundItem = {
    id: number;
    type: 'lost' | 'found';
    title: string;
    description: string;
    category: string;
    location: string;
    event_date: string;
    image_url: string | null;
    user: {
        name: string;
        student_id?: string;
        department?: string;
    };
};

type PendingStudyBuddyPost = {
    id: number;
    title: string;
    course: string;
    description: string;
    partner_type: string;
    study_preference: string;
    availability: string | null;
    partners_needed: number;
    user: Person;
};

type Props = {
    stats?: {
        pendingListings: number;
        pendingDonors: number;
        liveListings: number;
        approvedDonors: number;
        reportedFeedback: number;
        averageRating: number;
        pendingStudyBuddyPosts?: number;
        pendingLostFoundItems?: number;
        pendingEvents?: number;
        pendingEventReports?: number;
    };
    listings?: PendingListing[];
    donors?: PendingDonor[];
    studyBuddyPosts?: PendingStudyBuddyPost[];
    lostFoundItems?: PendingLostFoundItem[];
    reportedFeedback?: ReportedFeedback[];
    feedbackCategories?: FeedbackCategory[];
    feedbackTargets?: FeedbackTarget[];
    feedbackTrends?: FeedbackTrend[];
    categoryRatings?: CategoryRating[];
};

function StatCard({
    label,
    value,
    tone,
}: {
    label: string;
    value: number | string;
    tone: string;
}) {
    return (
        <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className={`mt-1 text-3xl font-bold ${tone}`}>{value}</p>
        </div>
    );
}

export default function AdminDashboard({
    stats,
    listings = [],
    donors = [],
    studyBuddyPosts = [],
    lostFoundItems = [],
    reportedFeedback = [],
    feedbackCategories = [],
    feedbackTargets = [],
    feedbackTrends = [],
    categoryRatings = [],
}: Props) {
    const dashboardStats = stats ?? {
        pendingListings: 0,
        pendingDonors: 0,
        liveListings: 0,
        approvedDonors: 0,
        reportedFeedback: 0,
        averageRating: 0,
        pendingStudyBuddyPosts: 0,
        pendingLostFoundItems: 0,
        pendingEvents: 0,
        pendingEventReports: 0,
    };

    function approve(url: string) {
        router.patch(url, {}, { preserveScroll: true });
    }

    function reject(url: string) {
        const reason = prompt(
            'Reason for rejection (the student will see this):',
        );

        if (reason && reason.trim()) {
            router.patch(
                url,
                { reason: reason.trim() },
                { preserveScroll: true },
            );
        }
    }

    function hideFeedback(feedbackId: number) {
        if (confirm('Are you sure you want to hide this feedback?')) {
            router.patch(
                `/admin/feedback/${feedbackId}/hide`,
                {},
                { preserveScroll: true },
            );
        }
    }

    function deleteFeedback(feedbackId: number) {
        if (
            confirm(
                'Are you sure you want to permanently delete this feedback?',
            )
        ) {
            router.delete(`/admin/feedback/${feedbackId}`, {
                preserveScroll: true,
            });
        }
    }

    function addCategory() {
        const name = prompt('Enter the new feedback category name:');

        if (name && name.trim()) {
            router.post(
                '/admin/feedback/categories',
                { name: name.trim() },
                { preserveScroll: true },
            );
        }
    }

    function deleteCategory(categoryId: number) {
        if (confirm('Delete this category and its targets?')) {
            router.delete(`/admin/feedback/categories/${categoryId}`, {
                preserveScroll: true,
            });
        }
    }

    function addTarget(category: string) {
        const name = prompt(`Enter a target for ${category}:`);

        if (name && name.trim()) {
            router.post(
                '/admin/feedback/targets',
                { category, name: name.trim() },
                { preserveScroll: true },
            );
        }
    }

    function deleteTarget(targetId: number) {
        if (confirm('Delete this feedback target?')) {
            router.delete(`/admin/feedback/targets/${targetId}`, {
                preserveScroll: true,
            });
        }
    }

    return (
        <>
            <Head title="Admin Panel" />

            <div className="space-y-8 p-4 md:p-6">
                <div className="rounded-2xl bg-gradient-to-r from-[#003a75] via-[#0052a5] to-[#0b6bc8] p-6 text-white shadow-sm">
                    <p className="text-xs font-medium uppercase tracking-wider text-blue-100">
                        BRAC University · CampusConnect
                    </p>
                    <h1 className="mt-1 text-2xl font-bold">
                        Admin Moderation Panel
                    </h1>
                    <p className="mt-1 text-sm text-blue-100">
                        Review marketplace listings, blood donors, Study Buddy posts,
                        Lost &amp; Found reports, Campus Events, and feedback.
                    </p>
                </div>

                {/* Dashboard statistics */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <StatCard
                        label="Listings waiting"
                        value={dashboardStats.pendingListings}
                        tone="text-amber-600"
                    />
                    <StatCard
                        label="Donors waiting"
                        value={dashboardStats.pendingDonors}
                        tone="text-amber-600"
                    />
                    <StatCard
                        label="Live listings"
                        value={dashboardStats.liveListings}
                        tone="text-emerald-600"
                    />
                    <StatCard
                        label="Approved donors"
                        value={dashboardStats.approvedDonors}
                        tone="text-red-600"
                    />
                    <StatCard
                        label="Reported feedback"
                        value={dashboardStats.reportedFeedback}
                        tone="text-orange-600"
                    />
                    <StatCard
                        label="Average Rating"
                        value={`${Number(dashboardStats.averageRating).toFixed(1)} / 5 ⭐`}
                        tone="text-yellow-600"
                    />
                    <StatCard
                        label="Pending Study Buddy"
                        value={
                            dashboardStats.pendingStudyBuddyPosts ??
                            studyBuddyPosts.length
                        }
                        tone="text-[#0052a5]"
                    />
                    <StatCard
                        label="Pending Lost & Found"
                        value={
                            dashboardStats.pendingLostFoundItems ??
                            lostFoundItems.length
                        }
                        tone="text-blue-600"
                    />
                    <Link href="/admin/events" className="block transition hover:opacity-90">
                        <StatCard
                            label="Events waiting approval"
                            value={dashboardStats.pendingEvents ?? 0}
                            tone="text-indigo-600"
                        />
                    </Link>
                    <Link href="/admin/events" className="block transition hover:opacity-90">
                        <StatCard
                            label="Reported events"
                            value={dashboardStats.pendingEventReports ?? 0}
                            tone="text-rose-600"
                        />
                    </Link>
                </div>

                {/* Campus Events Moderation Link */}
                <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card p-5 shadow-sm">
                    <div>
                        <h2 className="text-lg font-semibold">
                            Campus Events Management
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            Create university events directly, approve or reject student submissions, and review reported events.
                        </p>
                    </div>
                    <Button asChild>
                        <Link href="/admin/events">Manage Campus Events</Link>
                    </Button>
                </section>

                {/* Pending marketplace listings */}
                <section>
                    <h2 className="mb-3 text-lg font-semibold">
                        🛒 Pending marketplace listings
                    </h2>

                    {listings.length === 0 ? (
                        <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">
                            Nothing to review 🎉
                        </p>
                    ) : (
                        <div className="grid gap-4 lg:grid-cols-2">
                            {listings.map((l) => (
                                <div
                                    key={l.id}
                                    className="overflow-hidden rounded-2xl border bg-card shadow-sm"
                                >
                                    {l.image_url ? (
                                        <img
                                            src={l.image_url}
                                            alt={l.name}
                                            className="h-52 w-full object-cover"
                                            onError={(e) => {
                                                e.currentTarget.style.display =
                                                    'none';
                                            }}
                                        />
                                    ) : (
                                        <div className="flex h-52 w-full items-center justify-center bg-muted text-sm text-muted-foreground">
                                            No product image available
                                        </div>
                                    )}

                                    <div className="p-4">
                                        <div className="mb-1 flex items-start justify-between gap-2">
                                            <h3 className="font-semibold">
                                                {l.name}
                                            </h3>
                                            <span className="shrink-0 font-bold text-emerald-600">
                                                ৳{l.price}
                                            </span>
                                        </div>

                                        <p className="mb-2 text-xs text-muted-foreground">
                                            {l.category} · {l.condition}
                                        </p>
                                        <p className="mb-3 text-sm">
                                            {l.description}
                                        </p>
                                        <p className="mb-4 text-xs text-muted-foreground">
                                            By {l.user.name} (
                                            {l.user.student_id},{' '}
                                            {l.user.department})
                                        </p>

                                        <div className="flex gap-2">
                                            <Button
                                                size="sm"
                                                onClick={() =>
                                                    approve(
                                                        `/admin/listings/${l.id}/approve`,
                                                    )
                                                }
                                            >
                                                Approve
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="destructive"
                                                onClick={() =>
                                                    reject(
                                                        `/admin/listings/${l.id}/reject`,
                                                    )
                                                }
                                            >
                                                Reject
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Pending blood donors */}
                <section>
                    <h2 className="mb-3 text-lg font-semibold">
                        🩸 Pending blood donors
                    </h2>

                    {donors.length === 0 ? (
                        <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">
                            Nothing to review 🎉
                        </p>
                    ) : (
                        <div className="grid gap-4 lg:grid-cols-2">
                            {donors.map((d) => (
                                <div
                                    key={d.id}
                                    className="flex items-start gap-4 rounded-2xl border bg-card p-4 shadow-sm"
                                >
                                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-red-600 text-lg font-bold text-white">
                                        {d.blood_group}
                                    </div>

                                    <div className="flex-1">
                                        <h3 className="font-semibold">
                                            {d.user.name}
                                        </h3>
                                        <p className="text-xs text-muted-foreground">
                                            {d.user.student_id} ·{' '}
                                            {d.user.department}
                                        </p>
                                        <p className="mt-1 text-sm">
                                            📍 {d.area} · 📞 {d.phone}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {d.is_available
                                                ? 'Available'
                                                : 'Unavailable'}{' '}
                                            · Last donation:{' '}
                                            {d.last_donation_date ??
                                                'not given'}
                                        </p>

                                        <div className="mt-3 flex gap-2">
                                            <Button
                                                size="sm"
                                                onClick={() =>
                                                    approve(
                                                        `/admin/donors/${d.id}/approve`,
                                                    )
                                                }
                                            >
                                                Approve
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="destructive"
                                                onClick={() =>
                                                    reject(
                                                        `/admin/donors/${d.id}/reject`,
                                                    )
                                                }
                                            >
                                                Reject
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Feedback categories and targets */}
                <section>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-lg font-semibold">
                            ⚙️ Feedback Categories & Targets
                        </h2>
                        <Button size="sm" onClick={addCategory}>
                            Add Category
                        </Button>
                    </div>

                    {feedbackCategories.length === 0 ? (
                        <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">
                            No categories available.
                        </p>
                    ) : (
                        <div className="grid gap-4 lg:grid-cols-2">
                            {feedbackCategories.map((category) => (
                                <div
                                    key={category.id}
                                    className="rounded-2xl border bg-card p-5 shadow-sm"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h3 className="font-semibold">
                                            {category.name}
                                        </h3>
                                        <div className="flex gap-2">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                    addTarget(category.name)
                                                }
                                            >
                                                Add Target
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="destructive"
                                                onClick={() =>
                                                    deleteCategory(category.id)
                                                }
                                            >
                                                Delete Category
                                            </Button>
                                        </div>
                                    </div>

                                    <div className="mt-4 space-y-2">
                                        {category.targets.length === 0 ? (
                                            <p className="text-sm text-muted-foreground">
                                                No targets added yet.
                                            </p>
                                        ) : (
                                            category.targets.map((target) => (
                                                <div
                                                    key={target.id}
                                                    className="flex items-center justify-between gap-2 rounded-lg bg-muted p-3"
                                                >
                                                    <span className="text-sm">
                                                        {target.name}
                                                    </span>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() =>
                                                            deleteTarget(
                                                                target.id,
                                                            )
                                                        }
                                                    >
                                                        Delete
                                                    </Button>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Feedback rating trends */}
                <section>
                    <h2 className="mb-3 text-lg font-semibold">
                        📊 Feedback Rating Trends
                    </h2>

                    <div className="grid gap-4 lg:grid-cols-2">
                        <div className="rounded-2xl border bg-card p-5">
                            <h3 className="mb-3 font-semibold">
                                Ratings by Category
                            </h3>

                            {categoryRatings.length === 0 ? (
                                <p className="text-sm text-muted-foreground">
                                    No feedback data available yet.
                                </p>
                            ) : (
                                <div className="space-y-3">
                                    {categoryRatings.map((item) => (
                                        <div
                                            key={item.category}
                                            className="border-b pb-3 last:border-0"
                                        >
                                            <div className="flex justify-between gap-2 text-sm">
                                                <strong>
                                                    {item.category}
                                                </strong>
                                                <span>
                                                    {Number(
                                                        item.average_rating,
                                                    ).toFixed(1)}{' '}
                                                    / 5 ⭐
                                                </span>
                                            </div>
                                            <p className="text-xs text-muted-foreground">
                                                {item.total} feedback entries
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="rounded-2xl border bg-card p-5">
                            <h3 className="mb-3 font-semibold">
                                Monthly Feedback Trends
                            </h3>

                            {feedbackTrends.length === 0 ? (
                                <p className="text-sm text-muted-foreground">
                                    No monthly feedback data available yet.
                                </p>
                            ) : (
                                <div className="space-y-3">
                                    {feedbackTrends.map((item) => (
                                        <div
                                            key={item.month}
                                            className="border-b pb-3 last:border-0"
                                        >
                                            <div className="flex justify-between gap-2 text-sm">
                                                <strong>{item.month}</strong>
                                                <span>
                                                    {Number(
                                                        item.average_rating,
                                                    ).toFixed(1)}{' '}
                                                    / 5 ⭐
                                                </span>
                                            </div>
                                            <p className="text-xs text-muted-foreground">
                                                {item.total} feedback entries
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </section>

                {/* Reported feedback */}
                <section>
                    <h2 className="mb-3 text-lg font-semibold">
                        🚩 Reported Feedback
                    </h2>

                    {reportedFeedback.length === 0 ? (
                        <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">
                            No reported feedback to review 🎉
                        </p>
                    ) : (
                        <div className="grid gap-4 lg:grid-cols-2">
                            {reportedFeedback.map((report) => (
                                <div
                                    key={report.id}
                                    className="rounded-2xl border bg-card p-5 shadow-sm"
                                >
                                    <div className="mb-3 flex items-center justify-between gap-2">
                                        <h3 className="font-semibold">
                                            {report.feedback.category} ·{' '}
                                            {report.feedback.target}
                                        </h3>
                                        <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-medium text-orange-700">
                                            Reported
                                        </span>
                                    </div>

                                    <p className="mb-2 text-sm">
                                        <strong>Rating:</strong>{' '}
                                        {report.feedback.rating}/5 ⭐
                                    </p>
                                    <p className="mb-3 text-sm">
                                        <strong>Comment:</strong>{' '}
                                        {report.feedback.comment}
                                    </p>

                                    <div className="space-y-1 border-t pt-3 text-xs text-muted-foreground">
                                        <p>
                                            <strong>Feedback author:</strong>{' '}
                                            {report.feedback.is_anonymous
                                                ? `Anonymous (Admin view: ${report.feedback.user.name})`
                                                : report.feedback.user.name}
                                        </p>
                                        <p>
                                            <strong>Reported by:</strong>{' '}
                                            {report.user.name}
                                        </p>
                                        <p>
                                            <strong>Report reason:</strong>{' '}
                                            {report.reason}
                                        </p>
                                        {report.details && (
                                            <p>
                                                <strong>Details:</strong>{' '}
                                                {report.details}
                                            </p>
                                        )}
                                    </div>

                                    <div className="mt-4 flex flex-wrap gap-2">
                                        <Button
                                            size="sm"
                                            variant="secondary"
                                            onClick={() =>
                                                hideFeedback(
                                                    report.feedback.id,
                                                )
                                            }
                                        >
                                            Hide Feedback
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="destructive"
                                            onClick={() =>
                                                deleteFeedback(
                                                    report.feedback.id,
                                                )
                                            }
                                        >
                                            Delete Feedback
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Pending Study Buddy posts */}
                <section>
                    <h2 className="mb-3 text-lg font-semibold">
                        Pending Study Buddy Posts
                    </h2>

                    {studyBuddyPosts.length === 0 ? (
                        <p className="rounded-xl border border-dashed bg-card p-6 text-center text-muted-foreground">
                            No Study Buddy posts waiting for approval.
                        </p>
                    ) : (
                        <div className="grid gap-4 lg:grid-cols-2">
                            {studyBuddyPosts.map((post) => (
                                <div
                                    key={post.id}
                                    className="rounded-2xl border bg-card p-5 shadow-sm"
                                >
                                    <div className="mb-2 flex items-start justify-between gap-2">
                                        <div>
                                            <h3 className="font-semibold">
                                                {post.title}
                                            </h3>
                                            <p className="text-xs font-medium text-[#0052a5] dark:text-blue-400">
                                                Course: {post.course}
                                            </p>
                                        </div>
                                        <span className="shrink-0 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium capitalize text-blue-800 dark:bg-blue-950/60 dark:text-blue-200">
                                            {post.partner_type.replace('_', '-')}
                                        </span>
                                    </div>

                                    <p className="mb-3 text-sm text-muted-foreground">
                                        {post.description}
                                    </p>

                                    <div className="mb-4 space-y-1 text-xs text-muted-foreground">
                                        <p>
                                            Preference:{' '}
                                            <span className="capitalize">
                                                {post.study_preference.replace('_', ' ')}
                                            </span>{' '}
                                            · Partners needed: {post.partners_needed}
                                        </p>
                                        {post.availability && (
                                            <p>Availability: {post.availability}</p>
                                        )}
                                        <p>
                                            Submitted by {post.user.name} (
                                            {post.user.student_id},{' '}
                                            {post.user.department})
                                        </p>
                                    </div>

                                    <div className="flex gap-2">
                                        <Button
                                            size="sm"
                                            onClick={() =>
                                                approve(
                                                    `/admin/study-buddy-posts/${post.id}/approve`,
                                                )
                                            }
                                        >
                                            Approve
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="destructive"
                                            onClick={() =>
                                                reject(
                                                    `/admin/study-buddy-posts/${post.id}/reject`,
                                                )
                                            }
                                        >
                                            Reject
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Pending Lost & Found reports */}
                <section>
                    <h2 className="mb-3 text-lg font-semibold">
                        🔎 Pending Lost & Found reports
                    </h2>

                    {lostFoundItems.length === 0 ? (
                        <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">
                            No Lost & Found reports waiting 🎉
                        </p>
                    ) : (
                        <div className="grid gap-4 lg:grid-cols-2">
                            {lostFoundItems.map((item) => (
                                <div
                                    key={item.id}
                                    className="overflow-hidden rounded-2xl border bg-card shadow-sm"
                                >
                                    {item.image_url ? (
                                        <img
                                            src={item.image_url}
                                            alt={item.title}
                                            className="h-48 w-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-32 items-center justify-center bg-muted text-sm text-muted-foreground">
                                            No item image available
                                        </div>
                                    )}

                                    <div className="p-4">
                                        <div className="mb-2 flex items-center justify-between gap-2">
                                            <h3 className="font-semibold">
                                                {item.title}
                                            </h3>

                                            <span
                                                className={`rounded-full px-3 py-1 text-xs font-medium ${
                                                    item.type === 'lost'
                                                        ? 'bg-red-100 text-red-700'
                                                        : 'bg-blue-100 text-blue-700'
                                                }`}
                                            >
                                                {item.type.toUpperCase()}
                                            </span>
                                        </div>

                                        <p className="text-sm text-muted-foreground">
                                            {item.category}
                                        </p>
                                        <p className="my-2 text-sm">
                                            {item.description}
                                        </p>

                                        <div className="space-y-1 text-xs text-muted-foreground">
                                            <p>📍 {item.location}</p>
                                            <p>📅 {item.event_date}</p>
                                            <p>
                                                Submitted by: {item.user.name}
                                            </p>
                                            {item.user.student_id && (
                                                <p>
                                                    {item.user.student_id} ·{' '}
                                                    {item.user.department}
                                                </p>
                                            )}
                                        </div>

                                        <div className="mt-4 flex gap-2">
                                            <Button
                                                size="sm"
                                                onClick={() =>
                                                    approve(
                                                        `/admin/lost-found/${item.id}/approve`,
                                                    )
                                                }
                                            >
                                                Approve
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="destructive"
                                                onClick={() =>
                                                    reject(
                                                        `/admin/lost-found/${item.id}/reject`,
                                                    )
                                                }
                                            >
                                                Reject
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </>
    );
}

AdminDashboard.layout = {
    breadcrumbs: [{ title: 'Admin Panel', href: '/admin' }],
};
