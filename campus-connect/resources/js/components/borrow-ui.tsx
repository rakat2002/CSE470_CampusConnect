import { Link, usePage } from '@inertiajs/react';
import { BatteryCharging, Cable, Calculator, FlaskConical, Laptop, Package, PencilRuler, Umbrella, Volleyball } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

// Shared pieces for the Smart Campus Borrowing Hub pages (Member 2)

export type BorrowStatus = 'requested' | 'approved' | 'rejected' | 'cancelled' | 'borrowed' | 'overdue' | 'returned';

const tabs = [
    { key: 'catalog', label: 'Catalog', href: '/borrow' },
    { key: 'mine', label: 'My borrowing', href: '/borrow/my' },
    { key: 'desk', label: 'Lending desk', href: '/borrow/desk' },
] as const;

export function BorrowHeader({ active }: { active: (typeof tabs)[number]['key'] }) {
    return (
        <div>
            <div className="rounded-xl bg-brand px-6 py-6 text-brand-foreground">
                <h1 className="text-2xl font-bold tracking-tight">Smart Campus Borrowing Hub</h1>
                <div className="mt-2 h-1 w-16 rounded-full bg-gold" />
                <p className="mt-3 max-w-2xl text-sm opacity-90">
                    Borrow calculators, chargers, umbrellas and more for a few days, from the university or from other students.
                </p>
            </div>

            <nav className="mt-4 flex gap-1 border-b">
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
        </div>
    );
}

// Shows errors sent back with the "borrow" key
export function BorrowError() {
    const { errors } = usePage().props as unknown as { errors: Record<string, string> };

    if (!errors.borrow) return null;

    return <div className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive dark:text-destructive-foreground">{errors.borrow}</div>;
}

const statusStyle: Record<BorrowStatus, { label: string; className: string }> = {
    requested: { label: 'Requested', className: 'border border-brand/40 text-brand' },
    approved: { label: 'Approved', className: 'bg-brand/15 text-brand' },
    borrowed: { label: 'Borrowed', className: 'bg-brand text-brand-foreground' },
    overdue: { label: 'Overdue', className: 'bg-destructive text-white' },
    returned: { label: 'Returned', className: 'bg-gold text-gold-foreground' },
    rejected: { label: 'Rejected', className: 'bg-muted text-muted-foreground' },
    cancelled: { label: 'Cancelled', className: 'bg-muted text-muted-foreground' },
};

export function StatusBadge({ status }: { status: BorrowStatus }) {
    const style = statusStyle[status];

    return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.className}`}>{style.label}</span>;
}

export function OwnerBadge({ ownerType }: { ownerType: 'university' | 'student' }) {
    return ownerType === 'university' ? (
        <span className="rounded-full bg-gold px-2.5 py-0.5 text-xs font-semibold text-gold-foreground">University</span>
    ) : (
        <span className="rounded-full bg-brand px-2.5 py-0.5 text-xs font-semibold text-brand-foreground">Student</span>
    );
}

// A demo picture for each category, so the catalog looks consistent
const categoryIcons: Record<string, LucideIcon> = {
    Calculators: Calculator,
    'Chargers & Power Banks': BatteryCharging,
    'Cables & Adapters': Cable,
    'Umbrellas & Raincoats': Umbrella,
    'Lab Equipment': FlaskConical,
    'Sports Equipment': Volleyball,
    Electronics: Laptop,
    'Stationery & Tools': PencilRuler,
};

// Shows the item's real photo when the owner uploaded one, and the category picture otherwise
export function ItemImage({ category, photoUrl = null, name, className = '' }: { category: string; photoUrl?: string | null; name: string; className?: string }) {
    const Icon = categoryIcons[category] ?? Package;

    return (
        // Product photos have a white background, so their frame is white too (also in dark mode)
        <div className={`flex items-center justify-center overflow-hidden ${photoUrl ? 'bg-white' : 'bg-brand-soft'} ${className}`}>
            {photoUrl ? (
                <img src={photoUrl} alt={name} className="h-full w-full object-contain p-2" />
            ) : (
                <div className="flex aspect-square h-3/5 max-h-28 min-h-10 items-center justify-center rounded-full bg-card shadow-sm ring-2 ring-gold/70">
                    <Icon className="h-1/2 w-1/2 text-brand" strokeWidth={1.5} aria-label={category} />
                </div>
            )}
        </div>
    );
}

// "2026-11-30" plus a number of days, as "YYYY-MM-DD"
export function addDays(date: string, days: number) {
    const value = new Date(`${date}T00:00:00Z`);
    value.setUTCDate(value.getUTCDate() + days);

    return value.toISOString().slice(0, 10);
}

export function days(count: number) {
    return count === 1 ? '1 day' : `${count} days`;
}

export function formatDate(date: string) {
    return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}
