
import AppLayout from '@/layouts/app-layout';
import { Head, router } from '@inertiajs/react';
import { useState } from 'react';

interface AcademicEvent {
    id: number;
    title: string;
    event_type: 'deadline' | 'exam';
    exam_type: 'midterm' | 'final' | null;
    department: string | null;
    academic_session: string;
    semester: string;
    description: string | null;
    event_date: string;
    end_date: string | null;
    start_time: string | null;
    end_time: string | null;
    venue: string | null;
    status: string;
}

interface AcademicNotification {
    id: string;
    data: {
        title: string;
        message: string;
        event_date: string;
        event_type: string;
    };
}

interface Props {
    events: AcademicEvent[];
    filters: {
        event_type?: string | null;
        academic_session?: string | null;
        semester?: string | null;
    };
    notifications: AcademicNotification[];
}

function formatDate(date: string) {
    const [year, month, day] = date.substring(0, 10).split('-');
    return new Date(Number(year), Number(month) - 1, Number(day))
        .toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        });
}

export default function Index({ events, filters, notifications }: Props) {
    const [eventType, setEventType] = useState(filters.event_type || '');
    const [session, setSession] = useState(filters.academic_session || '');
    const [semester, setSemester] = useState(filters.semester || '');

    function applyFilters(e: React.FormEvent) {
        e.preventDefault();

        router.get(
            '/academic-events',
            {
                event_type: eventType,
                academic_session: session,
                semester: semester,
            },
            {
                preserveState: true,
                preserveScroll: true,
            },
        );
    }

    function clearFilters() {
        setEventType('');
        setSession('');
        setSemester('');

        router.get('/academic-events');
    }

    return (
        <AppLayout>
            <Head title="Academic Deadlines & Exam Schedules" />

            <div className="space-y-6 p-4 md:p-6">
                <div>
                    <h1 className="text-2xl font-bold">
                        Academic Deadlines & Exam Schedules
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        View academic deadlines, midterm and final exam schedules.
                    </p>
                </div>

                {notifications.length > 0 && (
                    <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-950">
                        <h2 className="mb-3 font-semibold">
                            Academic Notifications
                        </h2>

                        <div className="space-y-3">
                            {notifications.map((notification) => (
                                <div
                                    key={notification.id}
                                    className="border-b border-blue-200 pb-3 last:border-0 last:pb-0 dark:border-blue-900"
                                >
                                    <p className="font-medium">
                                        {notification.data.title}
                                    </p>
                                    <p className="text-sm">
                                        {notification.data.message}
                                    </p>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        New date: {formatDate(notification.data.event_date)}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <form
                    onSubmit={applyFilters}
                    className="grid gap-4 rounded-lg border p-4 md:grid-cols-4"
                >
                    <div>
                        <label className="mb-1 block text-sm font-medium">
                            Event Type
                        </label>
                        <select
                            value={eventType}
                            onChange={(e) => setEventType(e.target.value)}
                            className="w-full rounded-md border bg-background p-2 text-sm"
                        >
                            <option value="">All Events</option>
                            <option value="deadline">Academic Deadlines</option>
                            <option value="exam">Exam Schedules</option>
                        </select>
                    </div>

                    <div>
                        <label className="mb-1 block text-sm font-medium">
                            Academic Session
                        </label>
                        <input
                            value={session}
                            onChange={(e) => setSession(e.target.value)}
                            placeholder="e.g. 2026-2027"
                            className="w-full rounded-md border bg-background p-2 text-sm"
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-sm font-medium">
                            Semester
                        </label>
                        <input
                            value={semester}
                            onChange={(e) => setSemester(e.target.value)}
                            placeholder="e.g. Spring 2027"
                            className="w-full rounded-md border bg-background p-2 text-sm"
                        />
                    </div>

                    <div className="flex items-end gap-2">
                        <button
                            type="submit"
                            className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground"
                        >
                            Filter
                        </button>
                        <button
                            type="button"
                            onClick={clearFilters}
                            className="rounded-md border px-4 py-2 text-sm"
                        >
                            Clear
                        </button>
                    </div>
                </form>

                <div>
                    <h2 className="mb-3 text-lg font-semibold">
                        Published Academic Events
                    </h2>

                    {events.length === 0 ? (
                        <div className="rounded-lg border p-8 text-center">
                            <p className="font-medium">
                                No academic information available
                            </p>
                            <p className="mt-1 text-sm text-muted-foreground">
                                No published events match your selected filters.
                            </p>
                        </div>
                    ) : (
                        <div className="grid gap-4 md:grid-cols-2">
                            {events.map((event) => (
                                <div
                                    key={event.id}
                                    className="rounded-lg border p-5 shadow-sm"
                                >
                                    <div className="mb-3 flex flex-wrap items-center gap-2">
                                        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-800 dark:bg-blue-950 dark:text-blue-200">
                                            {event.event_type === 'exam'
                                                ? `${event.exam_type ?? 'Exam'} Exam`
                                                : 'Academic Deadline'}
                                        </span>

                                        {event.status === 'updated' && (
                                            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                                                Updated
                                            </span>
                                        )}
                                    </div>

                                    <h3 className="text-lg font-semibold">
                                        {event.title}
                                    </h3>

                                    <div className="mt-3 space-y-2 text-sm">
                                        <p>
                                            <strong>Date:</strong>{' '}
                                            {formatDate(event.event_date)}
                                            {event.end_date &&
                                                ` - ${formatDate(event.end_date)}`}
                                        </p>

                                        <p>
                                            <strong>Academic Session:</strong>{' '}
                                            {event.academic_session}
                                        </p>

                                        <p>
                                            <strong>Semester:</strong>{' '}
                                            {event.semester}
                                        </p>

                                        {event.department && (
                                            <p>
                                                <strong>Department:</strong>{' '}
                                                {event.department}
                                            </p>
                                        )}

                                        {event.start_time && (
                                            <p>
                                                <strong>Start Time:</strong>{' '}
                                                {event.start_time}
                                            </p>
                                        )}

                                        {event.end_time && (
                                            <p>
                                                <strong>End Time:</strong>{' '}
                                                {event.end_time}
                                            </p>
                                        )}

                                        {event.venue && (
                                            <p>
                                                <strong>Venue:</strong>{' '}
                                                {event.venue}
                                            </p>
                                        )}

                                        {event.description && (
                                            <p className="pt-2 text-muted-foreground">
                                                {event.description}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
