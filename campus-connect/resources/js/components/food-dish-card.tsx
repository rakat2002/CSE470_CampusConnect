import { Link, router } from '@inertiajs/react';
import { Flag, Plus } from 'lucide-react';
import { useState } from 'react';
import { DishImage, reportFood, Stars, taka } from '@/components/food-ui';
import { Button } from '@/components/ui/button';

export interface Dish {
    id: number;
    name: string;
    description: string | null;
    price: number;
    category: string;
    image_url: string | null;
    days: string[];
    seller_id: number;
    seller_name: string;
    offers_delivery: boolean;
    on_menu_today: boolean;
    remaining: number;
    sold_out: boolean;
    is_mine: boolean;
    can_order: boolean;
}

// On the menu the card names the kitchen; on a kitchen's own page it shows the category instead
export default function DishCard({ dish, rating, showKitchen = true }: { dish: Dish; rating?: { average: number; count: number }; showKitchen?: boolean }) {
    const [busy, setBusy] = useState(false);

    function add() {
        setBusy(true);
        router.post('/food/cart', { food_item_id: dish.id, quantity: 1 }, { preserveScroll: true, onFinish: () => setBusy(false) });
    }

    return (
        <article className="group flex flex-col">
            <div className="relative">
                <DishImage url={dish.image_url} name={dish.name} category={dish.category} className="aspect-[5/3] rounded-2xl" />
                {dish.sold_out && (
                    <span className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/45 text-lg font-bold tracking-wide text-white">SOLD OUT</span>
                )}
                {!dish.sold_out && dish.on_menu_today && dish.remaining <= 5 && (
                    <span className="absolute top-3 left-3 rounded-full bg-gold px-2.5 py-0.5 text-xs font-semibold text-gold-foreground">Only {dish.remaining} left</span>
                )}
                {!dish.on_menu_today && (
                    <span className="absolute top-3 left-3 rounded-full bg-card/90 px-2.5 py-0.5 text-xs font-medium">Available {dish.days.join(', ')}</span>
                )}
            </div>

            <div className="mt-3 flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <h3 className="truncate font-medium">{dish.name}</h3>
                    <p className="flex items-center gap-1.5 truncate text-sm text-muted-foreground">
                        {rating && rating.count > 0 && (
                            <>
                                <Stars value={rating.average} />
                                <span>·</span>
                            </>
                        )}
                        {showKitchen ? (
                            <>
                                <Link href={`/food/sellers/${dish.seller_id}`} className="truncate hover:text-brand hover:underline">
                                    {dish.seller_name}
                                </Link>
                                <span>·</span>
                                <span className="shrink-0">{dish.offers_delivery ? 'Delivers' : 'Pickup only'}</span>
                            </>
                        ) : (
                            <span>{dish.category}</span>
                        )}
                    </p>
                </div>
                <span className="shrink-0 font-semibold text-brand">{taka(dish.price)}</span>
            </div>

            <div className="mt-2 flex items-center gap-2">
                {dish.is_mine ? (
                    <span className="text-xs text-muted-foreground">Your dish</span>
                ) : (
                    <Button size="sm" disabled={!dish.can_order || busy} onClick={add} className="rounded-full bg-brand px-4 text-brand-foreground hover:bg-brand/90">
                        <Plus /> {dish.sold_out ? 'Sold out' : dish.on_menu_today ? 'Add' : 'Not today'}
                    </Button>
                )}
                {!dish.is_mine && (
                    <button
                        type="button"
                        title="Report this dish"
                        aria-label={`Report ${dish.name}`}
                        className="ml-auto text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:text-destructive focus:opacity-100"
                        onClick={() => reportFood('food_item', dish.id)}
                    >
                        <Flag className="size-4" />
                    </button>
                )}
            </div>
        </article>
    );
}
