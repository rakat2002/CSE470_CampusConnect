import { Head, router, useForm } from '@inertiajs/react';
import { Bike, ChefHat, Pencil, Phone, Plus, Store, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { DAY_NAMES, DishImage, FoodError, FoodHeader, OrderBadge, Stars, taka } from '@/components/food-ui';
import type { OrderStatus } from '@/components/food-ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Seller {
    id: number;
    kitchen_name: string;
    pickup_location: string;
    contact_phone: string;
    offers_delivery: boolean;
    description: string | null;
    status: 'active' | 'suspended';
    rating: { average: number; count: number };
}

interface KitchenItem {
    id: number;
    name: string;
    description: string | null;
    price: number;
    category: string;
    image_url: string | null;
    available_days: number[];
    daily_limit: number;
    is_available: boolean;
    is_hidden: boolean;
    on_menu_today: boolean;
    remaining: number;
}

interface KitchenOrder {
    id: number;
    status: OrderStatus;
    fulfilment: 'pickup' | 'delivery';
    delivery_location: string | null;
    note: string | null;
    total: number;
    rejection_reason: string | null;
    created_at: string;
    customer_name: string | null;
    customer_student_id: string | null;
    customer_phone: string | null;
    items: { name: string; quantity: number; line_total: number }[];
    next_actions: ('accept' | 'reject' | 'prepare' | 'ready' | 'complete')[];
}

interface Props {
    seller: Seller | null;
    items: KitchenItem[];
    orders: KitchenOrder[];
    categories: string[];
}

const actionLabel = { accept: 'Accept', reject: 'Reject', prepare: 'Start preparing', ready: 'Mark ready', complete: 'Mark completed' };
// Delivery orders: "ready" means the seller is on the way
const deliveryLabel = { ...actionLabel, ready: 'Mark on the way', complete: 'Mark delivered' };
const fieldError = (message?: string) => message && <p className="text-xs text-destructive">{message}</p>;

// Turn on seller functions, or edit the kitchen details
function SellerForm({ seller, onDone }: { seller: Seller | null; onDone?: () => void }) {
    const form = useForm({
        kitchen_name: seller?.kitchen_name ?? '',
        pickup_location: seller?.pickup_location ?? '',
        contact_phone: seller?.contact_phone ?? '',
        offers_delivery: seller?.offers_delivery ?? false,
        description: seller?.description ?? '',
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: () => onDone?.() };

        if (seller) {
            form.patch('/food/kitchen', options);
        } else {
            form.post('/food/kitchen', options);
        }
    }

    return (
        <form onSubmit={submit} className="grid gap-4 rounded-2xl border bg-card p-6 shadow-sm md:grid-cols-2">
            <div className="grid gap-1">
                <Label htmlFor="kitchen_name">Kitchen name</Label>
                <Input id="kitchen_name" value={form.data.kitchen_name} onChange={(e) => form.setData('kitchen_name', e.target.value)} placeholder="e.g. Nusrat's Home Kitchen" />
                {fieldError(form.errors.kitchen_name)}
            </div>
            <div className="grid gap-1">
                <Label htmlFor="contact_phone">Contact number</Label>
                <Input id="contact_phone" value={form.data.contact_phone} onChange={(e) => form.setData('contact_phone', e.target.value)} placeholder="01712345678" />
                {fieldError(form.errors.contact_phone)}
            </div>
            <div className="grid gap-1 md:col-span-2">
                <Label htmlFor="pickup_location">Pickup location on campus</Label>
                <Input id="pickup_location" value={form.data.pickup_location} onChange={(e) => form.setData('pickup_location', e.target.value)} placeholder="e.g. Main gate, near the security desk" />
                {fieldError(form.errors.pickup_location)}
            </div>
            <label className="flex items-start gap-3 rounded-lg border border-dashed border-brand/40 p-3 md:col-span-2">
                <input type="checkbox" className="mt-1 size-4 accent-[var(--brand)]" checked={form.data.offers_delivery} onChange={(e) => form.setData('offers_delivery', e.target.checked)} />
                <span className="text-sm">
                    <span className="font-medium">I can deliver on campus</span>
                    <span className="block text-muted-foreground">If unticked, your kitchen is pickup only and students cannot choose delivery.</span>
                </span>
            </label>
            <div className="grid gap-1 md:col-span-2">
                <Label htmlFor="description">About your kitchen (optional)</Label>
                <textarea
                    id="description"
                    rows={2}
                    value={form.data.description}
                    onChange={(e) => form.setData('description', e.target.value)}
                    className="rounded-md border border-input bg-transparent px-3 py-2 text-sm"
                />
            </div>
            <div className="flex gap-2 md:col-span-2">
                <Button type="submit" disabled={form.processing} className="bg-brand text-brand-foreground hover:bg-brand/90">
                    {seller ? 'Save kitchen' : 'Start selling'}
                </Button>
                {seller && onDone && (
                    <Button type="button" variant="outline" onClick={onDone}>
                        Cancel
                    </Button>
                )}
            </div>
        </form>
    );
}

// Add or edit a dish
function DishForm({ item, categories, onDone }: { item?: KitchenItem; categories: string[]; onDone: () => void }) {
    const form = useForm<{
        name: string;
        description: string;
        price: number;
        category: string;
        available_days: number[];
        daily_limit: number;
        image: File | null;
        _method?: string;
    }>({
        name: item?.name ?? '',
        description: item?.description ?? '',
        price: item?.price ?? 100,
        category: item?.category ?? categories[0],
        available_days: item?.available_days ?? [0, 1, 2, 3, 4],
        daily_limit: item?.daily_limit ?? 10,
        image: null,
        // File uploads must be sent as POST; Laravel reads _method to treat it as PATCH
        ...(item ? { _method: 'patch' } : {}),
    });

    function toggleDay(day: number) {
        const days = form.data.available_days.includes(day) ? form.data.available_days.filter((value) => value !== day) : [...form.data.available_days, day];
        form.setData('available_days', days.sort());
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post(item ? `/food/items/${item.id}` : '/food/items', { forceFormData: true, preserveScroll: true, onSuccess: onDone });
    }

    return (
        <form onSubmit={submit} className="grid gap-4 rounded-2xl border bg-card p-5 shadow-sm md:grid-cols-3">
            <h3 className="text-lg font-semibold md:col-span-3">{item ? `Edit ${item.name}` : 'Add a dish'}</h3>
            <div className="grid gap-1 md:col-span-2">
                <Label htmlFor="dish-name">Dish name</Label>
                <Input id="dish-name" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} placeholder="e.g. Chicken Biryani" />
                {fieldError(form.errors.name)}
            </div>
            <div className="grid gap-1">
                <Label htmlFor="dish-price">Price (৳)</Label>
                <Input id="dish-price" type="number" min={1} max={5000} value={form.data.price} onChange={(e) => form.setData('price', Number(e.target.value))} />
                {fieldError(form.errors.price)}
            </div>
            <div className="grid gap-1">
                <Label htmlFor="dish-category">Category</Label>
                <select
                    id="dish-category"
                    value={form.data.category}
                    onChange={(e) => form.setData('category', e.target.value)}
                    className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
                >
                    {categories.map((category) => (
                        <option key={category} value={category}>
                            {category}
                        </option>
                    ))}
                </select>
            </div>
            <div className="grid gap-1">
                <Label htmlFor="dish-limit">Portions per day</Label>
                <Input id="dish-limit" type="number" min={1} max={200} value={form.data.daily_limit} onChange={(e) => form.setData('daily_limit', Number(e.target.value))} />
                {fieldError(form.errors.daily_limit)}
            </div>
            <div className="grid gap-1">
                <Label>Available days</Label>
                <div className="flex flex-wrap gap-1">
                    {DAY_NAMES.map((day, index) => (
                        <button
                            key={day}
                            type="button"
                            onClick={() => toggleDay(index)}
                            className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
                                form.data.available_days.includes(index) ? 'border-brand bg-brand text-brand-foreground' : 'text-muted-foreground'
                            }`}
                        >
                            {day}
                        </button>
                    ))}
                </div>
                {fieldError(form.errors.available_days)}
            </div>
            <div className="grid gap-1 md:col-span-3">
                <Label htmlFor="dish-description">Description (optional)</Label>
                <Input id="dish-description" value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} placeholder="What is in it, spice level, portion size" />
            </div>
            <div className="grid gap-1 md:col-span-3">
                <Label htmlFor="dish-image">Photo (JPG, PNG or WEBP, max 2 MB){item ? '. Leave empty to keep the current one.' : ''}</Label>
                <input
                    id="dish-image"
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp"
                    onChange={(e) => form.setData('image', e.target.files?.[0] ?? null)}
                    className="text-sm file:mr-3 file:rounded-md file:border-0 file:bg-brand file:px-3 file:py-1.5 file:text-brand-foreground"
                />
                {fieldError(form.errors.image)}
            </div>
            <div className="flex gap-2 md:col-span-3">
                <Button type="submit" disabled={form.processing} className="bg-brand text-brand-foreground hover:bg-brand/90">
                    {item ? 'Save dish' : 'Add dish'}
                </Button>
                <Button type="button" variant="outline" onClick={onDone}>
                    Cancel
                </Button>
            </div>
        </form>
    );
}

function IncomingOrder({ order }: { order: KitchenOrder }) {
    function act(action: KitchenOrder['next_actions'][number]) {
        let reason: string | null = null;

        if (action === 'reject') {
            reason = window.prompt('Reason for rejecting (optional), for example "Sold out today"');

            if (reason === null) return;
        }

        router.patch(`/food/kitchen/orders/${order.id}`, { action, reason }, { preserveScroll: true });
    }

    return (
        <article className="rounded-2xl border bg-card p-4 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                    <p className="font-semibold">
                        #{order.id} · {order.customer_name} <span className="font-normal text-muted-foreground">({order.customer_student_id})</span>
                    </p>
                    <p className="text-xs text-muted-foreground">{new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                </div>
                <OrderBadge status={order.status} delivery={order.fulfilment === 'delivery'} />
            </div>
            <ul className="mt-2 text-sm">
                {order.items.map((line, index) => (
                    <li key={index}>
                        {line.quantity} × {line.name}
                    </li>
                ))}
            </ul>
            <p className="mt-2 text-sm font-semibold">Collect {taka(order.total)} in cash</p>
            <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-muted-foreground">
                {order.fulfilment === 'pickup' ? (
                    <span className="flex items-center gap-1">
                        <Store className="size-4 text-brand" /> Pickup
                    </span>
                ) : (
                    <span className="flex items-center gap-1">
                        <Bike className="size-4 text-brand" /> Deliver to {order.delivery_location}
                    </span>
                )}
                {order.customer_phone && (
                    <span className="flex items-center gap-1">
                        <Phone className="size-4 text-brand" /> {order.customer_phone}
                    </span>
                )}
            </p>
            {order.note && <p className="mt-1 text-sm">Note: {order.note}</p>}
            {order.rejection_reason && <p className="mt-1 text-sm text-muted-foreground">Rejected: {order.rejection_reason}</p>}

            {order.next_actions.length > 0 && (
                <div className="mt-3 flex gap-2">
                    {order.next_actions.map((action) => (
                        <Button
                            key={action}
                            size="sm"
                            variant={action === 'reject' ? 'destructive' : 'default'}
                            className={action === 'reject' ? '' : action === 'complete' ? 'bg-gold text-gold-foreground hover:bg-gold/90' : 'bg-brand text-brand-foreground hover:bg-brand/90'}
                            onClick={() => act(action)}
                        >
                            {(order.fulfilment === 'delivery' ? deliveryLabel : actionLabel)[action]}
                        </Button>
                    ))}
                </div>
            )}
        </article>
    );
}

export default function FoodKitchen({ seller, items, orders, categories }: Props) {
    const [editingSeller, setEditingSeller] = useState(false);
    // null = no form, 'new' = add dish, a number = editing that dish
    const [dishForm, setDishForm] = useState<'new' | number | null>(null);

    const active = orders.filter((order) => order.next_actions.length > 0);
    const finished = orders.filter((order) => order.next_actions.length === 0);

    function removeDish(item: KitchenItem) {
        if (!window.confirm(`Delete ${item.name}?`)) return;

        router.delete(`/food/items/${item.id}`, { preserveScroll: true });
    }

    return (
        <>
            <Head title="My kitchen" />

            <div className="flex flex-col gap-6 p-6">
                <FoodHeader active="kitchen" />
                <FoodError />

                {!seller ? (
                    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
                        <div className="rounded-2xl bg-brand p-6 text-brand-foreground">
                            <ChefHat className="size-8" />
                            <h1 className="mt-2 text-2xl font-bold">Sell your homemade food</h1>
                            <div className="mt-2 h-1 w-14 rounded-full bg-gold" />
                            <p className="mt-3 text-sm opacity-90">
                                Add your kitchen details to start selling. You decide your dishes, prices, days and how many portions you cook. Payment is cash at pickup or delivery.
                            </p>
                        </div>
                        <SellerForm seller={null} />
                    </div>
                ) : (
                    <>
                        {/* ===== Kitchen details ===== */}
                        {editingSeller ? (
                            <SellerForm seller={seller} onDone={() => setEditingSeller(false)} />
                        ) : (
                            <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl bg-brand p-6 text-brand-foreground">
                                <div>
                                    <h1 className="text-2xl font-bold">{seller.kitchen_name}</h1>
                                    <div className="mt-2 h-1 w-14 rounded-full bg-gold" />
                                    <p className="mt-3 text-sm opacity-90">
                                        Pickup: {seller.pickup_location} · {seller.contact_phone}
                                    </p>
                                    <div className="mt-2 inline-flex w-fit rounded-full bg-white/15 px-3 py-1 text-sm [&_*]:text-brand-foreground">
                                        <Stars value={seller.rating.average} count={seller.rating.count} />
                                    </div>
                                </div>
                                <Button variant="secondary" size="sm" onClick={() => setEditingSeller(true)}>
                                    <Pencil /> Edit kitchen
                                </Button>
                            </div>
                        )}

                        {seller.status === 'suspended' && (
                            <div className="rounded-lg border border-destructive bg-destructive/10 p-4 text-sm text-destructive dark:text-destructive-foreground">
                                Your kitchen is suspended by the admin after reports. Your dishes are hidden from the menu and you cannot accept new orders. Contact the admin to appeal.
                            </div>
                        )}

                        {/* ===== Orders ===== */}
                        <section>
                            <h2 className="mb-3 text-xl font-semibold">
                                Orders to handle <span className="text-base font-normal text-muted-foreground">({active.length})</span>
                            </h2>
                            {active.length === 0 ? (
                                <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">No orders waiting. New orders appear here.</p>
                            ) : (
                                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                                    {active.map((order) => (
                                        <IncomingOrder key={order.id} order={order} />
                                    ))}
                                </div>
                            )}
                        </section>

                        {/* ===== Dishes ===== */}
                        <section>
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                <h2 className="text-xl font-semibold">Your dishes</h2>
                                {dishForm !== 'new' && (
                                    <Button onClick={() => setDishForm('new')} className="bg-brand text-brand-foreground hover:bg-brand/90">
                                        <Plus /> Add dish
                                    </Button>
                                )}
                            </div>

                            {dishForm === 'new' && (
                                <div className="mb-4">
                                    <DishForm categories={categories} onDone={() => setDishForm(null)} />
                                </div>
                            )}

                            {items.length === 0 ? (
                                <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">Add your first dish to appear on the menu.</p>
                            ) : (
                                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                                    {items.map((item) =>
                                        dishForm === item.id ? (
                                            <div key={item.id} className="md:col-span-2 xl:col-span-3">
                                                <DishForm item={item} categories={categories} onDone={() => setDishForm(null)} />
                                            </div>
                                        ) : (
                                            <article key={item.id} className="flex gap-3 rounded-2xl border bg-card p-3 shadow-sm">
                                                <DishImage url={item.image_url} name={item.name} category={item.category} className="size-24 shrink-0 rounded-xl" />
                                                <div className="flex min-w-0 flex-1 flex-col">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <h3 className="truncate font-semibold">{item.name}</h3>
                                                        <span className="font-semibold text-brand">{taka(item.price)}</span>
                                                    </div>
                                                    <p className="text-xs text-muted-foreground">
                                                        {item.available_days.map((day) => DAY_NAMES[day]).join(', ')} · {item.daily_limit}/day
                                                    </p>
                                                    <p className="text-xs">
                                                        {item.is_hidden ? (
                                                            <span className="font-medium text-destructive">Removed by the admin</span>
                                                        ) : item.on_menu_today ? (
                                                            <span className="font-medium text-brand">On today&apos;s menu · {item.remaining} left</span>
                                                        ) : (
                                                            <span className="text-muted-foreground">Not on today&apos;s menu</span>
                                                        )}
                                                    </p>
                                                    <div className="mt-auto flex flex-wrap gap-1.5 pt-2">
                                                        <Button
                                                            size="sm"
                                                            variant={item.is_available ? 'outline' : 'default'}
                                                            className={item.is_available ? '' : 'bg-brand text-brand-foreground hover:bg-brand/90'}
                                                            onClick={() => router.patch(`/food/items/${item.id}/toggle`, {}, { preserveScroll: true })}
                                                        >
                                                            {item.is_available ? 'Mark unavailable' : 'Mark available'}
                                                        </Button>
                                                        <Button size="sm" variant="outline" aria-label={`Edit ${item.name}`} onClick={() => setDishForm(item.id)}>
                                                            <Pencil />
                                                        </Button>
                                                        <Button size="sm" variant="outline" aria-label={`Delete ${item.name}`} onClick={() => removeDish(item)}>
                                                            <Trash2 />
                                                        </Button>
                                                    </div>
                                                </div>
                                            </article>
                                        ),
                                    )}
                                </div>
                            )}
                        </section>

                        {finished.length > 0 && (
                            <section>
                                <h2 className="mb-3 text-xl font-semibold">Finished today</h2>
                                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                                    {finished.map((order) => (
                                        <IncomingOrder key={order.id} order={order} />
                                    ))}
                                </div>
                            </section>
                        )}
                    </>
                )}
            </div>
        </>
    );
}

FoodKitchen.layout = {
    breadcrumbs: [
        { title: 'Campus Food', href: '/food' },
        { title: 'My kitchen', href: '/food/kitchen' },
    ],
};
