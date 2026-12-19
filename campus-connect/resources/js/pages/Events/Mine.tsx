import { Head, Link, router, usePage } from '@inertiajs/react';
import { Bell, Calendar, Edit, Plus, Users, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    eventStatusClasses,
    formatEventDate,
    formatEventTime,
    type CampusEvent,
    type EventNotificationItem,
} from '@/lib/event-utils';

type Registration = {
    id: number;
    event_id: number;
    user_id: number;
    status: 'registered' | 'cancelled';
    event: CampusEvent;
};

type Props = {
    events: CampusEvent[];
    registrations: Registration[];
    notifications: EventNotificationItem[];
};

export default function EventsMine({
    events,
    registrations,
    notifications = [],
}: Props) {
    const { flash } = usePage().props as unknown as {
        flash?: { success?: string | null; error?: string | null };
    };

    const cancelEvent = (event: CampusEvent) => {
        if (
            confirm(
                `Are you sure you want to cancel "${event.title}"? All registered students will be notified.`,
            )
        ) {
            router.patch(`/events/${event.id}/cancel`, {}, { preserveScroll: true });
        }
    };

    const cancelRegistration = (event: CampusEvent) => {
        if (confirm(`Cancel your registration for "${event.title}"?`)) {
            router.patch(
                `/events/${event.id}/cancel-registration`,
                {},
                { preserveScroll: true },
            );
        }
    };

    const markAllRead = () => {
        router.post('/events/notifications/read', {}, { preserveScroll: true });
    };

    return (
        <>
            <Head title="My Campus Events" />

            <div className="mx-auto max-w-6xl space-y-8 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            My Campus Events
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Manage events you organize, track registrations, and view notifications.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <Button asChild variant="outline">
                            <Link href="/events">Browse Events</Link>
                        </Button>
                        <Button asChild>
                            <Link href="/events/create">
                                <Plus className="size-4" />
                                Submit New Event
                            </Link>
                        </Button>
                    </div>
                </div>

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
                    <section className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900/60 dark:bg-blue-950/30">
                        <div className="mb-3 flex items-center justify-between gap-2">
                            <h2 className="flex items-center gap-2 text-sm font-semibold text-blue-900 dark:text-blue-200">
                                <Bell className="size-4" />
                                Notifications ({notifications.length})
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

                        <ul className="space-y-2 text-sm">
                            {notifications.map((notification) => (
                                <li
                                    key={notification.id}
                                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-background/70 px-3 py-2"
                                >
                                    <span>{notification.data.message}</span>
                                    <Link
                                        href={notification.data.url}
                                        className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                                    >
                                        Open
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {/* Events organized */}
                <section className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl font-semibold">Events I Organized</h2>
                        <span className="text-sm text-muted-foreground">
                            {events.length} event(s)
                        </span>
                    </div>

                    {events.length === 0 ? (
                        <div className="rounded-xl border border-dashed bg-card p-10 text-center">
                            <Calendar className="mx-auto size-10 text-muted-foreground/50" />
                            <p className="mt-2 text-sm text-muted-foreground">
                                You haven&apos;t submitted any events yet.
                            </p>
                            <Button asChild variant="link" className="mt-1">
                                <Link href="/events/create">Submit your first event</Link>
                            </Button>
                        </div>
                    ) : (
                        <div className="grid gap-4 md:grid-cols-2">
                            {events.map((event) => {
                                const canEdit = ['pending', 'published'].includes(event.status);
                                const canCancel = !['cancelled', 'completed'].includes(
                                    event.status,
                                );

                                return (
                                    <article
                                        key={event.id}
                                        className="flex flex-col space-y-4 rounded-xl border bg-card p-5 shadow-sm"
                                    >
                                        <div className="flex flex-wrap items-start justify-between gap-2">
                                            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800 dark:bg-blue-950/60 dark:text-blue-200">
                                                {event.category}
                                            </span>
                                            <span
                                                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${eventStatusClasses(event.status)}`}
                                            >
                                                {event.status}
                                            </span>
                                        </div>

                                        <div>
                                            <Link
                                                href={`/events/${event.id}`}
                                                className="text-lg font-semibold hover:underline"
                                            >
                                                {event.title}
                                            </Link>
                                            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                                                {event.description}
                                            </p>
                                        </div>

                                        <div className="space-y-1 text-xs text-muted-foreground">
                                            <p>
                                                {formatEventDate(event.event_date)} ·{' '}
                                                {formatEventTime(event.start_time)} –{' '}
                                                {formatEventTime(event.end_time)}
                                            </p>
                                            <p>Venue: {event.venue}</p>
                                            <p>
                                                Registrations:{' '}
                                                <strong className="text-foreground">
                                                    {event.active_registrations_count ?? 0}
                                                </strong>{' '}
                                                / {event.capacity}
                                            </p>
                                        </div>

                                        {event.status === 'rejected' &&
                                            event.rejection_reason && (
                                                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                                                    <strong>Rejection reason:</strong>{' '}
                                                    {event.rejection_reason}
                                                </div>
                                            )}

                                        <div className="mt-auto flex flex-wrap gap-2 border-t pt-3">
                                            <Button asChild size="sm" variant="outline">
                                                <Link href={`/events/${event.id}`}>View</Link>
                                            </Button>

                                            <Button asChild size="sm" variant="outline">
                                                <Link href={`/events/${event.id}/attendees`}>
                                                    <Users className="size-3.5" />
                                                    Attendees
                                                </Link>
                                            </Button>

                                            {canEdit && (
                                                <Button asChild size="sm" variant="outline">
                                                    <Link href={`/events/${event.id}/edit`}>
                                                        <Edit className="size-3.5" />
                                                        Edit
                                                    </Link>
                                                </Button>
                                            )}

                                            {canCancel && (
                                                <Button
                                                    size="sm"
                                                    variant="destructive"
                                                    onClick={() => cancelEvent(event)}
                                                >
                                                    <XCircle className="size-3.5" />
                                                    Cancel
                                                </Button>
                                            )}
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </section>

                {/* Events attending */}
                <section className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl font-semibold">Events I&apos;m Attending</h2>
                        <span className="text-sm text-muted-foreground">
                            {
                                registrations.filter((item) => item.status === 'registered')
                                    .length
                            }{' '}
                            active
                        </span>
                    </div>

                    {registrations.length === 0 ? (
                        <div className="rounded-xl border border-dashed bg-card p-10 text-center">
                            <p className="text-sm text-muted-foreground">
                                You haven&apos;t registered for any events yet.
                            </p>
                            <Button asChild variant="link" className="mt-1">
                                <Link href="/events">Explore Campus Events</Link>
                            </Button>
                        </div>
                    ) : (
                        <div className="divide-y rounded-xl border bg-card">
                            {registrations.map((registration) => {
                                const event = registration.event;
                                const canCancelReg =
                                    registration.status === 'registered' &&
                                    event.status === 'published' &&
                                    !event.is_deadline_passed;

                                return (
                                    <div
                                        key={registration.id}
                                        className="flex flex-wrap items-center justify-between gap-4 p-5"
                                    >
                                        <div className="min-w-0 flex-1 space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Link
                                                    href={`/events/${event.id}`}
                                                    className="font-semibold hover:underline"
                                                >
                                                    {event.title}
                                                </Link>
                                                <span
                                                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                                        registration.status === 'registered'
                                                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                                            : 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                                                    }`}
                                                >
                                                    {registration.status}
                                                </span>
                                                <span
                                                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${eventStatusClasses(event.status)}`}
                                                >
                                                    Event: {event.status}
                                                </span>
                                            </div>
                                            <p className="text-sm text-muted-foreground">
                                                {formatEventDate(event.event_date)} ·{' '}
                                                {formatEventTime(event.start_time)} · {event.venue}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                Organized by{' '}
                                                {event.organizer?.name ?? 'Campus Organizer'}
                                            </p>
                                        </div>

                                        <div className="flex flex-wrap gap-2">
                                            <Button asChild size="sm" variant="outline">
                                                <Link href={`/events/${event.id}`}>View</Link>
                                            </Button>

                                            {canCancelReg && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => cancelRegistration(event)}
                                                    className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-900 dark:hover:bg-red-950/40"
                                                >
                                                    Cancel Registration
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>
            </div>
        </>
    );
}

EventsMine.layout = {
    breadcrumbs: [
        { title: 'Campus Events', href: '/events' },
        { title: 'My Events', href: '/events/mine' },
    ],
};
