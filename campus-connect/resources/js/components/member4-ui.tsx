import { router } from '@inertiajs/react';

export type Member4ReportType = 'alumni_profile' | 'ride' | 'housing_post' | 'transport_route';

export function reportItem(type: Member4ReportType, id: number) {
    const reason = window.prompt('Why are you reporting this? (at least 5 characters)');

    if (!reason || reason.trim().length < 5) {
        return;
    }

    router.post(
        '/content-reports',
        { type, id, reason: reason.trim() },
        {
            preserveScroll: true,
            onSuccess: () => window.alert('Thank you. The admin will review your report.'),
        },
    );
}

const badgeStyles: Record<string, string> = {
    open: 'bg-brand/15 text-brand',
    available: 'bg-brand/15 text-brand',
    verified: 'bg-brand text-brand-foreground',
    accepted: 'bg-brand text-brand-foreground',
    completed: 'bg-brand/15 text-brand',
    pending: 'bg-gold text-gold-foreground',
    rescheduled: 'bg-gold text-gold-foreground',
    full: 'bg-gold text-gold-foreground',
    filled: 'bg-muted text-muted-foreground',
    closed: 'bg-muted text-muted-foreground',
    cancelled: 'bg-muted text-muted-foreground',
    rejected: 'bg-destructive text-white',
    hidden: 'bg-destructive text-white',
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
    const key = status.toLowerCase();
    const style = badgeStyles[key] ?? 'bg-muted text-muted-foreground';
    const text = label ?? status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

    return (
        <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${style}`}>
            {text}
        </span>
    );
}

export function PageBanner({
    title,
    subtitle,
    children,
}: {
    title: string;
    subtitle: string;
    children?: React.ReactNode;
}) {
    return (
        <div className="rounded-xl bg-brand px-6 py-6 text-brand-foreground">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
                    <div className="mt-2 h-1 w-16 rounded-full bg-gold" />
                    <p className="mt-3 max-w-2xl text-sm opacity-90">{subtitle}</p>
                </div>
                {children && <div className="flex flex-wrap gap-2">{children}</div>}
            </div>
        </div>
    );
}

export function formatShortDate(value: string) {
    return new Date(value).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}
