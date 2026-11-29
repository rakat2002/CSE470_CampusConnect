import { Head, Link, router } from '@inertiajs/react';
import { AlertTriangle, Mail, Phone } from 'lucide-react';
import { BorrowError, BorrowHeader, days, formatDate, ItemImage, StatusBadge } from '@/components/borrow-ui';
import type { BorrowStatus } from '@/components/borrow-ui';
import { Button } from '@/components/ui/button';

interface MyRequest {
    id: number;
    status: BorrowStatus;
    start_date: string;
    return_date: string;
    days_left: number | null;
    message: string | null;
    approver_note: string | null;
    item_name: string | null;
    item_category: string | null;
    item_image: string | null;
    owner_type: 'university' | 'student' | null;
    owner_name: string | null;
    owner_contact: { email: string; phone: string | null } | null;
}

const ACTIVE: BorrowStatus[] = ['requested', 'approved', 'borrowed', 'overdue'];

// What the borrower should do next, for each status
function nextStep(request: MyRequest) {
    switch (request.status) {
        case 'requested':
            return 'Waiting for the owner to approve.';
        case 'approved':
            return request.owner_type === 'university' ? 'Approved. Collect it from the admin desk.' : 'Approved. Contact the owner to collect it.';
        case 'borrowed':
            return request.days_left === 0 ? 'Return it today.' : `Return in ${days(request.days_left ?? 0)}.`;
        case 'overdue':
            return `Overdue by ${days(Math.abs(request.days_left ?? 0))}. Please return it now.`;
        default:
            return null;
    }
}

function RequestCard({ request }: { request: MyRequest }) {
    function cancel() {
        if (!window.confirm(`Cancel your request for ${request.item_name}?`)) return;

        router.patch(`/borrow-requests/${request.id}/cancel`, {}, { preserveScroll: true });
    }

    const step = nextStep(request);

    return (
        <article className={`flex gap-4 rounded-xl border bg-card p-4 shadow-sm ${request.status === 'overdue' ? 'border-destructive' : ''}`}>
            <ItemImage category={request.item_category ?? 'Other'} photoUrl={request.item_image} name={request.item_name ?? 'Item'} className="size-24 shrink-0 rounded-lg" />

            <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold">{request.item_name ?? 'Removed item'}</h3>
                    <StatusBadge status={request.status} />
                </div>
                <p className="text-sm text-muted-foreground">
                    From {request.owner_name} · {formatDate(request.start_date)} to {formatDate(request.return_date)}
                </p>
                {step && <p className={`text-sm font-medium ${request.status === 'overdue' ? 'text-destructive dark:text-destructive-foreground' : 'text-brand'}`}>{step}</p>}
                {request.approver_note && <p className="text-sm">Note from the owner: {request.approver_note}</p>}

                {request.owner_contact && (
                    <p className="flex flex-wrap gap-4 text-sm">
                        <span className="flex items-center gap-1">
                            <Mail className="size-4 text-brand" /> {request.owner_contact.email}
                        </span>
                        {request.owner_contact.phone && (
                            <span className="flex items-center gap-1">
                                <Phone className="size-4 text-brand" /> {request.owner_contact.phone}
                            </span>
                        )}
                    </p>
                )}

                {(request.status === 'requested' || request.status === 'approved') && (
                    <div>
                        <Button size="sm" variant="outline" className="mt-2" onClick={cancel}>
                            Cancel request
                        </Button>
                    </div>
                )}
            </div>
        </article>
    );
}

export default function BorrowMine({ requests }: { requests: MyRequest[] }) {
    const active = requests.filter((request) => ACTIVE.includes(request.status));
    const history = requests.filter((request) => !ACTIVE.includes(request.status));
    const overdue = requests.filter((request) => request.status === 'overdue');

    return (
        <>
            <Head title="My borrowing" />

            <div className="flex flex-col gap-6 p-6">
                <BorrowHeader active="mine" />
                <BorrowError />

                {/* In-app reminder for overdue items */}
                {overdue.length > 0 && (
                    <div className="flex items-start gap-3 rounded-lg border border-destructive bg-destructive/10 p-4 text-sm text-destructive dark:text-destructive-foreground">
                        <AlertTriangle className="mt-0.5 size-5 shrink-0" />
                        <p>
                            Reminder: {overdue.map((request) => request.item_name).join(', ')} {overdue.length === 1 ? 'is' : 'are'} past the return date. Please return{' '}
                            {overdue.length === 1 ? 'it' : 'them'} as soon as possible.
                        </p>
                    </div>
                )}

                <section>
                    <h2 className="mb-3 text-lg font-semibold">Active</h2>
                    {active.length === 0 ? (
                        <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                            You are not borrowing anything right now.{' '}
                            <Link href="/borrow" className="font-medium text-brand underline-offset-4 hover:underline">
                                Browse the catalog
                            </Link>
                        </p>
                    ) : (
                        <div className="grid gap-3 lg:grid-cols-2">
                            {active.map((request) => (
                                <RequestCard key={request.id} request={request} />
                            ))}
                        </div>
                    )}
                </section>

                {history.length > 0 && (
                    <section>
                        <h2 className="mb-3 text-lg font-semibold">History</h2>
                        <div className="grid gap-3 lg:grid-cols-2">
                            {history.map((request) => (
                                <RequestCard key={request.id} request={request} />
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </>
    );
}

BorrowMine.layout = {
    breadcrumbs: [
        { title: 'Borrowing Hub', href: '/borrow' },
        { title: 'My borrowing', href: '/borrow/my' },
    ],
};
