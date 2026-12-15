
import { Head, Link, router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';

type Claim = {
    id: number;
    claimant_id: number;
    message: string;
    status: 'pending' | 'accepted' | 'rejected';
    rejection_reason: string | null;
    claimant: {
        name: string;
        department: string | null;
    };
    conversation: {
        id: number;
    } | null;
};

type LostFoundItem = {
    id: number;
    type: 'lost' | 'found';
    title: string;
    description: string;
    category: string;
    location: string;
    event_date: string;
    image: string | null;
    status: 'pending' | 'approved' | 'rejected' | 'resolved';
    rejection_reason: string | null;
    claims: Claim[];
};

type Props = {
    items: LostFoundItem[];
};

export default function MyLostFoundReports({ items }: Props) {
    function remove(id: number) {
        if (confirm('Are you sure you want to delete this report?')) {
            router.delete(`/lost-found/${id}`, {
                preserveScroll: true,
            });
        }
    }

    function resolve(id: number) {
        if (
            confirm(
                'Are you sure you want to mark this lost item as resolved?',
            )
        ) {
            router.patch(
                `/lost-found/${id}/resolve`,
                {},
                { preserveScroll: true },
            );
        }
    }

    function acceptClaim(claimId: number) {
        if (
            confirm(
                'Are you sure this student is the rightful owner? Accept this claim?',
            )
        ) {
            router.patch(
                `/lost-found/claims/${claimId}/accept`,
                {},
                { preserveScroll: true },
            );
        }
    }

    function rejectClaim(claimId: number) {
        if (
            confirm(
                'Are you sure you want to reject this claim?',
            )
        ) {
            router.patch(
                `/lost-found/claims/${claimId}/reject`,
                {},
                { preserveScroll: true },
            );
        }
    }

    function statusBadge(status: LostFoundItem['status']) {
        switch (status) {
            case 'pending':
                return (
                    <span className="rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-800">
                        Waiting for approval
                    </span>
                );
            case 'approved':
                return (
                    <span className="rounded-full bg-emerald-100 px-2 py-1 text-xs text-emerald-800">
                        Approved / Live
                    </span>
                );
            case 'rejected':
                return (
                    <span className="rounded-full bg-red-100 px-2 py-1 text-xs text-red-800">
                        Rejected
                    </span>
                );
            case 'resolved':
                return (
                    <span className="rounded-full bg-gray-200 px-2 py-1 text-xs text-gray-700">
                        Resolved
                    </span>
                );
        }
    }

    function claimStatusBadge(status: Claim['status']) {
        switch (status) {
            case 'pending':
                return (
                    <span className="rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-800">
                        Waiting for your decision
                    </span>
                );
            case 'accepted':
                return (
                    <span className="rounded-full bg-emerald-100 px-2 py-1 text-xs text-emerald-800">
                        Accepted
                    </span>
                );
            case 'rejected':
                return (
                    <span className="rounded-full bg-red-100 px-2 py-1 text-xs text-red-800">
                        Rejected
                    </span>
                );
        }
    }

    return (
        <>
            <Head title="My Lost & Found Reports" />

            <div className="p-4">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-semibold">
                            My Lost & Found Reports
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Manage your reports and communicate with students who claim your found items.
                        </p>
                    </div>

                    <Link href="/lost-found/create">
                        <Button>+ Create report</Button>
                    </Link>
                </div>

                {items.length === 0 ? (
                    <div className="rounded-xl border p-8 text-center">
                        <h2 className="font-semibold">
                            You have not submitted any reports yet.
                        </h2>
                        <p className="mt-2 text-sm text-muted-foreground">
                            Report a lost or found item to get started.
                        </p>
                        <Link href="/lost-found/create">
                            <Button className="mt-4">
                                Create your first report
                            </Button>
                        </Link>
                    </div>
                ) : (
                    <div className="grid gap-5">
                        {items.map((item) => (
                            <div
                                key={item.id}
                                className="rounded-xl border bg-card p-4 shadow-sm"
                            >
                                <div className="flex flex-col gap-4 sm:flex-row">
                                    {item.image && (
                                        <img
                                            src={`/storage/${item.image}`}
                                            alt={item.title}
                                            className="h-36 w-full rounded-lg border object-cover sm:w-40"
                                        />
                                    )}

                                    <div className="min-w-0 flex-1">
                                        <div className="mb-2 flex flex-wrap items-center gap-2">
                                            <span
                                                className={`rounded-full px-2 py-1 text-xs font-medium ${
                                                    item.type === 'lost'
                                                        ? 'bg-red-100 text-red-800'
                                                        : 'bg-blue-100 text-blue-800'
                                                }`}
                                            >
                                                {item.type === 'lost'
                                                    ? 'Lost item'
                                                    : 'Found item'}
                                            </span>

                                            {statusBadge(item.status)}
                                        </div>

                                        <h2 className="text-lg font-semibold">
                                            {item.title}
                                        </h2>

                                        <p className="mt-1 text-sm text-muted-foreground">
                                            {item.category} · {item.location}
                                        </p>

                                        <p className="mt-2 text-sm">
                                            {item.description}
                                        </p>

                                        <p className="mt-2 text-xs text-muted-foreground">
                                            Date: {item.event_date}
                                        </p>

                                        {item.status === 'rejected' &&
                                            item.rejection_reason && (
                                                <p className="mt-2 text-sm text-red-700">
                                                    Reason: {item.rejection_reason}
                                                    {' — '}
                                                    Edit your report to resubmit.
                                                </p>
                                            )}

                                        <div className="mt-4 flex flex-wrap gap-2">
                                            {item.status !== 'resolved' && (
                                                <Link
                                                    href={`/lost-found/${item.id}/edit`}
                                                >
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                    >
                                                        Edit
                                                    </Button>
                                                </Link>
                                            )}

                                            {item.type === 'lost' &&
                                                item.status === 'approved' && (
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() =>
                                                            resolve(item.id)
                                                        }
                                                    >
                                                        Mark resolved
                                                    </Button>
                                                )}

                                            <Button
                                                size="sm"
                                                variant="destructive"
                                                onClick={() =>
                                                    remove(item.id)
                                                }
                                            >
                                                Delete
                                            </Button>
                                        </div>
                                    </div>
                                </div>

                                {/* Claims received on found reports */}
                                {item.type === 'found' && (
                                    <div className="mt-5 border-t pt-4">
                                        <h3 className="mb-3 font-semibold">
                                            Claims received ({item.claims?.length ?? 0})
                                        </h3>

                                        {!item.claims ||
                                        item.claims.length === 0 ? (
                                            <p className="text-sm text-muted-foreground">
                                                No one has claimed this item yet.
                                            </p>
                                        ) : (
                                            <div className="grid gap-3">
                                                {item.claims.map((claim) => (
                                                    <div
                                                        key={claim.id}
                                                        className="rounded-lg bg-muted/50 p-3"
                                                    >
                                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                                            <div>
                                                                <p className="font-medium">
                                                                    {claim.claimant?.name ??
                                                                        'Student'}
                                                                </p>

                                                                {claim.claimant?.department && (
                                                                    <p className="text-xs text-muted-foreground">
                                                                        {claim.claimant.department}
                                                                    </p>
                                                                )}
                                                            </div>

                                                            {claimStatusBadge(
                                                                claim.status,
                                                            )}
                                                        </div>

                                                        <p className="mt-2 text-sm">
                                                            {claim.message}
                                                        </p>

                                                        <div className="mt-3 flex flex-wrap gap-2">
                                                            {claim.conversation && (
                                                                <Link
                                                                    href={`/inbox/${claim.conversation.id}`}
                                                                >
                                                                    <Button
                                                                        size="sm"
                                                                        variant="outline"
                                                                    >
                                                                        💬 Open Conversation
                                                                    </Button>
                                                                </Link>
                                                            )}

                                                            {claim.status === 'pending' &&
                                                                item.status === 'approved' && (
                                                                    <>
                                                                        <Button
                                                                            size="sm"
                                                                            onClick={() =>
                                                                                acceptClaim(
                                                                                    claim.id,
                                                                                )
                                                                            }
                                                                        >
                                                                            ✓ Accept Claim
                                                                        </Button>

                                                                        <Button
                                                                            size="sm"
                                                                            variant="destructive"
                                                                            onClick={() =>
                                                                                rejectClaim(
                                                                                    claim.id,
                                                                                )
                                                                            }
                                                                        >
                                                                            ✕ Reject Claim
                                                                        </Button>
                                                                    </>
                                                                )}
                                                        </div>

                                                        {claim.rejection_reason && (
                                                            <p className="mt-2 text-xs text-red-700">
                                                                Reason: {claim.rejection_reason}
                                                            </p>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        <p className="mt-3 text-xs text-muted-foreground">
                                            Review each claim through Inbox, communicate with the claimant, and decide who should receive the item. Claim decisions are made by you, not the admin.
                                        </p>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}

MyLostFoundReports.layout = {
    breadcrumbs: [
        { title: 'Lost & Found', href: '/lost-found' },
        { title: 'My Reports', href: '/lost-found/mine' },
    ],
};
