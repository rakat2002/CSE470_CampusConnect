import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    Calendar,
    Clock,
    Edit,
    Flag,
    MapPin,
    Users,
    XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    eventStatusClasses,
    formatEventDate,
    formatEventDateTime,
    formatEventTime,
    type CampusEvent,
} from '@/lib/event-utils';

type Registration = {
    id: number;
    event_id: number;
    user_id: number;
    status: 'registered' | 'cancelled';
} | null;

type Props = {
    event: CampusEvent;
    registration: Registration;
    seatsLeft: number;
    isFull: boolean;
    deadlinePassed: boolean;
    isOrganizer: boolean;
    isAdmin: boolean;
    canManage: boolean;
    hasReported: boolean;
};

export default function EventsShow({
    event,
    registration,
    seatsLeft,
    isFull,
    deadlinePassed,
    isOrganizer,
    canManage,
    hasReported,
}: Props) {
    const { flash, errors } = usePage().props as unknown as {
        flash?: { success?: string | null; error?: string | null };
        errors?: Record<string, string>;
    };

    const [reportReason, setReportReason] = useState('');
    const [showReportForm, setShowReportForm] = useState(false);

    const isRegistered = registration?.status === 'registered';
    const isPublished = event.status === 'published';

    const canRegister = isPublished && !isRegistered && !isFull && !deadlinePassed;
    const canCancelRegistration = isPublished && isRegistered && !deadlinePassed;
    const canEdit = canManage && ['pending', 'published'].includes(event.status);
    const canCancelEvent = canManage && !['cancelled', 'completed'].includes(event.status);

    const registerButtonLabel = isFull
        ? 'Full'
        : event.status === 'cancelled'
          ? 'Event Cancelled'
          : event.status === 'completed'
            ? 'Event Completed'
            : !isPublished
              ? 'Not Published'
              : deadlinePassed
                ? 'Deadline Passed'
                : 'Register Now';

    const bannerSrc =
        event.banner_url ??
        (event.banner_image ? `/storage/${event.banner_image}` : null);

    const submitReport = () => {
        if (reportReason.trim().length < 10) {
            return;
        }

        router.post(
            `/events/${event.id}/report`,
            { reason: reportReason.trim() },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setReportReason('');
                    setShowReportForm(false);
                },
            },
        );
    };

    const handleCancelEvent = () => {
        if (
            confirm(
                `Are you sure you want to cancel "${event.title}"? All registered students will be notified.`,
            )
        ) {
            router.patch(`/events/${event.id}/cancel`, {}, { preserveScroll: true });
        }
    };

    const handleCancelRegistration = () => {
        if (confirm(`Cancel your registration for "${event.title}"?`)) {
            router.patch(
                `/events/${event.id}/cancel-registration`,
                {},
                { preserveScroll: true },
            );
        }
    };

    return (
        <>
            <Head title={event.title} />

            <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
                <Link
                    href="/events"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                    <ArrowLeft className="size-4" />
                    Back to Campus Events
                </Link>

                {/* Flash & Error banners */}
                {flash?.success && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                        {flash.success}
                    </div>
                )}
                {(flash?.error || errors?.registration || errors?.event) && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                        {flash?.error || errors?.registration || errors?.event}
                    </div>
                )}

                {bannerSrc ? (
                    <img
                        src={bannerSrc}
                        alt={event.title}
                        className="h-64 w-full rounded-2xl border object-cover sm:h-80"
                    />
                ) : (
                    <div className="flex h-56 items-center justify-center rounded-2xl border bg-muted">
                        <Calendar className="size-16 text-muted-foreground/40" />
                    </div>
                )}

                <div className="grid gap-6 md:grid-cols-[1fr_320px]">
                    {/* Main details */}
                    <div className="space-y-6">
                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800 dark:bg-blue-950/60 dark:text-blue-200">
                                    {event.category}
                                </span>
                                <span
                                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${eventStatusClasses(event.status)}`}
                                >
                                    {event.status}
                                </span>
                                {isPublished && isFull && (
                                    <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700 dark:bg-red-950/60 dark:text-red-300">
                                        Full
                                    </span>
                                )}
                            </div>

                            <h1 className="mt-3 text-3xl font-bold tracking-tight">
                                {event.title}
                            </h1>

                            <p className="mt-2 text-sm text-muted-foreground">
                                Organized by{' '}
                                <strong className="text-foreground">
                                    {event.organizer?.name ?? 'Campus Organizer'}
                                </strong>
                                {event.organizer?.department
                                    ? ` · ${event.organizer.department}`
                                    : ''}
                            </p>
                        </div>

                        {event.status === 'rejected' && event.rejection_reason && (
                            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                                <p className="font-semibold">Admin Rejection Reason</p>
                                <p className="mt-1">{event.rejection_reason}</p>
                            </div>
                        )}

                        {event.status === 'pending' && (
                            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
                                This event is waiting for Admin approval. It will not appear in search until approved.
                            </div>
                        )}

                        <section className="rounded-xl border bg-card p-6 shadow-sm">
                            <h2 className="mb-3 text-lg font-semibold">About This Event</h2>
                            <p className="whitespace-pre-line text-sm leading-7 text-muted-foreground">
                                {event.description}
                            </p>
                        </section>

                        <section className="rounded-xl border bg-card p-6 shadow-sm">
                            <h2 className="mb-4 text-lg font-semibold">Event Schedule & Details</h2>

                            <div className="grid gap-5 sm:grid-cols-2">
                                <div className="flex items-start gap-3">
                                    <Calendar className="mt-0.5 size-4 text-muted-foreground" />
                                    <div>
                                        <p className="text-xs text-muted-foreground">Date</p>
                                        <p className="text-sm font-medium">
                                            {formatEventDate(event.event_date, {
                                                weekday: 'long',
                                                day: 'numeric',
                                                month: 'long',
                                                year: 'numeric',
                                            })}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-3">
                                    <Clock className="mt-0.5 size-4 text-muted-foreground" />
                                    <div>
                                        <p className="text-xs text-muted-foreground">Time</p>
                                        <p className="text-sm font-medium">
                                            {formatEventTime(event.start_time)} –{' '}
                                            {formatEventTime(event.end_time)}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-3">
                                    <MapPin className="mt-0.5 size-4 text-muted-foreground" />
                                    <div>
                                        <p className="text-xs text-muted-foreground">Venue</p>
                                        <p className="text-sm font-medium">{event.venue}</p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-3">
                                    <AlertTriangle className="mt-0.5 size-4 text-muted-foreground" />
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                            Registration Deadline
                                        </p>
                                        <p className="text-sm font-medium">
                                            {formatEventDateTime(
                                                event.registration_deadline_local ??
                                                    event.registration_deadline,
                                            )}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* Report Event (students only, published events, not organizer) */}
                        {isPublished && !isOrganizer && (
                            <div className="space-y-3">
                                {hasReported ? (
                                    <p className="text-sm text-muted-foreground">
                                        You have reported this event. An administrator will review it.
                                    </p>
                                ) : (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setShowReportForm((v) => !v)}
                                        className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-900 dark:hover:bg-red-950/40"
                                    >
                                        <Flag className="size-4" />
                                        Report Inappropriate Event
                                    </Button>
                                )}

                                {showReportForm && (
                                    <section className="space-y-3 rounded-xl border border-red-200 bg-card p-5 dark:border-red-900">
                                        <h3 className="text-sm font-semibold">
                                            Report this event to Admin
                                        </h3>
                                        <textarea
                                            value={reportReason}
                                            onChange={(e) => setReportReason(e.target.value)}
                                            placeholder="Explain why this event is inappropriate (at least 10 characters)..."
                                            rows={3}
                                            className="w-full rounded-md border border-input bg-background p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                        />
                                        {errors?.reason && (
                                            <p className="text-xs text-red-600">{errors.reason}</p>
                                        )}
                                        <div className="flex gap-2">
                                            <Button
                                                size="sm"
                                                variant="destructive"
                                                onClick={submitReport}
                                                disabled={reportReason.trim().length < 10}
                                            >
                                                Submit Report
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => setShowReportForm(false)}
                                            >
                                                Close
                                            </Button>
                                        </div>
                                    </section>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Sidebar */}
                    <aside className="space-y-4">
                        <div className="rounded-xl border bg-card p-6 shadow-sm space-y-4">
                            <h2 className="text-lg font-semibold">Registration</h2>

                            <div>
                                <p className="text-xs text-muted-foreground">Seats Left</p>
                                <p className="text-2xl font-bold">
                                    {isFull ? (
                                        <span className="text-red-600">Full</span>
                                    ) : (
                                        <>
                                            <span>{seatsLeft}</span>
                                            <span className="text-base font-normal text-muted-foreground">
                                                {' '}
                                                / {event.capacity}
                                            </span>
                                        </>
                                    )}
                                </p>
                            </div>

                            {isRegistered ? (
                                <div className="space-y-3">
                                    <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                                        You are registered for this event.
                                    </p>

                                    {canCancelRegistration ? (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={handleCancelRegistration}
                                            className="w-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-900 dark:hover:bg-red-950/40"
                                        >
                                            Cancel Registration
                                        </Button>
                                    ) : (
                                        <p className="text-xs text-muted-foreground">
                                            {!isPublished
                                                ? 'This event is no longer active.'
                                                : 'The cancellation deadline has passed.'}
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    <Button
                                        type="button"
                                        disabled={!canRegister}
                                        onClick={() =>
                                            router.post(
                                                `/events/${event.id}/register`,
                                                {},
                                                { preserveScroll: true },
                                            )
                                        }
                                        className="w-full"
                                    >
                                        {registerButtonLabel}
                                    </Button>

                                    {!canRegister && (
                                        <p className="text-center text-xs text-red-600 dark:text-red-400">
                                            {event.status === 'cancelled'
                                                ? 'This event has been cancelled.'
                                                : event.status === 'completed'
                                                  ? 'This event has already completed.'
                                                  : !isPublished
                                                    ? 'Registrations open once published.'
                                                    : isFull
                                                      ? 'All seats are taken.'
                                                      : 'The registration deadline has passed.'}
                                        </p>
                                    )}
                                </div>
                            )}

                            <div className="border-t pt-4 text-xs text-muted-foreground space-y-1">
                                <p className="flex items-center gap-1.5">
                                    <Users className="size-3.5" />
                                    <strong className="text-foreground">
                                        {event.active_registrations_count ?? 0}
                                    </strong>{' '}
                                    of {event.capacity} registered
                                </p>
                                <p>Free admission — no tickets or payments required.</p>
                            </div>
                        </div>

                        {/* Organizer / Admin management card */}
                        {canManage && (
                            <div className="rounded-xl border bg-card p-5 shadow-sm space-y-2.5">
                                <h3 className="text-sm font-semibold">Manage Event</h3>

                                <Button asChild variant="outline" size="sm" className="w-full justify-start">
                                    <Link href={`/events/${event.id}/attendees`}>
                                        <Users className="size-4" />
                                        View Registered Students
                                    </Link>
                                </Button>

                                {canEdit && (
                                    <Button asChild variant="outline" size="sm" className="w-full justify-start">
                                        <Link href={`/events/${event.id}/edit`}>
                                            <Edit className="size-4" />
                                            Edit Event
                                        </Link>
                                    </Button>
                                )}

                                {canCancelEvent && (
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        size="sm"
                                        onClick={handleCancelEvent}
                                        className="w-full justify-start"
                                    >
                                        <XCircle className="size-4" />
                                        Cancel Event
                                    </Button>
                                )}
                            </div>
                        )}
                    </aside>
                </div>
            </div>
        </>
    );
}

EventsShow.layout = {
    breadcrumbs: [
        { title: 'Campus Events', href: '/events' },
        { title: 'Event Details', href: '/events' },
    ],
};
