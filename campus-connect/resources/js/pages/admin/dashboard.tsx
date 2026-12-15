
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

type PendingLostFoundItem = {
    id: number;
    type: 'lost' | 'found';
    title: string;
    description: string;
    category: string;
    location: string;
    event_date: string;
    image_url: string | null;
    user: Person;
};

type Props = {
    stats: {
        pendingListings: number;
        pendingDonors: number;
        liveListings: number;
        approvedDonors: number;
        pendingStudyBuddyPosts: number;
        pendingLostFoundItems: number;
    };
    listings: PendingListing[];
    donors: PendingDonor[];
    studyBuddyPosts: any[];
    lostFoundItems: PendingLostFoundItem[];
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
    listings,
    donors,
    lostFoundItems,
}: Props) {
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
                        Review marketplace listings, blood donor
                        registrations, and Lost & Found submissions.
                    </p>
                </div>

                {/* Dashboard statistics */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <StatCard
                        label="Listings waiting"
                        value={stats.pendingListings}
                        tone="text-amber-600"
                    />

                    <StatCard
                        label="Donors waiting"
                        value={stats.pendingDonors}
                        tone="text-amber-600"
                    />

                    <StatCard
                        label="Live listings"
                        value={stats.liveListings}
                        tone="text-emerald-600"
                    />

                    <StatCard
                        label="Approved donors"
                        value={stats.approvedDonors}
                        tone="text-red-600"
                    />

                    <StatCard
                        label="Lost & Found reports waiting"
                        value={stats.pendingLostFoundItems}
                        tone="text-amber-600"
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
                                            <p>
                                                {item.user.student_id} ·{' '}
                                                {item.user.department}
                                            </p>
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
