import { Head, Link, router, useForm } from '@inertiajs/react';
import { Bike, Flag, MessageSquare, Phone, Star, Store } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { FoodError, FoodHeader, OrderBadge, OrderProgress, reportFood, taka } from '@/components/food-ui';
import type { OrderStatus } from '@/components/food-ui';
import { Button } from '@/components/ui/button';

interface Order {
    id: number;
    status: OrderStatus;
    order_date: string;
    fulfilment: 'pickup' | 'delivery';
    delivery_location: string | null;
    note: string | null;
    total: number;
    rejection_reason: string | null;
    created_at: string;
    seller_id: number;
    seller_name: string | null;
    pickup_location: string | null;
    seller_phone: string | null;
    items: { name: string; quantity: number; unit_price: number; line_total: number }[];
    can_cancel: boolean;
    can_review: boolean;
    review: { rating: number; comment: string | null } | null;
}

const ACTIVE: OrderStatus[] = ['placed', 'accepted', 'preparing', 'ready'];

function ReviewForm({ order }: { order: Order }) {
    const form = useForm({ rating: 0, comment: '' });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post(`/food/orders/${order.id}/review`, { preserveScroll: true });
    }

    return (
        <form onSubmit={submit} className="mt-3 flex flex-col gap-2 rounded-xl bg-brand-soft p-3">
            <p className="text-sm font-medium">Rate {order.seller_name}</p>
            <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((value) => (
                    <button key={value} type="button" aria-label={`${value} star${value > 1 ? 's' : ''}`} onClick={() => form.setData('rating', value)}>
                        <Star className={`size-6 ${value <= form.data.rating ? 'fill-gold text-gold' : 'text-muted-foreground'}`} />
                    </button>
                ))}
            </div>
            {form.errors.rating && <p className="text-xs text-destructive">Choose 1 to 5 stars.</p>}
            <textarea
                rows={2}
                maxLength={500}
                value={form.data.comment}
                onChange={(e) => form.setData('comment', e.target.value)}
                placeholder="A short review (optional)"
                className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
            <Button type="submit" size="sm" disabled={form.processing || form.data.rating === 0} className="w-fit bg-brand text-brand-foreground hover:bg-brand/90">
                Submit review
            </Button>
        </form>
    );
}

function OrderCard({ order }: { order: Order }) {
    const [reviewing, setReviewing] = useState(false);

    function cancel() {
        if (!window.confirm(`Cancel order #${order.id} from ${order.seller_name}?`)) return;

        router.patch(`/food/orders/${order.id}/cancel`, {}, { preserveScroll: true });
    }

    return (
        <article className="rounded-2xl border bg-card p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                    <p className="text-sm text-muted-foreground">
                        Order #{order.id} · {new Date(order.created_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                    </p>
                    <Link href={`/food/sellers/${order.seller_id}`} className="text-lg font-semibold hover:text-brand">
                        {order.seller_name}
                    </Link>
                </div>
                <OrderBadge status={order.status} delivery={order.fulfilment === 'delivery'} />
            </div>

            <div className="mt-3">
                <OrderProgress status={order.status} delivery={order.fulfilment === 'delivery'} />
            </div>

            <ul className="mt-4 flex flex-col gap-1 text-sm">
                {order.items.map((line, index) => (
                    <li key={index} className="flex justify-between">
                        <span>
                            {line.quantity} × {line.name}
                        </span>
                        <span>{taka(line.line_total)}</span>
                    </li>
                ))}
                <li className="mt-1 flex justify-between border-t pt-2 font-semibold">
                    <span>Total (cash)</span>
                    <span>{taka(order.total)}</span>
                </li>
            </ul>

            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                {order.fulfilment === 'pickup' ? (
                    <span className="flex items-center gap-1">
                        <Store className="size-4 text-brand" /> Pickup at {order.pickup_location}
                    </span>
                ) : (
                    <span className="flex items-center gap-1">
                        <Bike className="size-4 text-brand" /> Delivery to {order.delivery_location}
                    </span>
                )}
                {order.seller_phone && (
                    <span className="flex items-center gap-1">
                        <Phone className="size-4 text-brand" /> {order.seller_phone}
                    </span>
                )}
                {order.note && (
                    <span className="flex items-center gap-1">
                        <MessageSquare className="size-4 text-brand" /> Note: {order.note}
                    </span>
                )}
            </div>

            {order.status === 'rejected' && (
                <p className="mt-3 text-sm text-destructive dark:text-destructive-foreground">
                    Rejected by the kitchen{order.rejection_reason ? `: ${order.rejection_reason}` : '.'}
                </p>
            )}

            {order.review && (
                <p className="mt-3 flex items-center gap-1 text-sm">
                    Your review: {[1, 2, 3, 4, 5].map((value) => <Star key={value} className={`size-4 ${value <= order.review!.rating ? 'fill-gold text-gold' : 'text-muted-foreground'}`} />)}
                    {order.review.comment && <span className="ml-1 text-muted-foreground">"{order.review.comment}"</span>}
                </p>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
                {order.can_cancel && (
                    <Button size="sm" variant="outline" onClick={cancel}>
                        Cancel order
                    </Button>
                )}
                {order.can_review && !reviewing && (
                    <Button size="sm" className="bg-gold text-gold-foreground hover:bg-gold/90" onClick={() => setReviewing(true)}>
                        <Star /> Review
                    </Button>
                )}
                <Button size="sm" variant="ghost" className="ml-auto text-muted-foreground" onClick={() => reportFood('food_seller', order.seller_id)}>
                    <Flag /> Report kitchen
                </Button>
            </div>

            {reviewing && <ReviewForm order={order} />}
        </article>
    );
}

export default function FoodOrders({ orders }: { orders: Order[] }) {
    const active = orders.filter((order) => ACTIVE.includes(order.status));
    const history = orders.filter((order) => !ACTIVE.includes(order.status));

    return (
        <>
            <Head title="My food orders" />

            <div className="flex flex-col gap-6 p-6">
                <FoodHeader active="orders" />
                <FoodError />

                <section>
                    <h1 className="mb-4 text-2xl font-bold">Active orders</h1>
                    {active.length === 0 ? (
                        <p className="rounded-2xl border border-dashed p-8 text-center text-muted-foreground">
                            No active orders.{' '}
                            <Link href="/food" className="font-medium text-brand hover:underline">
                                Order something
                            </Link>
                        </p>
                    ) : (
                        <div className="grid gap-4 lg:grid-cols-2">
                            {active.map((order) => (
                                <OrderCard key={order.id} order={order} />
                            ))}
                        </div>
                    )}
                </section>

                {history.length > 0 && (
                    <section>
                        <h2 className="mb-4 text-xl font-semibold">Order history</h2>
                        <div className="grid gap-4 lg:grid-cols-2">
                            {history.map((order) => (
                                <OrderCard key={order.id} order={order} />
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </>
    );
}

FoodOrders.layout = {
    breadcrumbs: [
        { title: 'Campus Food', href: '/food' },
        { title: 'My orders', href: '/food/orders' },
    ],
};
