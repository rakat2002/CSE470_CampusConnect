import { Link, usePage } from '@inertiajs/react';

// Shared pieces for the Smart Campus Queue pages (Member 2)

export type QueueTab = 'services' | 'history' | 'counter';
export type TokenStatus = 'waiting' | 'called' | 'served' | 'no_show' | 'cancelled' | 'expired';
export type Availability = 'open' | 'paused' | 'closed';

// Students get two tabs. Admins are students too, and also get the counter.
export function QueueHeader({ active, isAdmin }: { active: QueueTab; isAdmin: boolean }) {
    const tabs: { key: QueueTab; label: string; href: string }[] = [
        { key: 'services', label: 'Services & my tokens', href: '/queue' },
        { key: 'history', label: 'My token history', href: '/queue?view=history' },
        ...(isAdmin ? [{ key: 'counter' as const, label: 'Counter (admin)', href: '/queue/manage' }] : []),
    ];

    return (
        <div>
            <div className="rounded-xl bg-brand px-6 py-6 text-brand-foreground">
                <h1 className="text-2xl font-bold tracking-tight">Smart Campus Queue</h1>
                <div className="mt-2 h-1 w-16 rounded-full bg-gold" />
                <p className="mt-3 max-w-2xl text-sm opacity-90">
                    Take a token, wait anywhere on campus, and come to the office when it is your turn. Pages update by themselves.
                </p>
            </div>

            <nav className="mt-4 flex gap-1 overflow-x-auto border-b">
                {tabs.map((tab) => (
                    <Link
                        key={tab.key}
                        href={tab.href}
                        className={`-mb-px shrink-0 border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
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

// Shows errors sent back with the "queue" key
export function QueueError() {
    const { errors } = usePage().props as unknown as { errors: Record<string, string> };

    if (!errors.queue) return null;

    return <div className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive dark:text-destructive-foreground">{errors.queue}</div>;
}

// 15 -> "#015"
export function tokenLabel(number: number) {
    return `#${String(number).padStart(3, '0')}`;
}

const tokenStyle: Record<TokenStatus, { label: string; className: string }> = {
    waiting: { label: 'Waiting', className: 'border border-brand/40 text-brand' },
    called: { label: 'Your turn', className: 'bg-gold text-gold-foreground' },
    served: { label: 'Served', className: 'bg-brand text-brand-foreground' },
    no_show: { label: 'Missed', className: 'bg-destructive text-white' },
    cancelled: { label: 'Cancelled', className: 'bg-muted text-muted-foreground' },
    expired: { label: 'Expired', className: 'bg-muted text-muted-foreground' },
};

export function TokenBadge({ status }: { status: TokenStatus }) {
    const style = tokenStyle[status];

    return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.className}`}>{style.label}</span>;
}

const availabilityStyle: Record<Availability, { label: string; className: string }> = {
    open: { label: 'Open', className: 'bg-brand/15 text-brand' },
    paused: { label: 'Paused', className: 'bg-gold text-gold-foreground' },
    closed: { label: 'Closed now', className: 'bg-muted text-muted-foreground' },
};

export function AvailabilityBadge({ availability }: { availability: Availability }) {
    const style = availabilityStyle[availability];

    return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.className}`}>{style.label}</span>;
}

export function minutes(value: number) {
    return value === 1 ? '1 min' : `${value} min`;
}
