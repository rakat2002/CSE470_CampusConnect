
import { Head, router } from '@inertiajs/react';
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

type PendingStudyBuddyPost = {
    id: number;
    title: string;
    course: string;
    description: string;
    partner_type: string;
    study_preference: string;
    availability: string | null;
    partners_needed: number;
    created_at: string;
    user: Person;
};

type Props = {
    stats?: {
        pendingListings: number;
        pendingDonors: number;
        liveListings: number;
        approvedDonors: number;
        pendingStudyBuddyPosts: number;
    };
    listings?: PendingListing[];
    donors?: PendingDonor[];
    studyBuddyPosts?: PendingStudyBuddyPost[];
};

function StatCard({
    label,
    value,
    tone,
}: {
    label: string;
    value: number;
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
}: Props) {
    const dashboardStats = stats ?? {
        pendingListings: 0,
        pendingDonors: 0,
        liveListings: 0,
        approvedDonors: 0,
        pendingStudyBuddyPosts: 0,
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

    return (
        <>
            <Head title="Admin Panel" />

            <div className="space-y-8 p-4">
                {/* Dashboard heading */}
                <div>
                    <h1 className="text-2xl font-semibold">
                        🛡️ Admin Panel
                    </h1>

                    <p className="text-sm text-muted-foreground">
                        Review marketplace listings, blood donor registrations,
                        and Study Buddy posts.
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
                        label="Study Buddy posts waiting"
                        value={dashboardStats.pendingStudyBuddyPosts}
                        tone="text-blue-600"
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
                </div>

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
                                                e.currentTarget.style.display = 'none';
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
                                            {d.last_donation_date ?? 'not given'}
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

                {/* Pending Study Buddy posts */}
                <section>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h2 className="text-lg font-semibold">
                                📚 Pending Study Buddy posts
                            </h2>

                            <p className="text-sm text-muted-foreground">
                                Review student posts before publishing them in
                                Discover.
                            </p>
                        </div>

                        <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700">
                            {studyBuddyPosts.length} pending
                        </span>
                    </div>

                    {studyBuddyPosts.length === 0 ? (
                        <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">
                            No Study Buddy posts waiting for approval 🎉
                        </p>
                    ) : (
                        <div className="grid gap-4 lg:grid-cols-2">
                            {studyBuddyPosts.map((post) => (
                                <div
                                    key={post.id}
                                    className="rounded-2xl border bg-card p-5 shadow-sm"
                                >
                                    <div className="mb-3 flex items-start justify-between gap-2">
                                        <div>
                                            <h3 className="font-semibold">
                                                {post.title}
                                            </h3>

                                            <p className="text-sm font-medium text-blue-600">
                                                {post.course}
                                            </p>
                                        </div>

                                        <span className="shrink-0 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                                            Pending
                                        </span>
                                    </div>

                                    <p className="mb-4 whitespace-pre-wrap text-sm text-muted-foreground">
                                        {post.description}
                                    </p>

                                    <div className="mb-4 grid gap-2 rounded-xl bg-muted/50 p-3 text-sm sm:grid-cols-2">
                                        <p>
                                            <strong>Partner type:</strong>{' '}
                                            {post.partner_type === 'one_to_one'
                                                ? 'One-to-one'
                                                : 'Group'}
                                        </p>

                                        <p>
                                            <strong>Study mode:</strong>{' '}
                                            {post.study_preference.replace(
                                                '_',
                                                ' ',
                                            )}
                                        </p>

                                        <p>
                                            <strong>Partners needed:</strong>{' '}
                                            {post.partners_needed}
                                        </p>

                                        <p>
                                            <strong>Availability:</strong>{' '}
                                            {post.availability || 'Not specified'}
                                        </p>
                                    </div>

                                    <p className="mb-4 text-xs text-muted-foreground">
                                        Posted by {post.user.name} (
                                        {post.user.student_id},{' '}
                                        {post.user.department})
                                    </p>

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
            </div>
        </>
    );
}

AdminDashboard.layout = {
    breadcrumbs: [{ title: 'Admin Panel', href: '/admin' }],
};
