import { Head, Link, router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';

type Listing = {
    id: number;
    name: string;
    price: string;
    category: string;
    status: 'pending' | 'available' | 'rejected' | 'sold';
    rejection_reason: string | null;
};

type Props = { listings: Listing[] };

export default function MyListings({ listings }: Props) {
    function markSold(id: number) {
        router.patch(`/marketplace/${id}/sold`, {}, { preserveScroll: true });
    }

    function remove(id: number) {
        if (confirm('Delete this listing?')) {
            router.delete(`/marketplace/${id}`, { preserveScroll: true });
        }
    }

    return (
        <>
            <Head title="My Listings" />
            <div className="space-y-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            My Marketplace Listings
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Track approval status, edit items, or mark sold listings.
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Button asChild variant="outline">
                            <Link href="/marketplace">Browse Marketplace</Link>
                        </Button>
                        <Button asChild>
                            <Link href="/marketplace/create">+ Sell an item</Link>
                        </Button>
                    </div>
                </div>

                {listings.length === 0 ? (
                    <div className="rounded-xl border border-dashed bg-card p-10 text-center text-sm text-muted-foreground">
                        You have not listed anything yet.
                    </div>
                ) : (
                    <div className="overflow-x-auto rounded-2xl border bg-card shadow-sm">
                        <table className="w-full text-sm">
                            <thead className="bg-secondary/70 text-left text-xs uppercase tracking-wide text-secondary-foreground">
                                <tr>
                                    <th className="p-4">Item</th>
                                    <th className="p-4">Category</th>
                                    <th className="p-4">Price</th>
                                    <th className="p-4">Status</th>
                                    <th className="p-4">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {listings.map((l) => (
                                    <tr key={l.id} className="hover:bg-muted/40">
                                        <td className="p-4 font-medium">{l.name}</td>
                                        <td className="p-4 text-muted-foreground">
                                            {l.category}
                                        </td>
                                        <td className="p-4 font-semibold text-[#0052a5] dark:text-blue-400">
                                            ৳{l.price}
                                        </td>

                                        {/* Status Badge */}
                                        <td className="p-4">
                                            {l.status === 'pending' && (
                                                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                                    Waiting for approval
                                                </span>
                                            )}
                                            {l.status === 'available' && (
                                                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                                                    Live
                                                </span>
                                            )}
                                            {l.status === 'sold' && (
                                                <span className="rounded-full bg-zinc-200 px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                                                    Sold
                                                </span>
                                            )}
                                            {l.status === 'rejected' && (
                                                <div>
                                                    <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800 dark:bg-red-950/60 dark:text-red-300">
                                                        Rejected
                                                    </span>
                                                    <p className="mt-1 text-xs text-red-700 dark:text-red-400">
                                                        {l.rejection_reason} — edit to resubmit
                                                    </p>
                                                </div>
                                            )}
                                        </td>

                                        {/* Actions */}
                                        <td className="p-4">
                                            <div className="flex flex-wrap gap-2">
                                                {l.status !== 'sold' && (
                                                    <Button asChild size="sm" variant="outline">
                                                        <Link href={`/marketplace/${l.id}/edit`}>
                                                            Edit
                                                        </Link>
                                                    </Button>
                                                )}
                                                {l.status === 'available' && (
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() => markSold(l.id)}
                                                    >
                                                        Mark sold
                                                    </Button>
                                                )}
                                                <Button
                                                    size="sm"
                                                    variant="destructive"
                                                    onClick={() => remove(l.id)}
                                                >
                                                    Delete
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </>
    );
}

MyListings.layout = {
    breadcrumbs: [{ title: 'My Listings', href: '/marketplace/mine' }],
};
