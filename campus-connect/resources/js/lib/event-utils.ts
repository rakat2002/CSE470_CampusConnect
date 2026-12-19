export interface EventNotificationItem {
    id: string;
    data: {
        message: string;
        event_id: number | null;
        url: string;
    };
    created_at: string;
}

export interface EventOrganizer {
    id: number;
    name: string;
    student_id?: string | null;
    department?: string | null;
}

export interface CampusEvent {
    id: number;
    user_id: number;
    title: string;
    description: string;
    category: string;
    event_date: string;
    start_time: string;
    end_time: string;
    venue: string;
    banner_image: string | null;
    banner_url?: string | null;
    capacity: number;
    registration_deadline: string;
    registration_deadline_local?: string | null;
    is_deadline_passed?: boolean;
    status: 'pending' | 'published' | 'rejected' | 'cancelled' | 'completed';
    rejection_reason: string | null;
    active_registrations_count?: number;
    organizer?: EventOrganizer;
}

export function formatEventDate(value: string, options?: Intl.DateTimeFormatOptions): string {
    const [year, month, day] = value.slice(0, 10).split('-').map(Number);

    return new Date(year, month - 1, day).toLocaleDateString(
        'en-GB',
        options ?? {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        },
    );
}

export function formatEventTime(value: string): string {
    const [hours, minutes] = value.split(':').map(Number);
    const date = new Date();
    date.setHours(hours, minutes, 0, 0);

    return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
    });
}

export function formatEventDateTime(value: string): string {
    // Handles both 'YYYY-MM-DDTHH:mm' local campus strings and ISO strings
    const normalized = value.slice(0, 16);
    const match = normalized.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);

    if (match) {
        const [, year, month, day, hour, minute] = match;
        const date = new Date(
            Number(year),
            Number(month) - 1,
            Number(day),
            Number(hour),
            Number(minute),
        );

        return date.toLocaleString('en-GB', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
        });
    }

    return new Date(value).toLocaleString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });
}

export function eventStatusClasses(status: string): string {
    switch (status) {
        case 'published':
            return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300';
        case 'pending':
            return 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300';
        case 'rejected':
            return 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300';
        case 'cancelled':
            return 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300';
        case 'completed':
            return 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300';
        case 'reviewed':
            return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300';
        case 'dismissed':
            return 'bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400';
        default:
            return 'bg-muted text-muted-foreground';
    }
}
