import { Head, router } from '@inertiajs/react';
import { AlertTriangle, Mail, Phone, Plus } from 'lucide-react';
import { useState } from 'react';
import BorrowItemForm from '@/components/borrow-item-form';
import { BorrowError, BorrowHeader, days, formatDate, ItemImage, OwnerBadge, StatusBadge } from '@/components/borrow-ui';
import type { BorrowStatus } from '@/components/borrow-ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface DeskItem {
    id: number;
    name: string;
    category: string;
    description: string | null;
    image_url: string | null;
    owner_type: 'university' | 'student';
    total_quantity: number;
    available_quantity: number;
    max_borrow_days: number;
}

interface DeskRequest {
    id: number;
    status: BorrowStatus;
    start_date: string;
    return_date: string;
    days_left: number | null;
    message: string | null;
    approver_note: string | null;
    item_id: number;
    item_name: string;
    item_available: number;
    borrower_name: string;
    borrower_student_id: string;
    borrower_department: string;
    borrower_contact: { email: string; phone: string | null } | null;
    is_own_request: boolean;
}

interface Props {
    items: DeskItem[];
    requests: DeskRequest[];
    categories: string[];
    maxDaysLimit: number;
    minUniversityDays: number;
    isAdmin: boolean;
}

function RequestRow({ request }: { request: DeskRequest }) {
    const [note, setNote] = useState('');
    const act = (action: string, data = {}) => router.patch(`/borrow-requests/${request.id}/${action}`, data, { preserveScroll: true });

    return (
        <article className={`rounded-xl border bg-card p-4 shadow-sm ${request.status === 'overdue' ? 'border-destructive' : ''}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                    <h3 className="font-semibold">{request.item_name}</h3>
                    <p className="text-sm text-muted-foreground">
                        {request.borrower_name} ({request.borrower_student_id}, {request.borrower_department})
                    </p>
                </div>
                <StatusBadge status={request.status} />
            </div>

            <p className="mt-2 text-sm">
                {formatDate(request.start_date)} to {formatDate(request.return_date)}
                {request.status === 'borrowed' && request.days_left !== null && ` · due in ${days(request.days_left)}`}
                {request.status === 'overdue' && request.days_left !== null && (
                    <span className="font-medium text-destructive dark:text-destructive-foreground"> · {days(Math.abs(request.days_left))} late</span>
                )}
            </p>
            {request.message && <p className="mt-1 text-sm text-muted-foreground">"{request.message}"</p>}

            {request.borrower_contact && (
                <p className="mt-2 flex flex-wrap gap-4 text-sm">
                    <span className="flex items-center gap-1">
                        <Mail className="size-4 text-brand" /> {request.borrower_contact.email}
                    </span>
                    {request.borrower_contact.phone && (
                        <span className="flex items-center gap-1">
                            <Phone className="size-4 text-brand" /> {request.borrower_contact.phone}
                        </span>
                    )}
                </p>
            )}

            {/* Admins are also students: their own request goes to another admin */}
            {request.is_own_request ? (
                <p className="mt-3 text-sm text-muted-foreground">This is your own request. Another admin must handle it.</p>
            ) : (
            <div className="mt-3 flex flex-wrap items-center gap-2">
                {request.status === 'requested' && (
                    <>
                        <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Note to the student (optional)" className="h-8 max-w-xs" />
                        <Button
                            size="sm"
                            disabled={request.item_available < 1}
                            className="bg-brand text-brand-foreground hover:bg-brand/90"
                            onClick={() => act('approve', { note })}
                        >
                            Approve
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => act('reject', { note })}>
                            Reject
                        </Button>
                        {request.item_available < 1 && <span className="text-xs text-muted-foreground">No units left to approve</span>}
                    </>
                )}
                {request.status === 'approved' && (
                    <Button size="sm" className="bg-brand text-brand-foreground hover:bg-brand/90" onClick={() => act('borrowed')}>
                        Mark as picked up
                    </Button>
                )}
                {(request.status === 'borrowed' || request.status === 'overdue') && (
                    <Button size="sm" className="bg-gold text-gold-foreground hover:bg-gold/90" onClick={() => act('returned')}>
                        Mark as returned
                    </Button>
                )}
            </div>
            )}
        </article>
    );
}

function Section({ title, requests, empty }: { title: string; requests: DeskRequest[]; empty?: string }) {
    if (requests.length === 0 && !empty) return null;

    return (
        <section>
            <h2 className="mb-3 text-lg font-semibold">
                {title} <span className="text-sm font-normal text-muted-foreground">({requests.length})</span>
            </h2>
            {requests.length === 0 ? (
                <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">{empty}</p>
            ) : (
                <div className="grid gap-3 lg:grid-cols-2">
                    {requests.map((request) => (
                        <RequestRow key={request.id} request={request} />
                    ))}
                </div>
            )}
        </section>
    );
}

export default function BorrowDesk({ items, requests, categories, maxDaysLimit, minUniversityDays, isAdmin }: Props) {
    // null = no form, 'new' = add form, a number = editing that item
    const [formFor, setFormFor] = useState<'new' | number | null>(null);

    const byStatus = (...statuses: BorrowStatus[]) => requests.filter((request) => statuses.includes(request.status));
    const overdue = byStatus('overdue');

    function remove(item: DeskItem) {
        if (!window.confirm(`Remove ${item.name} from the Borrowing Hub?`)) return;

        router.delete(`/borrow/items/${item.id}`, { preserveScroll: true });
    }

    return (
        <>
            <Head title="Lending desk" />

            <div className="flex flex-col gap-6 p-6">
                <BorrowHeader active="desk" />
                <BorrowError />

                <p className="text-sm text-muted-foreground">
                    {isAdmin
                        ? 'You approve requests for university items and for anything you lend yourself. Your own requests go to another admin.'
                        : 'Requests for the items you lend appear here. You approve them, then mark them picked up and returned.'}
                </p>

                {/* In-app reminder for overdue items */}
                {overdue.length > 0 && (
                    <div className="flex items-start gap-3 rounded-lg border border-destructive bg-destructive/10 p-4 text-sm text-destructive dark:text-destructive-foreground">
                        <AlertTriangle className="mt-0.5 size-5 shrink-0" />
                        <p>
                            Reminder: {overdue.length} item{overdue.length === 1 ? ' is' : 's are'} overdue. Contact the borrower{overdue.length === 1 ? '' : 's'} below.
                        </p>
                    </div>
                )}

                <Section title="Overdue" requests={overdue} />
                <Section title="New requests" requests={byStatus('requested')} empty="No new requests." />
                <Section title="Waiting for pickup" requests={byStatus('approved')} />
                <Section title="Borrowed now" requests={byStatus('borrowed')} />

                {/* ===== Items ===== */}
                <section>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-lg font-semibold">{isAdmin ? 'University items and your items' : 'Your items'}</h2>
                        {formFor !== 'new' && (
                            <Button onClick={() => setFormFor('new')} className="bg-brand text-brand-foreground hover:bg-brand/90">
                                <Plus /> {isAdmin ? 'Add an item' : 'Lend an item'}
                            </Button>
                        )}
                    </div>

                    {formFor === 'new' && (
                        <div className="mb-4">
                            <BorrowItemForm categories={categories} maxDaysLimit={maxDaysLimit} minUniversityDays={minUniversityDays} withQuantity={false} canChooseOwner={isAdmin} onDone={() => setFormFor(null)} />
                        </div>
                    )}

                    {items.length === 0 ? (
                        <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">You have not listed any items yet.</p>
                    ) : (
                        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                            {items.map((item) =>
                                formFor === item.id ? (
                                    <div key={item.id} className="md:col-span-2 xl:col-span-3">
                                        <BorrowItemForm
                                            item={item}
                                            categories={categories}
                                            maxDaysLimit={maxDaysLimit} minUniversityDays={minUniversityDays}
                                            withQuantity={item.owner_type === 'university'}
                                            onDone={() => setFormFor(null)}
                                        />
                                    </div>
                                ) : (
                                    <article key={item.id} className="flex gap-3 rounded-xl border bg-card p-3 shadow-sm">
                                        <ItemImage category={item.category} photoUrl={item.image_url} name={item.name} className="size-20 shrink-0 rounded-lg" />
                                        <div className="flex min-w-0 flex-1 flex-col">
                                            <div className="flex items-start justify-between gap-2">
                                                <h3 className="leading-snug font-semibold">{item.name}</h3>
                                                <OwnerBadge ownerType={item.owner_type} />
                                            </div>
                                            <p className="text-sm text-muted-foreground">
                                                {item.available_quantity} of {item.total_quantity} available · up to {days(item.max_borrow_days)}
                                            </p>
                                            <div className="mt-auto flex gap-2 pt-2">
                                                <Button size="sm" variant="outline" onClick={() => setFormFor(item.id)}>
                                                    Edit
                                                </Button>
                                                <Button size="sm" variant="destructive" onClick={() => remove(item)}>
                                                    Remove
                                                </Button>
                                            </div>
                                        </div>
                                    </article>
                                ),
                            )}
                        </div>
                    )}
                </section>

                <Section title="History" requests={byStatus('returned', 'rejected', 'cancelled')} />
            </div>
        </>
    );
}

BorrowDesk.layout = {
    breadcrumbs: [
        { title: 'Borrowing Hub', href: '/borrow' },
        { title: 'Lending desk', href: '/borrow/desk' },
    ],
};
