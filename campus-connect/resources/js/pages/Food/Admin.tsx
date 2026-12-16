import { Head, Link, router } from '@inertiajs/react';
import { Flag } from 'lucide-react';
import { FoodError, FoodHeader, Stars, taka } from '@/components/food-ui';
import { Button } from '@/components/ui/button';

interface AdminSeller {
    id: number;
    is_own: boolean;
    kitchen_name: string;
    owner: string;
    status: 'active' | 'suspended';
    rating: { average: number; count: number };
    orders_count: number;
    pending_reports: number;
    items: { id: number; name: string; price: number; is_hidden: boolean; pending_reports: number }[];
}

export default function FoodAdmin({ sellers, pendingFoodReports }: { sellers: AdminSeller[]; pendingFoodReports: number }) {
    function toggleSeller(seller: AdminSeller) {
        const verb = seller.status === 'active' ? 'Suspend' : 'Reactivate';

        if (!window.confirm(`${verb} ${seller.kitchen_name}?`)) return;

        router.patch(`/food/admin/sellers/${seller.id}/toggle`, {}, { preserveScroll: true });
    }

    return (
        <>
            <Head title="Food admin" />

            <div className="flex flex-col gap-6 p-6">
                <FoodHeader active="admin" isAdmin />
                <FoodError />

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold">Kitchens and listings</h1>
                        <p className="text-sm text-muted-foreground">Suspend kitchens after valid reports, and remove or restore individual dishes.</p>
                    </div>
                    <Button asChild variant="outline">
                        <Link href="/content-reports">
                            <Flag /> Review reports ({pendingFoodReports} food)
                        </Link>
                    </Button>
                </div>

                {sellers.length === 0 ? (
                    <p className="rounded-2xl border border-dashed p-8 text-center text-muted-foreground">No kitchens yet.</p>
                ) : (
                    <div className="grid gap-4 lg:grid-cols-2">
                        {sellers.map((seller) => (
                            <article key={seller.id} className={`rounded-2xl border bg-card p-5 shadow-sm ${seller.status === 'suspended' ? 'border-destructive' : ''}`}>
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div>
                                        <Link href={`/food/sellers/${seller.id}`} className="text-lg font-semibold hover:text-brand">
                                            {seller.kitchen_name}
                                        </Link>
                                        <p className="text-sm text-muted-foreground">{seller.owner}</p>
                                    </div>
                                    <span
                                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                            seller.status === 'active' ? 'bg-brand/15 text-brand' : 'bg-destructive text-white'
                                        }`}
                                    >
                                        {seller.status === 'active' ? 'Active' : 'Suspended'}
                                    </span>
                                </div>

                                <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                                    <Stars value={seller.rating.average} count={seller.rating.count} />
                                    <span>
                                        {seller.orders_count} order{seller.orders_count === 1 ? '' : 's'}
                                    </span>
                                    {seller.pending_reports > 0 && <span className="font-medium text-destructive">{seller.pending_reports} open report(s)</span>}
                                </div>

                                <ul className="mt-3 divide-y rounded-lg border text-sm">
                                    {seller.items.map((item) => (
                                        <li key={item.id} className="flex items-center justify-between gap-2 px-3 py-2">
                                            <span className={item.is_hidden ? 'text-muted-foreground line-through' : ''}>
                                                {item.name} · {taka(item.price)}
                                                {item.pending_reports > 0 && <span className="ml-2 text-xs text-destructive">{item.pending_reports} report(s)</span>}
                                            </span>
                                            {!seller.is_own && (
                                                <Button
                                                    size="sm"
                                                    variant={item.is_hidden ? 'outline' : 'destructive'}
                                                    onClick={() => router.patch(`/food/admin/items/${item.id}/toggle`, {}, { preserveScroll: true })}
                                                >
                                                    {item.is_hidden ? 'Restore' : 'Remove'}
                                                </Button>
                                            )}
                                        </li>
                                    ))}
                                    {seller.items.length === 0 && <li className="px-3 py-2 text-muted-foreground">No dishes.</li>}
                                </ul>

                                {/* Admins are also students: another admin must moderate their own kitchen */}
                                {seller.is_own ? (
                                    <p className="mt-4 text-sm text-muted-foreground">This is your own kitchen. Another admin must moderate it.</p>
                                ) : (
                                    <Button
                                        size="sm"
                                        className={`mt-4 ${seller.status === 'active' ? 'bg-destructive text-white hover:bg-destructive/90' : 'bg-brand text-brand-foreground hover:bg-brand/90'}`}
                                        onClick={() => toggleSeller(seller)}
                                    >
                                        {seller.status === 'active' ? 'Suspend kitchen' : 'Reactivate kitchen'}
                                    </Button>
                                )}
                            </article>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}

FoodAdmin.layout = {
    breadcrumbs: [
        { title: 'Campus Food', href: '/food' },
        { title: 'Admin', href: '/food/admin' },
    ],
};
