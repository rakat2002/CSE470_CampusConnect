import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Flag, MapPin, Star } from 'lucide-react';
import FoodCart from '@/components/food-cart';
import type { Cart } from '@/components/food-cart';
import DishCard from '@/components/food-dish-card';
import type { Dish } from '@/components/food-dish-card';
import { FoodError, FoodHeader, reportFood, Stars } from '@/components/food-ui';
import { Button } from '@/components/ui/button';

interface Props {
    seller: {
        id: number;
        kitchen_name: string;
        pickup_location: string;
        offers_delivery: boolean;
        description: string | null;
        status: 'active' | 'suspended';
        rating: { average: number; count: number };
        is_owner: boolean;
    };
    items: Dish[];
    reviews: { id: number; rating: number; comment: string | null; author: string | null; created_at: string }[];
    cart: Cart;
    isAdmin: boolean;
}

export default function FoodSellerPage({ seller, items, reviews, cart, isAdmin }: Props) {
    return (
        <>
            <Head title={seller.kitchen_name} />

            <div className="flex flex-col gap-6 p-6">
                <FoodHeader active="menu" isAdmin={isAdmin} />
                <FoodError />

                <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
                    <div className="flex min-w-0 flex-col gap-8">
                        <Link href="/food" className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-brand">
                            <ArrowLeft className="size-4" /> Back to the menu
                        </Link>

                        {/* ===== Kitchen ===== */}
                        <div className="rounded-2xl bg-brand p-6 text-brand-foreground">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <h1 className="text-2xl font-bold">{seller.kitchen_name}</h1>
                                    <div className="mt-2 h-1 w-14 rounded-full bg-gold" />
                                </div>
                                <span className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-sm">
                                    <Star className="size-4 fill-gold text-gold" />
                                    {seller.rating.count > 0 ? `${seller.rating.average.toFixed(1)} (${seller.rating.count} review${seller.rating.count === 1 ? '' : 's'})` : 'No reviews yet'}
                                </span>
                            </div>
                            {seller.description && <p className="mt-3 max-w-2xl text-sm opacity-90">{seller.description}</p>}
                            <p className="mt-3 flex items-center gap-1 text-sm opacity-90">
                                <MapPin className="size-4" /> Pickup: {seller.pickup_location} · {seller.offers_delivery ? 'Also delivers on campus' : 'Pickup only'}
                            </p>
                            {seller.status === 'suspended' && (
                                <p className="mt-3 rounded-md bg-destructive px-3 py-1.5 text-sm font-medium text-white">This kitchen is suspended by the admin.</p>
                            )}
                            {!seller.is_owner && (
                                <Button variant="secondary" size="sm" className="mt-4" onClick={() => reportFood('food_seller', seller.id)}>
                                    <Flag /> Report this kitchen
                                </Button>
                            )}
                        </div>

                        {/* ===== Dishes ===== */}
                        <section>
                            <h2 className="mb-4 text-2xl">Dishes</h2>
                            {items.length === 0 ? (
                                <p className="rounded-2xl border border-dashed p-8 text-center text-muted-foreground">No dishes yet.</p>
                            ) : (
                                <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
                                    {items.map((dish) => (
                                        <DishCard key={dish.id} dish={dish} showKitchen={false} />
                                    ))}
                                </div>
                            )}
                        </section>

                        {/* ===== Reviews ===== */}
                        <section>
                            <h2 className="mb-4 text-2xl">Reviews</h2>
                            {reviews.length === 0 ? (
                                <p className="text-sm text-muted-foreground">No reviews yet. Reviews appear after completed orders.</p>
                            ) : (
                                <div className="grid gap-3 md:grid-cols-2">
                                    {reviews.map((review) => (
                                        <article key={review.id} className="rounded-xl border bg-card p-4">
                                            <div className="flex items-center justify-between">
                                                <span className="font-medium">{review.author}</span>
                                                <Stars value={review.rating} />
                                            </div>
                                            {review.comment && <p className="mt-2 text-sm">{review.comment}</p>}
                                            <p className="mt-2 text-xs text-muted-foreground">{new Date(review.created_at).toLocaleDateString()}</p>
                                        </article>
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

FoodSellerPage.layout = {
    breadcrumbs: [{ title: 'Campus Food', href: '/food' }],
};
