import { Head, router, useForm } from '@inertiajs/react';
import { CalendarDays, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import BorrowItemForm from '@/components/borrow-item-form';
import { addDays, BorrowError, BorrowHeader, days, ItemImage, OwnerBadge, StatusBadge } from '@/components/borrow-ui';
import type { BorrowStatus } from '@/components/borrow-ui';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Item {
    id: number;
    name: string;
    category: string;
    description: string | null;
    image_url: string | null;
    owner_type: 'university' | 'student';
    owner_name: string | null;
    owner_department: string | null;
    total_quantity: number;
    available_quantity: number;
    max_borrow_days: number;
    is_mine: boolean;
    can_manage: boolean;
    my_status: BorrowStatus | null;
    can_request: boolean;
}

interface Props {
    items: Item[];
    filters: { search?: string; category?: string; owner?: string; available?: string };
    categories: string[];
    maxDaysLimit: number;
    minUniversityDays: number;
    today: string;
    isAdmin: boolean;
}

const selectClass = 'h-9 rounded-md border border-input bg-background px-3 text-sm shadow-xs';

// The request form inside the item dialog
function RequestForm({ item, today, onDone }: { item: Item; today: string; onDone: () => void }) {
    const form = useForm({
        start_date: today,
        return_date: addDays(today, Math.min(1, item.max_borrow_days)),
        message: '',
    });

    const latestReturn = addDays(form.data.start_date || today, item.max_borrow_days);

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post(`/borrow/items/${item.id}/requests`, { onSuccess: onDone });
    }

    return (
        <form onSubmit={submit} className="grid gap-3 border-t pt-4">
            {(form.errors as Record<string, string>).borrow && (
                <p className="rounded-md bg-destructive/10 p-2 text-sm text-destructive">{(form.errors as Record<string, string>).borrow}</p>
            )}
            <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1">
                    <Label htmlFor="start">Start date</Label>
                    <Input id="start" type="date" min={today} value={form.data.start_date} onChange={(e) => form.setData('start_date', e.target.value)} />
                    {form.errors.start_date && <p className="text-sm text-destructive">{form.errors.start_date}</p>}
                </div>
                <div className="grid gap-1">
                    <Label htmlFor="return">Return date</Label>
                    <Input
                        id="return"
                        type="date"
                        min={form.data.start_date}
                        max={latestReturn}
                        value={form.data.return_date}
                        onChange={(e) => form.setData('return_date', e.target.value)}
                    />
                    {form.errors.return_date && <p className="text-sm text-destructive">{form.errors.return_date}</p>}
                </div>
            </div>
            <p className="text-xs text-muted-foreground">Latest return date for this start: {latestReturn}</p>
            <div className="grid gap-1">
                <Label htmlFor="message">Message (optional)</Label>
                <Input id="message" maxLength={300} value={form.data.message} onChange={(e) => form.setData('message', e.target.value)} placeholder="e.g. Needed for the CSE220 mid-term" />
            </div>
            <Button type="submit" disabled={form.processing} className="bg-brand text-brand-foreground hover:bg-brand/90">
                Send borrowing request
            </Button>
        </form>
    );
}

function unavailableReason(item: Item) {
    if (item.is_mine) return 'This is your item. Manage it from the Lending desk.';
    if (item.my_status) return 'You already have an open request for this item. See My borrowing.';
    if (item.available_quantity < 1) return 'No units are available right now. Check again after a return.';

    return null;
}

export default function BorrowIndex({ items, filters, categories, maxDaysLimit, minUniversityDays, today, isAdmin }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [selected, setSelected] = useState<Item | null>(null);
    const [showForm, setShowForm] = useState(false);

    function applyFilters(changes: Partial<Props['filters']>) {
        const next = { ...filters, search, ...changes };
        const query = Object.fromEntries(Object.entries(next).filter(([, value]) => value));

        router.get('/borrow', query, { preserveState: true, preserveScroll: true, replace: true });
    }

    function submitSearch(event: FormEvent) {
        event.preventDefault();
        applyFilters({});
    }

    return (
        <>
            <Head title="Smart Campus Borrowing Hub" />

            <div className="flex flex-col gap-6 p-6">
                <BorrowHeader active="catalog" />
                <BorrowError />

                {/* ===== Filters ===== */}
                <div className="flex flex-wrap items-end gap-3 border-b pb-5">
                    <div className="grid gap-1">
                        <Label htmlFor="category">Category</Label>
                        <select id="category" className={selectClass} value={filters.category ?? ''} onChange={(e) => applyFilters({ category: e.target.value })}>
                            <option value="">Show all</option>
                            {categories.map((category) => (
                                <option key={category} value={category}>
                                    {category}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="grid gap-1">
                        <Label htmlFor="owner">Lent by</Label>
                        <select id="owner" className={selectClass} value={filters.owner ?? ''} onChange={(e) => applyFilters({ owner: e.target.value })}>
                            <option value="">Everyone</option>
                            <option value="university">University</option>
                            <option value="student">Students</option>
                        </select>
                    </div>
                    <form onSubmit={submitSearch} className="flex gap-2">
                        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search for an item..." className="w-56" />
                        <Button type="submit" variant="outline">
                            <Search /> Search
                        </Button>
                    </form>
                    <label className="flex h-9 items-center gap-2 text-sm">
                        <input
                            type="checkbox"
                            className="size-4 accent-[var(--brand)]"
                            checked={filters.available === '1'}
                            onChange={(e) => applyFilters({ available: e.target.checked ? '1' : '' })}
                        />
                        Available now
                    </label>

                    <div className="ml-auto flex items-center gap-4">
                        <span className="text-sm text-muted-foreground">Showing {items.length} results</span>
                        {!showForm && (
                            <Button onClick={() => setShowForm(true)} className="bg-brand text-brand-foreground hover:bg-brand/90">
                                <Plus /> {isAdmin ? 'Add an item' : 'Lend an item'}
                            </Button>
                        )}
                    </div>
                </div>

                {showForm && <BorrowItemForm categories={categories} maxDaysLimit={maxDaysLimit} minUniversityDays={minUniversityDays} withQuantity={false} canChooseOwner={isAdmin} onDone={() => setShowForm(false)} />}

                {/* ===== Item cards ===== */}
                {items.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">No items match your search.</p>
                ) : (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {items.map((item) => (
                            <article key={item.id} className="flex flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition-shadow hover:shadow-md">
                                <div className="relative">
                                    <ItemImage category={item.category} photoUrl={item.image_url} name={item.name} className="aspect-[4/3]" />
                                    <div className="absolute top-3 left-3">
                                        <OwnerBadge ownerType={item.owner_type} />
                                    </div>
                                    {item.my_status && (
                                        <div className="absolute top-3 right-3">
                                            <StatusBadge status={item.my_status} />
                                        </div>
                                    )}
                                </div>

                                <div className="flex flex-1 flex-col p-4">
                                    <h2 className="text-lg leading-snug font-semibold">{item.name}</h2>
                                    <p className="text-sm text-muted-foreground">
                                        {item.category}
                                        {item.owner_type === 'student' && item.owner_name && ` · ${item.owner_name}`}
                                    </p>

                                    <div className="mt-auto grid gap-1 border-t pt-3 text-sm">
                                        <span className="flex items-center gap-2 font-medium">
                                            <span className={`size-2.5 rounded-full ${item.available_quantity > 0 ? 'bg-brand' : 'bg-destructive'}`} />
                                            {item.available_quantity > 0 ? `${item.available_quantity} of ${item.total_quantity} available` : 'All borrowed'}
                                        </span>
                                        <span className="flex items-center gap-2 text-muted-foreground">
                                            <CalendarDays className="size-4" /> Borrow up to {days(item.max_borrow_days)}
                                        </span>
                                    </div>

                                    <Button variant="outline" className="mt-3 border-brand/40 text-brand hover:bg-brand-soft" onClick={() => setSelected(item)}>
                                        Details &amp; borrow
                                    </Button>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>

            {/* ===== Item details and request form ===== */}
            <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
                {selected && (
                    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle>{selected.name}</DialogTitle>
                            <DialogDescription>
                                {selected.category} · {selected.owner_type === 'university' ? 'University item' : `Lent by ${selected.owner_name} (${selected.owner_department})`}
                            </DialogDescription>
                        </DialogHeader>

                        <ItemImage category={selected.category} photoUrl={selected.image_url} name={selected.name} className="aspect-video rounded-lg" />

                        {selected.description && <p className="text-sm">{selected.description}</p>}

                        <dl className="grid grid-cols-2 gap-3 rounded-lg bg-muted p-3 text-sm">
                            <div>
                                <dt className="text-muted-foreground">Available</dt>
                                <dd className="font-semibold">
                                    {selected.available_quantity} of {selected.total_quantity}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground">Borrow for up to</dt>
                                <dd className="font-semibold">{days(selected.max_borrow_days)}</dd>
                            </div>
                        </dl>

                        {selected.can_request ? (
                            <RequestForm item={selected} today={today} onDone={() => setSelected(null)} />
                        ) : (
                            <p className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">{unavailableReason(selected)}</p>
                        )}
                    </DialogContent>
                )}
            </Dialog>
        </>
    );
}

BorrowIndex.layout = {
    breadcrumbs: [{ title: 'Borrowing Hub', href: '/borrow' }],
};
