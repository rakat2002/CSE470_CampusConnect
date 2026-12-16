import { Link, router, usePage } from '@inertiajs/react';
import { Star } from 'lucide-react';



export type OrderStatus = 'placed' | 'accepted' | 'preparing' | 'ready' | 'completed' | 'rejected' | 'cancelled';

export const CATEGORY_EMOJI: Record<string, string> = {
    'Rice & Curry': '🍛',
    'Biryani & Khichuri': '🍚',
    Snacks: '🥟',
    'Fast Food': '🍔',
    'Noodles & Pasta': '🍜',
    'Desserts & Sweets': '🍮',
    Drinks: '🥤',
    'Healthy & Salad': '🥗',
    Other: '🍽️',
};

export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function taka(amount: number) {
    return `৳${amount.toLocaleString('en-US')}`;
}

export function FoodHeader({ active, isAdmin = false }: { active: 'menu' | 'orders' | 'kitchen' | 'admin'; isAdmin?: boolean }) {
    const tabs = [
        { key: 'menu', label: 'Menu', href: '/food' },
        { key: 'orders', label: 'My orders', href: '/food/orders' },
        { key: 'kitchen', label: 'My kitchen', href: '/food/kitchen' },
        ...(isAdmin ? [{ key: 'admin', label: 'Admin', href: '/food/admin' }] : []),
    ];

    return (
        <nav className="flex gap-1 border-b">
            {tabs.map((tab) => (
                <Link
                    key={tab.key}
                    href={tab.href}
                    className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
                        active === tab.key ? 'border-brand text-brand' : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                >
                    {tab.label}
                </Link>
            ))}
        </nav>
    );
}


export function FoodError() {
    const { errors } = usePage().props as unknown as { errors: Record<string, string> };
    const message = errors.food ?? errors.report;

    if (!message) return null;

    return <div className="rounded-lg border border-destructive bg-destructive/10 p-3 text-sm text-destructive dark:text-destructive-foreground">{message}</div>;
}

export function DishImage({ url, name, category, className = '' }: { url: string | null; name: string; category: string; className?: string }) {
    return (
        <div className={`flex items-center justify-center overflow-hidden ${url ? 'bg-white' : 'bg-brand-soft'} ${className}`}>
            {url ? (
                <img src={url} alt={name} className="h-full w-full object-cover" />
            ) : (
                <span className="text-5xl" role="img" aria-label={category}>
                    {CATEGORY_EMOJI[category] ?? '🍽️'}
                </span>
            )}
        </div>
    );
}

export function Stars({ value, count }: { value: number; count?: number }) {
    if (count === 0) return <span className="text-xs text-muted-foreground">No reviews yet</span>;

    return (
        <span className="inline-flex items-center gap-1 text-sm">
            <Star className="size-4 fill-gold text-gold" />
            <span className="font-medium">{value.toFixed(1)}</span>
            {count !== undefined && <span className="text-muted-foreground">({count})</span>}
        </span>
    );
}

const statusStyle: Record<OrderStatus, { label: string; className: string }> = {
    placed: { label: 'Placed', className: 'border border-brand/40 text-brand' },
    accepted: { label: 'Accepted', className: 'bg-brand/15 text-brand' },
    preparing: { label: 'Preparing', className: 'bg-brand/15 text-brand' },
    ready: { label: 'Ready', className: 'bg-brand text-brand-foreground' },
    completed: { label: 'Completed', className: 'bg-gold text-gold-foreground' },
    rejected: { label: 'Rejected', className: 'bg-destructive text-white' },
    cancelled: { label: 'Cancelled', className: 'bg-muted text-muted-foreground' },
};

// For delivery orders, "Ready" means the seller is bringing it
const stepLabel = (status: OrderStatus, delivery: boolean) => (delivery && status === 'ready' ? 'On the way' : statusStyle[status].label);

export function OrderBadge({ status, delivery = false }: { status: OrderStatus; delivery?: boolean }) {
    const style = statusStyle[status];

    return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.className}`}>{stepLabel(status, delivery)}</span>;
}


export const ORDER_STEPS: OrderStatus[] = ['placed', 'accepted', 'preparing', 'ready', 'completed'];

export function OrderProgress({ status, delivery = false }: { status: OrderStatus; delivery?: boolean }) {
    const current = ORDER_STEPS.indexOf(status);

    if (current === -1) return null;

    return (
        <ol className="flex items-center gap-1">
            {ORDER_STEPS.map((step, index) => (
                <li key={step} className="flex flex-1 flex-col gap-1">
                    <span className={`h-1.5 rounded-full ${index <= current ? 'bg-brand' : 'bg-muted'}`} />
                    <span className={`text-[11px] ${index === current ? 'font-semibold text-brand' : 'text-muted-foreground'}`}>{stepLabel(step, delivery)}</span>
                </li>
            ))}
        </ol>
    );
}


export function reportFood(type: 'food_seller' | 'food_item', id: number) {
    const reason = window.prompt('Why are you reporting this? (at least 5 characters)');

    if (!reason || reason.trim().length < 5) return;

    router.post('/content-reports', { type, id, reason: reason.trim() }, { preserveScroll: true, onSuccess: () => window.alert('Thank you. The admin will review your report.') });
}
