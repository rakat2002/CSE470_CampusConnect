
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { useState } from 'react';

type CalendarItem = {
    id: number;
    title: string;
    department: string | null;
    academic_session: string;
    semester: string;
    start_date: string;
    end_date: string;
    class_dates: unknown[] | null;
    holidays: unknown[] | null;
    breaks: unknown[] | null;
    status: 'published' | 'updated';
};

type AcademicEvent = {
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
};

type AcademicNotification = {
    id: string;
    data: {
        title: string;
        message: string;
        event_date?: string;
        start_date?: string;
        event_type?: string;
    };
};

type Props = {
    calendars: CalendarItem[];
    events: AcademicEvent[];
    filters: {
        event_type?: string | null;
        academic_session?: string | null;
        semester?: string | null;
    };
    notifications: AcademicNotification[];
};

function formatDate(date: string | null | undefined) {
    if (!date) return 'Not specified';

    const datePart = date.substring(0, 10);
    const parts = datePart.split('-');

    if (parts.length !== 3) return 'Not specified';

    const year = Number(parts[0]);
    const month = Number(parts[1]);
    const day = Number(parts[2]);

    const parsedDate = new Date(year, month - 1, day);

    if (Number.isNaN(parsedDate.getTime())) {
        return 'Not specified';
    }

    return parsedDate.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
}

function showList(items: unknown[] | null) {
    if (!items || items.length === 0) {
        return (
            <p className="text-sm text-gray-500">
                No information available.
            </p>
        );
    }

    return (
        <ul className="list-disc space-y-1 pl-5 text-sm text-gray-700">
            {items.map((item, index) => (
                <li key={index}>
                    {typeof item === 'string'
                        ? item
                        : JSON.stringify(item)}
                </li>
            ))}
        </ul>
    );
}

export default function Calendar({
    calendars,
    events,
    filters,
    notifications,
}: Props) {
    const [eventType, setEventType] = useState(filters.event_type || '');
    const [session, setSession] = useState(filters.academic_session || '');
    const [semester, setSemester] = useState(filters.semester || '');

    function applyFilters(e: React.FormEvent) {
        e.preventDefault();

        router.get(
            '/semester-calendar',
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

        router.get('/semester-calendar');
    }

    return (
        <AppLayout>
            <Head title="Semester & Academic Calendar" />

            <div className="mx-auto max-w-6xl space-y-8 p-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">
                        Semester & Academic Calendar
                    </h1>
                    <p className="mt-2 text-sm text-gray-600">
                        View official semester information, academic deadlines
                        and examination schedules.
                    </p>
                </div>

                {notifications.length > 0 && (
                    <section className="rounded-xl border border-blue-200 bg-blue-50 p-5">
                        <h2 className="mb-3 text-lg font-semibold">
                            Academic Notifications
                        </h2>

                        <div className="space-y-3">
                            {notifications.map((notification) => (
                                <div
                                    key={notification.id}
                                    className="border-b border-blue-200 pb-3 last:border-0 last:pb-0"
                                >
                                    <p className="font-medium">
                                        {notification.data.title}
                                    </p>

                                    <p className="text-sm">
                                        {notification.data.message}
                                    </p>

                                    <p className="mt-1 text-xs text-gray-600">
                                        New date:{' '}
                                        {formatDate(
                                            notification.data.start_date ||
                                                notification.data.event_date ||
                                                '',
                                        )}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                <section className="space-y-4">
                    <div>
                        <h2 className="text-xl font-semibold">
                            Official Semester Information
                        </h2>
                        <p className="mt-1 text-sm text-gray-600">
                            Semester dates, class dates, holidays and breaks.
                        </p>
                    </div>

                    {calendars.length === 0 ? (
                        <div className="rounded-xl border p-6 text-center">
                            No published semester calendars available.
                        </div>
                    ) : (
                        calendars.map((calendar) => (
                            <div
                                key={calendar.id}
                                className="space-y-5 rounded-xl border bg-white p-6 shadow-sm"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <h3 className="text-lg font-semibold">
                                            {calendar.title}
                                        </h3>

                                        <p className="mt-1 text-sm text-gray-600">
                                            {calendar.academic_session} ·{' '}
                                            {calendar.semester}
                                        </p>

                                        <p className="text-sm text-gray-600">
                                            Department:{' '}
                                            {calendar.department ||
                                                'All Departments'}
                                        </p>
                                    </div>

                                    <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
                                        {calendar.status === 'updated'
                                            ? 'Updated'
                                            : 'Published'}
                                    </span>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="rounded-lg bg-gray-50 p-4">
                                        <p className="text-sm text-gray-500">
                                            Semester Start
                                        </p>
                                        <p className="mt-1 font-semibold">
                                            {formatDate(calendar.start_date)}
                                        </p>
                                    </div>

                                    <div className="rounded-lg bg-gray-50 p-4">
                                        <p className="text-sm text-gray-500">
                                            Semester End
                                        </p>
                                        <p className="mt-1 font-semibold">
                                            {formatDate(calendar.end_date)}
                                        </p>
                                    </div>
                                </div>

                                <div className="grid gap-5 md:grid-cols-3">
                                    <div>
                                        <h4 className="mb-2 font-semibold">
                                            Class Dates
                                        </h4>
                                        {showList(calendar.class_dates)}
                                    </div>

                                    <div>
                                        <h4 className="mb-2 font-semibold">
                                            Holidays
                                        </h4>
                                        {showList(calendar.holidays)}
                                    </div>

                                    <div>
                                        <h4 className="mb-2 font-semibold">
                                            Breaks
                                        </h4>
                                        {showList(calendar.breaks)}
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </section>

                <section className="space-y-4">
                    <div>
                        <h2 className="text-xl font-semibold">
                            Academic Deadlines & Exam Schedules
                        </h2>
                        <p className="mt-1 text-sm text-gray-600">
                            View registration, advising, payment deadlines
                            and examination dates.
                        </p>
                    </div>

                    <form
                        onSubmit={applyFilters}
                        className="grid gap-4 rounded-xl border p-4 md:grid-cols-4"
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
                                <option value="deadline">
                                    Academic Deadlines
                                </option>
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

                    {events.length === 0 ? (
                        <div className="rounded-xl border p-8 text-center">
                            <p className="font-medium">
                                No academic information available
                            </p>
                            <p className="mt-1 text-sm text-gray-500">
                                No published events match your selected filters.
                            </p>
                        </div>
                    ) : (
                        <div className="grid gap-4 md:grid-cols-2">
                            {events.map((event) => (
                                <div
                                    key={event.id}
                                    className="rounded-xl border p-5 shadow-sm"
                                >
                                    <div className="mb-3 flex flex-wrap items-center gap-2">
                                        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-800">
                                            {event.event_type === 'exam'
                                                ? `${event.exam_type ?? 'Exam'} Exam`
                                                : 'Academic Deadline'}
                                        </span>

                                        {event.status === 'updated' && (
                                            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">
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
                                            <p className="pt-2 text-gray-600">
                                                {event.description}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </AppLayout>
    );
}
