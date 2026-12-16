import { router, useForm } from '@inertiajs/react';
import { Bike, Minus, Plus, ShoppingBag, Store, Trash2 } from 'lucide-react';
import type { FormEvent } from 'react';
import { DishImage, taka } from '@/components/food-ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export interface CartLine {
    id: number;
    item_id: number;
    name: string;
    image_url: string | null;
    category: string;
    price: number;
    quantity: number;
    line_total: number;
    remaining: number;
    problem: string | null;
}

export interface Cart {
    groups: { seller_id: number; seller_name: string; pickup_location: string; offers_delivery: boolean; lines: CartLine[]; subtotal: number }[];
    count: number;
    total: number;
}

// "My order" panel: the cart grouped by kitchen, then checkout
export default function FoodCart({ cart }: { cart: Cart }) {
    const form = useForm({ fulfilment: 'pickup', delivery_location: '', note: '' });
    const hasProblem = cart.groups.some((group) => group.lines.some((line) => line.problem));
    // Delivery only if every kitchen in the cart delivers
    const pickupOnly = cart.groups.filter((group) => !group.offers_delivery).map((group) => group.seller_name);
    const canDeliver = pickupOnly.length === 0;
    const fulfilment = canDeliver ? form.data.fulfilment : 'pickup';

    const setQuantity = (line: CartLine, quantity: number) =>
        router.patch(`/food/cart/${line.id}`, { quantity }, { preserveScroll: true, preserveState: true });

    function checkout(event: FormEvent) {
        event.preventDefault();
        form.transform((data) => ({ ...data, fulfilment }));
        form.post('/food/checkout', { preserveScroll: true });
    }

    return (
        <aside className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-sm lg:sticky lg:top-4">
            <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">My order</h2>
                <span className="flex items-center gap-1 rounded-full bg-brand-soft px-3 py-1 text-sm font-semibold text-brand">
                    <ShoppingBag className="size-4" /> {cart.count}
                </span>
            </div>

            {cart.groups.length === 0 ? (
                <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">Your cart is empty. Add a dish from the menu.</p>
            ) : (
                <>
                    {cart.groups.map((group) => (
                        <div key={group.seller_id} className="flex flex-col gap-3">
                            <p className="flex items-center gap-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                <Store className="size-3.5" /> {group.seller_name}
                            </p>

                            {group.lines.map((line) => (
                                <div key={line.id} className="flex items-center gap-3">
                                    <DishImage url={line.image_url} name={line.name} category={line.category} className="size-14 shrink-0 rounded-xl text-2xl [&_span]:text-2xl" />
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-medium">{line.name}</p>
                                        <div className="mt-1 flex items-center gap-1">
                                            <button
                                                type="button"
                                                aria-label={`Remove one ${line.name}`}
                                                className="flex size-6 items-center justify-center rounded-full border hover:bg-muted"
                                                onClick={() => setQuantity(line, line.quantity - 1)}
                                            >
                                                <Minus className="size-3" />
                                            </button>
                                            <span className="w-6 text-center text-sm font-semibold">{line.quantity}</span>
                                            <button
                                                type="button"
                                                aria-label={`Add one ${line.name}`}
                                                disabled={line.quantity >= line.remaining}
                                                className="flex size-6 items-center justify-center rounded-full border hover:bg-muted disabled:opacity-40"
                                                onClick={() => setQuantity(line, line.quantity + 1)}
                                            >
                                                <Plus className="size-3" />
                                            </button>
                                            <button
                                                type="button"
                                                aria-label={`Remove ${line.name}`}
                                                className="ml-1 text-muted-foreground hover:text-destructive"
                                                onClick={() => router.delete(`/food/cart/${line.id}`, { preserveScroll: true })}
                                            >
                                                <Trash2 className="size-3.5" />
                                            </button>
                                        </div>
                                        {line.problem && <p className="mt-1 text-xs font-medium text-destructive">{line.problem}</p>}
                                    </div>
                                    <span className="text-sm font-semibold">{taka(line.line_total)}</span>
                                </div>
                            ))}

                            <p className="flex justify-between border-t border-dashed pt-2 text-sm text-muted-foreground">
                                <span>Order for {group.seller_name}</span>
                                <span>{taka(group.subtotal)}</span>
                            </p>
                        </div>
                    ))}

                    {cart.groups.length > 1 && (
                        <p className="rounded-lg bg-brand-soft p-2 text-xs text-brand">
                            Your cart has {cart.groups.length} kitchens, so checkout creates {cart.groups.length} separate orders.
                        </p>
                    )}

                    <form onSubmit={checkout} className="flex flex-col gap-3">
                        <div className="grid grid-cols-2 gap-2">
                            {(['pickup', 'delivery'] as const).map((option) => (
                                <button
                                    key={option}
                                    type="button"
                                    disabled={option === 'delivery' && !canDeliver}
                                    onClick={() => form.setData('fulfilment', option)}
                                    className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 ${
                                        fulfilment === option ? 'border-brand bg-brand-soft text-brand' : 'hover:bg-muted'
                                    }`}
                                >
                                    {option === 'pickup' ? <Store className="size-4" /> : <Bike className="size-4" />}
                                    {option === 'pickup' ? 'Pickup' : 'Delivery'}
                                </button>
                            ))}
                        </div>

                        {!canDeliver && <p className="-mt-1 text-xs text-muted-foreground">{pickupOnly.join(', ')} {pickupOnly.length === 1 ? 'is' : 'are'} pickup only, so this order is for pickup.</p>}

                        {fulfilment === 'delivery' && (
                            <div>
                                <Input
                                    placeholder="Campus location, e.g. Room 401, Building 5"
                                    value={form.data.delivery_location}
                                    onChange={(e) => form.setData('delivery_location', e.target.value)}
                                />
                                {form.errors.delivery_location && <p className="mt-1 text-xs text-destructive">{form.errors.delivery_location}</p>}
                            </div>
                        )}

                        <Input placeholder="Note for the kitchen (optional)" maxLength={300} value={form.data.note} onChange={(e) => form.setData('note', e.target.value)} />

                        <div className="flex items-center justify-between pt-1">
                            <span className="font-medium">Total amount</span>
                            <span className="text-2xl font-bold">{taka(cart.total)}</span>
                        </div>
                        <p className="-mt-2 text-xs text-muted-foreground">Pay cash at pickup or delivery.</p>

                        <Button type="submit" size="lg" disabled={form.processing || hasProblem} className="h-12 rounded-xl bg-brand text-base text-brand-foreground hover:bg-brand/90">
                            Checkout
                        </Button>
                        {hasProblem && <p className="text-center text-xs text-destructive">Fix the items marked in red first.</p>}
                    </form>
                </>
            )}
        </aside>
    );
}
