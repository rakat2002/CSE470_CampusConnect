import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Users } from 'lucide-react';
import {
    formatEventDate,
    formatEventTime,
    type CampusEvent,
} from '@/lib/event-utils';

type Attendee = {
    id: number;
    name: string;
    student_id: string | null;
    department: string | null;
    registered_at: string;
};

type Props = {
    event: CampusEvent;
    attendees: Attendee[];
};

export default function EventsAttendees({ event, attendees }: Props) {
    const percentage =
        event.capacity > 0
            ? Math.min((attendees.length / event.capacity) * 100, 100)
            : 0;

    return (
        <>
            <Head title={`Attendees - ${event.title}`} />

            <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
                <Link
                    href={`/events/${event.id}`}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                    <ArrowLeft className="size-4" />
                    Back to Event Details
                </Link>

                <div>
                    <h1 className="text-2xl font-bold tracking-tight">
                        Registered Students
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Attendee list (name, student ID, and department) for your event.
                    </p>
                </div>

                <section className="rounded-2xl border bg-card p-6 shadow-sm">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800 dark:bg-blue-950/60 dark:text-blue-200">
                                {event.category}
                            </span>

                            <h2 className="mt-2.5 text-xl font-bold">{event.title}</h2>

                            <p className="mt-1 text-sm text-muted-foreground">
                                {formatEventDate(event.event_date)} ·{' '}
                                {formatEventTime(event.start_time)} –{' '}
                                {formatEventTime(event.end_time)} · {event.venue}
                            </p>
                        </div>

                        <div className="rounded-xl bg-muted px-5 py-3 text-center">
                            <p className="text-2xl font-bold">
                                {attendees.length} / {event.capacity}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Active Registrations
                            </p>
                        </div>
                    </div>

                    <div className="mt-5">
                        <div className="mb-1.5 flex justify-between text-xs text-muted-foreground">
                            <span>Capacity filled</span>
                            <span>{Math.round(percentage)}%</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-muted">
                            <div
                                className="h-full rounded-full bg-primary transition-all"
                                style={{ width: `${percentage}%` }}
                            />
                        </div>
                    </div>
                </section>

                <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
                    <div className="flex items-center justify-between border-b p-5">
                        <h2 className="font-semibold">Attendees</h2>
                        <span className="text-sm text-muted-foreground">
                            {attendees.length} student(s)
                        </span>
                    </div>

                    {attendees.length === 0 ? (
                        <div className="p-12 text-center">
                            <Users className="mx-auto size-10 text-muted-foreground/50" />
                            <h3 className="mt-3 font-semibold">No registrations yet</h3>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Students who register for this event will appear here.
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-muted/60 text-xs uppercase tracking-wide text-muted-foreground">
                                    <tr>
                                        <th className="px-5 py-3.5">Student Name</th>
                                        <th className="px-5 py-3.5">Student ID</th>
                                        <th className="px-5 py-3.5">Department</th>
                                        <th className="px-5 py-3.5">Registered On</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y">
                                    {attendees.map((attendee) => (
                                        <tr
                                            key={attendee.id}
                                            className="hover:bg-muted/40"
                                        >
                                            <td className="px-5 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                                                        {attendee.name
                                                            .charAt(0)
                                                            .toUpperCase()}
                                                    </div>
                                                    <span className="font-medium">
                                                        {attendee.name}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-5 py-4 text-muted-foreground">
                                                {attendee.student_id || '—'}
                                            </td>
                                            <td className="px-5 py-4 text-muted-foreground">
                                                {attendee.department || '—'}
                                            </td>
                                            <td className="px-5 py-4 text-muted-foreground">
                                                {new Date(
                                                    attendee.registered_at,
                                                ).toLocaleDateString('en-GB', {
                                                    day: 'numeric',
                                                    month: 'short',
                                                    year: 'numeric',
                                                })}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>
        </>
    );
}

EventsAttendees.layout = {
    breadcrumbs: [
        { title: 'Campus Events', href: '/events' },
        { title: 'Attendees', href: '/events/mine' },
    ],
};
