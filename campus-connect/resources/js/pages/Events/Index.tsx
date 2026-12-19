import { Head, Link, router, usePage } from '@inertiajs/react';
import { Bell, Calendar, Clock, MapPin, Plus, Search, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    formatEventDate,
    formatEventDateTime,
    formatEventTime,
    type CampusEvent,
    type EventNotificationItem,
} from '@/lib/event-utils';

interface Props {
    events: CampusEvent[];
    categories: string[];
    filters: {
        search?: string | null;
        category?: string | null;
        date?: string | null;
    };
    notifications: EventNotificationItem[];
}

export default function EventsIndex({
    events,
    categories,
    filters,
    notifications = [],
}: Props) {
    const { flash } = usePage().props as unknown as {
        flash?: { success?: string | null; error?: string | null };
    };

    const [search, setSearch] = useState(filters.search ?? '');
    const [category, setCategory] = useState(filters.category ?? '');
    const [date, setDate] = useState(filters.date ?? '');

    function applyFilters(e: FormEvent) {
        e.preventDefault();

        router.get(
            '/events',
            {
                search: search || undefined,
                category: category || undefined,
                date: date || undefined,
            },
            {
                preserveState: true,
                preserveScroll: true,
            },
        );
    }

    function clearFilters() {
        setSearch('');
        setCategory('');
        setDate('');

        router.get('/events', {}, { preserveScroll: true });
    }

    function markAllRead() {
        router.post('/events/notifications/read', {}, { preserveScroll: true });
    }

    return (
        <>
            <Head title="Campus Events" />

            <div className="space-y-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            Campus Events
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Browse published university and student-organized events. All events are free to attend.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <Button asChild variant="outline">
                            <Link href="/events/mine">My Events</Link>
                        </Button>
                        <Button asChild>
                            <Link href="/events/create">
                                <Plus className="size-4" />
                                Create Event
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Flash messages */}
                {flash?.success && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                        {flash.success}
                    </div>
                )}
                {flash?.error && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                        {flash.error}
                    </div>
                )}

                {/* Unread notifications */}
                {notifications.length > 0 && (
                    <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900/60 dark:bg-blue-950/30">
                        <div className="mb-2 flex items-center justify-between gap-2">
                            <h2 className="flex items-center gap-2 text-sm font-semibold text-blue-900 dark:text-blue-200">
                                <Bell className="size-4" />
                                Event Updates ({notifications.length})
                            </h2>
                            <Button
                                size="sm"
                                variant="ghost"
                                onClick={markAllRead}
                                className="text-xs text-blue-800 hover:bg-blue-100 dark:text-blue-200 dark:hover:bg-blue-900/50"
                            >
                                Mark all read
                            </Button>
                        </div>
                        <ul className="space-y-1.5 text-sm text-blue-900 dark:text-blue-100">
                            {notifications.slice(0, 5).map((notification) => (
                                <li
                                    key={notification.id}
                                    className="flex flex-wrap items-center justify-between gap-2"
                                >
                                    <span>{notification.data.message}</span>
                                    {notification.data.event_id && (
                                        <Link
                                            href={notification.data.url}
                                            className="text-xs font-medium underline"
                                        >
                                            View
                                        </Link>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* Search & Filters */}
                <form
                    onSubmit={applyFilters}
                    className="grid gap-4 rounded-xl border bg-card p-4 shadow-sm md:grid-cols-12"
                >
                    <div className="md:col-span-5">
                        <label
                            htmlFor="event-search"
                            className="mb-1 block text-sm font-medium"
                        >
                            Search
                        </label>
                        <div className="relative">
                            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                id="event-search"
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search title, description, or venue..."
                                className="pl-9"
                            />
                        </div>
                    </div>

                    <div className="md:col-span-3">
                        <label
                            htmlFor="event-category"
                            className="mb-1 block text-sm font-medium"
                        >
                            Category
                        </label>
                        <select
                            id="event-category"
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            <option value="">All Categories</option>
                            {categories.map((cat) => (
                                <option key={cat} value={cat}>
                                    {cat}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="md:col-span-2">
                        <label
                            htmlFor="event-date"
                            className="mb-1 block text-sm font-medium"
                        >
                            Date
                        </label>
                        <Input
                            id="event-date"
                            type="date"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                        />
                    </div>

                    <div className="flex items-end gap-2 md:col-span-2">
                        <Button type="submit" className="flex-1">
                            Filter
                        </Button>
                        {(filters.search || filters.category || filters.date) && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={clearFilters}
                            >
                                Clear
                            </Button>
                        )}
                    </div>
                </form>

                {/* Results count */}
                <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">
                        Showing <strong className="text-foreground">{events.length}</strong>{' '}
                        published {events.length === 1 ? 'event' : 'events'}
                    </p>
                </div>

                {/* Events grid */}
                {events.length === 0 ? (
                    <div className="rounded-xl border border-dashed bg-card p-12 text-center">
                        <Calendar className="mx-auto size-10 text-muted-foreground/60" />
                        <h3 className="mt-3 text-lg font-semibold">
                            No published events found
                        </h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Try adjusting your filters or submit a new event for the campus community.
                        </p>
                        <Button asChild className="mt-4">
                            <Link href="/events/create">+ Submit an Event</Link>
                        </Button>
                    </div>
                ) : (
                    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                        {events.map((event) => {
                            const registeredCount = event.active_registrations_count ?? 0;
                            const seatsLeft = Math.max(0, event.capacity - registeredCount);
                            const isFull = seatsLeft === 0;
                            const deadlinePassed = Boolean(event.is_deadline_passed);

                            const bannerSrc =
                                event.banner_url ??
                                (event.banner_image ? `/storage/${event.banner_image}` : null);

                            return (
                                <article
                                    key={event.id}
                                    className="flex flex-col overflow-hidden rounded-2xl border bg-card shadow-sm transition hover:shadow-md"
                                >
                                    {bannerSrc ? (
                                        <img
                                            src={bannerSrc}
                                            alt={event.title}
                                            className="h-44 w-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-44 items-center justify-center bg-muted">
                                            <Calendar className="size-12 text-muted-foreground/50" />
                                        </div>
                                    )}

                                    <div className="flex flex-1 flex-col p-5">
                                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800 dark:bg-blue-950/60 dark:text-blue-200">
                                                {event.category}
                                            </span>

                                            {isFull ? (
                                                <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700 dark:bg-red-950/60 dark:text-red-300">
                                                    Full
                                                </span>
                                            ) : deadlinePassed ? (
                                                <span className="rounded-full bg-zinc-200 px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                                                    Deadline Passed
                                                </span>
                                            ) : (
                                                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                                    Open · Free
                                                </span>
                                            )}
                                        </div>

                                        <h3 className="text-lg font-semibold leading-snug">
                                            {event.title}
                                        </h3>

                                        <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
                                            {event.description}
                                        </p>

                                        <div className="mt-4 flex-1 space-y-2 text-sm text-muted-foreground">
                                            <p className="flex items-center gap-2">
                                                <Calendar className="size-4 shrink-0" />
                                                <span>{formatEventDate(event.event_date)}</span>
                                            </p>
                                            <p className="flex items-center gap-2">
                                                <Clock className="size-4 shrink-0" />
                                                <span>
                                                    {formatEventTime(event.start_time)} –{' '}
                                                    {formatEventTime(event.end_time)}
                                                </span>
                                            </p>
                                            <p className="flex items-center gap-2">
                                                <MapPin className="size-4 shrink-0" />
                                                <span className="truncate">{event.venue}</span>
                                            </p>
                                            <p className="flex items-center gap-2">
                                                <Users className="size-4 shrink-0" />
                                                <span>
                                                    <strong className="text-foreground">
                                                        {seatsLeft}
                                                    </strong>{' '}
                                                    of {event.capacity} seats left
                                                </span>
                                            </p>
                                            <p className="text-xs">
                                                Deadline:{' '}
                                                {formatEventDateTime(
                                                    event.registration_deadline_local ??
                                                        event.registration_deadline,
                                                )}
                                            </p>
                                        </div>

                                        <div className="mt-4 border-t pt-3">
                                            <p className="mb-3 text-xs text-muted-foreground">
                                                Organizer: {event.organizer?.name ?? 'University'}
                                            </p>
                                            <Button asChild className="w-full">
                                                <Link href={`/events/${event.id}`}>
                                                    View Details
                                                </Link>
                                            </Button>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>
        </>
    );
}

EventsIndex.layout = {
    breadcrumbs: [{ title: 'Campus Events', href: '/events' }],
};
