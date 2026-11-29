
import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type ListingCard = {
    id: number;
    name: string;
    description: string;
    price: string;
    category: string;
    condition: string;
    image_url: string | null;
    seller: string;
    department: string;
    is_mine: boolean;
    posted: string;
};

type Props = {
    listings: ListingCard[];
    filters: {
        search?: string;
        category?: string;
        min_price?: string;
        max_price?: string;
    };
    categories: string[];
};

export default function MarketplaceIndex({
    listings,
    filters,
    categories,
}: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [category, setCategory] = useState(filters.category ?? '');
    const [minPrice, setMinPrice] = useState(filters.min_price ?? '');
    const [maxPrice, setMaxPrice] = useState(filters.max_price ?? '');

    function submit(e: FormEvent) {
        e.preventDefault();

        router.get(
            '/marketplace',
            {
                search,
                category,
                min_price: minPrice,
                max_price: maxPrice,
            },
            {
                preserveState: true,
                preserveScroll: true,
            },
        );
    }

    function clear() {
        setSearch('');
        setCategory('');
        setMinPrice('');
        setMaxPrice('');

        router.get('/marketplace', {}, {
            preserveState: true,
            preserveScroll: true,
        });
    }

    function messageSeller(listingId: number) {
        router.post(`/marketplace/${listingId}/conversations`);
    }

    return (
        <>
            <Head title="Campus Marketplace" />

            <div className="space-y-6 p-4 md:p-6">

                {/* Page heading */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            Campus Marketplace
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Buy and sell items within your campus community.
                            Pay in person — no online payment required.
                        </p>
                    </div>

                    <div className="flex gap-2">
                        <Link href="/inbox">
                            <Button variant="outline">
                                My Inbox
                            </Button>
                        </Link>

                        <Link href="/marketplace/create">
                            <Button>
                                + Sell an item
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
                        <h2 className="font-semibold">Find an item</h2>
                        <p className="text-sm text-muted-foreground">
                            Search products or filter by category and price.
                        </p>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
                        <div className="min-w-0 flex-1">
                            <label
                                htmlFor="marketplace-search"
                                className="mb-1.5 block text-sm font-medium"
                            >
                                Search
                            </label>
                            <Input
                                id="marketplace-search"
                                placeholder="Search by item name..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>

                        <div className="min-w-0 flex-1">
                            <label
                                htmlFor="marketplace-category"
                                className="mb-1.5 block text-sm font-medium"
                            >
                                Category
                            </label>
                            <select
                                id="marketplace-category"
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

                        <div className="w-full sm:w-28">
                            <label
                                htmlFor="min-price"
                                className="mb-1.5 block text-sm font-medium"
                            >
                                Min price (৳)
                            </label>
                            <Input
                                id="min-price"
                                type="number"
                                min="0"
                                placeholder="Min"
                                value={minPrice}
                                onChange={(e) => setMinPrice(e.target.value)}
                            />
                        </div>

                        <div className="w-full sm:w-28">
                            <label
                                htmlFor="max-price"
                                className="mb-1.5 block text-sm font-medium"
                            >
                                Max price (৳)
                            </label>
                            <Input
                                id="max-price"
                                type="number"
                                min="0"
                                placeholder="Max"
                                value={maxPrice}
                                onChange={(e) => setMaxPrice(e.target.value)}
                            />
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

                {/* Listing count */}
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold">
                        Available Items
                    </h2>
                    <span className="text-sm text-muted-foreground">
                        {listings.length} {listings.length === 1 ? 'item' : 'items'} found
                    </span>
                </div>

                {/* Product listings */}
                {listings.length === 0 ? (
                    <div className="rounded-xl border border-dashed p-10 text-center">
                        <h3 className="font-semibold">
                            No items found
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
                        {listings.map((l) => (
                            <div
                                key={l.id}
                                className="flex flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition-shadow hover:shadow-md"
                            >
                                {/* Product image */}
                                {l.image_url ? (
                                    <img
                                        src={l.image_url}
                                        alt={l.name}
                                        className="h-48 w-full bg-muted object-cover"
                                    />
                                ) : (
                                    <div className="flex h-48 w-full items-center justify-center bg-muted text-sm text-muted-foreground">
                                        No product photo
                                    </div>
                                )}

                                <div className="flex flex-1 flex-col p-4">

                                    {/* Name and price */}
                                    <div className="mb-3 flex items-start justify-between gap-2">
                                        <h3 className="line-clamp-2 font-semibold">
                                            {l.name}
                                        </h3>

                                        <span className="whitespace-nowrap text-lg font-bold text-emerald-600">
                                            ৳{l.price}
                                        </span>
                                    </div>

                                    {/* Product badges */}
                                    <div className="mb-3 flex flex-wrap gap-2 text-xs">
                                        <span className="rounded-full bg-muted px-2.5 py-1">
                                            {l.category}
                                        </span>

                                        <span className="rounded-full bg-muted px-2.5 py-1">
                                            {l.condition}
                                        </span>

                                        {l.is_mine && (
                                            <span className="rounded-full bg-blue-100 px-2.5 py-1 font-medium text-blue-800">
                                                Your listing
                                            </span>
                                        )}
                                    </div>

                                    {/* Description */}
                                    <p className="mb-4 line-clamp-3 flex-1 text-sm leading-relaxed text-muted-foreground">
                                        {l.description}
                                    </p>

                                    {/* Seller information */}
                                    <div className="border-t pt-3">
                                        <p className="text-sm">
                                            Seller: <span className="font-medium">
                                                {l.seller}
                                            </span>
                                        </p>

                                        <div className="mt-1 flex items-center justify-between gap-2">
                                            <span className="text-xs text-muted-foreground">
                                                {l.department}
                                            </span>

                                            <span className="text-xs text-muted-foreground">
                                                {l.posted}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Message seller */}
                                    {!l.is_mine && (
                                        <Button
                                            type="button"
                                            className="mt-4 w-full"
                                            onClick={() => messageSeller(l.id)}
                                        >
                                            <span className="mr-2">💬</span>
                                            Message Seller
                                        </Button>
                                    )}

                                    {l.is_mine && (
                                        <div className="mt-4 rounded-lg bg-muted py-2 text-center text-sm text-muted-foreground">
                                            This is your listing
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

MarketplaceIndex.layout = {
    breadcrumbs: [
        { title: 'Marketplace', href: '/marketplace' },
    ],
};
