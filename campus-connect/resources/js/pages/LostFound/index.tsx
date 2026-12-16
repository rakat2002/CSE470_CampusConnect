 
import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type LostFoundItem = {
    id: number;
    type: 'lost' | 'found';
    title: string;
    description: string;
    category: string;
    location: string;
    event_date: string;
    image_url: string | null;
    student: string;
    department: string | null;
    is_mine: boolean;
    posted: string;
};

type Props = {
    items: LostFoundItem[];
    filters: {
        search?: string;
        type?: string;
        category?: string;
    };
    categories: string[];
};

export default function LostFoundIndex({
    items,
    filters,
    categories,
}: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [type, setType] = useState(filters.type ?? '');
    const [category, setCategory] = useState(filters.category ?? '');

    function submit(e: FormEvent) {
        e.preventDefault();

        router.get(
            '/lost-found',
            { search, type, category },
            {
                preserveState: true,
                preserveScroll: true,
            },
        );
    }

    function clear() {
        setSearch('');
        setType('');
        setCategory('');

        router.get('/lost-found', {}, {
            preserveState: true,
            preserveScroll: true,
        });
    }

    function claimItem(itemId: number) {
        const message = window.prompt(
            'Explain why you believe this item belongs to you:',
        );

        if (!message || !message.trim()) {
            return;
        }

        router.post(`/lost-found/${itemId}/claim`, {
            message: message.trim(),
        });
    }

    return (
        <>
            <Head title="Lost & Found" />

            <div className="space-y-6 p-4 md:p-6">
                {/* Page heading */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            Campus Lost & Found
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Lost something or found an item on campus?
                            Help reconnect belongings with their owners.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <Link href="/lost-found/mine">
                            <Button variant="outline">
                                My Reports
                            </Button>
                        </Link>

                        <Link href="/lost-found/create">
                            <Button>
                                + Report an Item
                            </Button>
                        </Link>
                    </div>
                </div>

                {/* Search and filters */}
                <form
                    onSubmit={submit}
                    className="rounded-xl border bg-card p-4 shadow-sm"
                >
                    <div className="mb-3">
                        <h2 className="font-semibold">
                            Find a Lost or Found Item
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            Search by item name, description, or location.
                        </p>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
                        <div className="min-w-0 flex-1">
                            <label
                                htmlFor="lost-found-search"
                                className="mb-1.5 block text-sm font-medium"
                            >
                                Search
                            </label>
                            <Input
                                id="lost-found-search"
                                placeholder="Search for an item..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>

                        <div className="min-w-0 flex-1">
                            <label
                                htmlFor="lost-found-type"
                                className="mb-1.5 block text-sm font-medium"
                            >
                                Report Type
                            </label>
                            <select
                                id="lost-found-type"
                                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                                value={type}
                                onChange={(e) => setType(e.target.value)}
                            >
                                <option value="">Lost and Found</option>
                                <option value="lost">Lost Items</option>
                                <option value="found">Found Items</option>
                            </select>
                        </div>

                        <div className="min-w-0 flex-1">
                            <label
                                htmlFor="lost-found-category"
                                className="mb-1.5 block text-sm font-medium"
                            >
                                Category
                            </label>
                            <select
                                id="lost-found-category"
                                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                            >
                                <option value="">All categories</option>
                                {categories.map((c) => (
                                    <option key={c} value={c}>
                                        {c}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="flex gap-2">
                            <Button type="submit">
                                Search
                            </Button>

                            <Button
                                type="button"
                                variant="outline"
                                onClick={clear}
                            >
                                Clear
                            </Button>
                        </div>
                    </div>
                </form>

                {/* Item count */}
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold">
                        Campus Reports
                    </h2>

                    <span className="text-sm text-muted-foreground">
                        {items.length} {items.length === 1 ? 'report' : 'reports'} found
                    </span>
                </div>

                {/* Items */}
                {items.length === 0 ? (
                    <div className="rounded-xl border border-dashed p-10 text-center">
                        <h3 className="font-semibold">
                            No reports found
                        </h3>

                        <p className="mt-1 text-sm text-muted-foreground">
                            Try changing your search or filters.
                        </p>

                        <Button
                            type="button"
                            variant="outline"
                            className="mt-4"
                            onClick={clear}
                        >
                            Clear filters
                        </Button>
                    </div>
                ) : (
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {items.map((item) => (
                            <div
                                key={item.id}
                                className="flex flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition-shadow hover:shadow-md"
                            >
                                {/* Item image */}
                                {item.image_url ? (
                                    <img
                                        src={item.image_url}
                                        alt={item.title}
                                        className="h-48 w-full bg-muted object-cover"
                                    />
                                ) : (
                                    <div className="flex h-48 w-full items-center justify-center bg-muted text-sm text-muted-foreground">
                                        No item photo
                                    </div>
                                )}

                                <div className="flex flex-1 flex-col p-4">
                                    {/* Title */}
                                    <div className="mb-3 flex items-start justify-between gap-2">
                                        <h3 className="line-clamp-2 font-semibold">
                                            {item.title}
                                        </h3>

                                        <span
                                            className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                                                item.type === 'lost'
                                                    ? 'bg-red-100 text-red-700'
                                                    : 'bg-emerald-100 text-emerald-700'
                                            }`}
                                        >
                                            {item.type === 'lost' ? 'LOST' : 'FOUND'}
                                        </span>
                                    </div>

                                    {/* Category and ownership */}
                                    <div className="mb-3 flex flex-wrap gap-2 text-xs">
                                        <span className="rounded-full bg-muted px-2.5 py-1">
                                            {item.category}
                                        </span>

                                        {item.is_mine && (
                                            <span className="rounded-full bg-blue-100 px-2.5 py-1 font-medium text-blue-800">
                                                Your report
                                            </span>
                                        )}
                                    </div>

                                    {/* Description */}
                                    <p className="mb-4 line-clamp-3 flex-1 text-sm leading-relaxed text-muted-foreground">
                                        {item.description}
                                    </p>

                                    {/* Item information */}
                                    <div className="space-y-2 border-t pt-3">
                                        <p className="text-sm">
                                            <span className="font-medium">Location:</span>{' '}
                                            {item.location}
                                        </p>

                                        <p className="text-sm">
                                            <span className="font-medium">Date:</span>{' '}
                                            {item.event_date}
                                        </p>

                                        <p className="text-sm">
                                            <span className="font-medium">Reported by:</span>{' '}
                                            {item.student}
                                        </p>

                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs text-muted-foreground">
                                                {item.department ?? 'Department not provided'}
                                            </span>

                                            <span className="text-xs text-muted-foreground">
                                                {item.posted}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Claim button */}
                                    {item.type === 'found' && !item.is_mine && (
                                        <Button
                                            type="button"
                                            className="mt-4 w-full"
                                            onClick={() => claimItem(item.id)}
                                        >
                                            Claim This Item
                                        </Button>
                                    )}

                                    {item.is_mine && (
                                        <div className="mt-4 rounded-lg bg-muted py-2 text-center text-sm text-muted-foreground">
                                            This is your report
                                        </div>
                                    )}

                                    {item.type === 'lost' && !item.is_mine && (
                                        <div className="mt-4 rounded-lg bg-muted py-2 text-center text-sm text-muted-foreground">
                                            Contact the reporter if you have information
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}

LostFoundIndex.layout = {
    breadcrumbs: [
        { title: 'Lost & Found', href: '/lost-found' },
    ],
};
