import { Head, router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import FoodCart from '@/components/food-cart';
import type { Cart } from '@/components/food-cart';
import DishCard from '@/components/food-dish-card';
import type { Dish } from '@/components/food-dish-card';
import { CATEGORY_EMOJI, FoodError, FoodHeader } from '@/components/food-ui';

interface Props {
    items: Dish[];
    cart: Cart;
    filters: { search?: string; category?: string; seller?: string; max_price?: string; all_days?: string };
    categories: string[];
    sellers: { id: number; name: string }[];
    ratings: Record<number, { average: number; count: number }>;
    isAdmin: boolean;
}

const selectClass = 'h-9 rounded-full border border-input bg-background px-4 text-sm shadow-xs';

export default function FoodIndex({ items, cart, filters, categories, sellers, ratings, isAdmin }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');

    function applyFilters(changes: Partial<Props['filters']>) {
        const next = { ...filters, search, ...changes };
        const query = Object.fromEntries(Object.entries(next).filter(([, value]) => value));

        router.get('/food', query, { preserveState: true, preserveScroll: true, replace: true });
    }

    function submitSearch(event: FormEvent) {
        event.preventDefault();
        applyFilters({});
    }

    const showingAllDays = filters.all_days === '1';

    return (
        <>
            <Head title="Campus Food" />

            <div className="flex flex-col gap-6 p-6">
                <FoodHeader active="menu" isAdmin={isAdmin} />
                <FoodError />

                <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
                    <div className="flex min-w-0 flex-col gap-6">
                        {/* ===== Title and search ===== */}
                        <div className="flex flex-wrap items-center justify-between gap-4">
                            <h1 className="text-3xl tracking-tight">
                                <span className="font-bold">Order</span> something
                            </h1>
                            <form onSubmit={submitSearch} className="relative w-full max-w-sm">
                                <input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search dishes or kitchens"
                                    className="h-11 w-full rounded-xl border-0 bg-muted px-4 pr-11 text-sm outline-none focus:ring-2 focus:ring-brand/40"
                                />
                                <button type="submit" aria-label="Search" className="absolute top-1/2 right-3 -translate-y-1/2 text-gold">
                                    <Search className="size-5" />
                                </button>
                            </form>
                        </div>

                        {/* ===== Category chips ===== */}
                        <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
                            {['', ...categories].map((category) => {
                                const active = (filters.category ?? '') === category;

                                return (
                                    <button
                                        key={category || 'all'}
                                        type="button"
                                        onClick={() => applyFilters({ category })}
                                        className={`flex w-24 shrink-0 flex-col items-center gap-2 rounded-2xl border px-2 py-4 text-sm transition-colors ${
                                            active ? 'border-brand bg-brand-soft text-brand ring-1 ring-brand' : 'hover:border-brand/40'
                                        }`}
                                    >
                                        <span className="text-2xl" aria-hidden>
                                            {category ? CATEGORY_EMOJI[category] : '🍱'}
                                        </span>
                                        <span className="text-center text-xs leading-tight font-medium">{category || 'All'}</span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* ===== Filters ===== */}
                        <div className="flex flex-wrap items-center gap-3">
                            <select aria-label="Kitchen" className={selectClass} value={filters.seller ?? ''} onChange={(e) => applyFilters({ seller: e.target.value })}>
                                <option value="">All kitchens</option>
                                {sellers.map((seller) => (
                                    <option key={seller.id} value={seller.id}>
                                        {seller.name}
                                    </option>
                                ))}
                            </select>
                            <select aria-label="Price" className={selectClass} value={filters.max_price ?? ''} onChange={(e) => applyFilters({ max_price: e.target.value })}>
                                <option value="">Any price</option>
                                {[50, 100, 150, 200, 300].map((price) => (
                                    <option key={price} value={price}>
                                        Up to ৳{price}
                                    </option>
                                ))}
                            </select>
                            <div className="flex rounded-full border p-1 text-sm">
                                <button
                                    type="button"
                                    onClick={() => applyFilters({ all_days: '' })}
                                    className={`rounded-full px-3 py-1 ${!showingAllDays ? 'bg-brand text-brand-foreground' : 'text-muted-foreground'}`}
                                >
                                    Today&apos;s menu
                                </button>
                                <button
                                    type="button"
                                    onClick={() => applyFilters({ all_days: '1' })}
                                    className={`rounded-full px-3 py-1 ${showingAllDays ? 'bg-brand text-brand-foreground' : 'text-muted-foreground'}`}
                                >
                                    All dishes
                                </button>
                            </div>
                        </div>

                        {/* ===== Dishes ===== */}
                        <section>
                            <h2 className="mb-4 text-2xl">
                                {showingAllDays ? 'All dishes' : "Today's menu"} <span className="text-base text-muted-foreground">({items.length})</span>
                            </h2>

                            {items.length === 0 ? (
                                <p className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
                                    No dishes match. Try another category, or switch to All dishes.
                                </p>
                            ) : (
                                <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
                                    {items.map((dish) => (
                                        <DishCard key={dish.id} dish={dish} rating={ratings[dish.seller_id] ?? { average: 0, count: 0 }} />
                                    ))}
                                </div>
                            )}
                        </section>
                    </div>

                    <div>
                        <FoodCart cart={cart} />
                    </div>
                </div>
            </div>
        </>
    );
}

FoodIndex.layout = {
    breadcrumbs: [{ title: 'Campus Food', href: '/food' }],
};
