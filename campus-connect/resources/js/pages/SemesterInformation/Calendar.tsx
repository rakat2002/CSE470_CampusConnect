
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { useState } from 'react';
import {
    BellRing,
    BookOpen,
    Building2,
    CalendarCheck,
    CalendarDays,
    CalendarRange,
    Clock,
    Coffee,
    GraduationCap,
    MapPin,
    PartyPopper,
    RotateCcw,
    Filter,
    ClipboardList,
    BookMarked,
    Info,
} from 'lucide-react';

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
            <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/70 p-4 text-sm text-gray-500">
                No information available.
            </div>
        );
    }

    return (
        <ul className="space-y-2">
            {items.map((item, index) => (
                <li
                    key={index}
                    className="flex items-start gap-2 rounded-lg bg-gray-50 px-3 py-2.5 text-sm text-gray-700"
                >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                    <span>
                        {typeof item === 'string'
                            ? item
                            : JSON.stringify(item)}
                    </span>
                </li>
            ))}
        </ul>
    );
}

function SectionHeading({
    icon: Icon,
    title,
    description,
}: {
    icon: React.ElementType;
    title: string;
    description: string;
}) {
    return (
        <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Icon className="h-5 w-5" />
            </div>
            <div>
                <h2 className="text-lg font-bold tracking-tight text-gray-900 sm:text-xl">
                    {title}
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-gray-500">
                    {description}
                </p>
            </div>
        </div>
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

            <div className="mx-auto max-w-7xl space-y-8 p-4 sm:p-6 lg:p-8">

                {/* HERO SECTION */}
                <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600 px-6 py-8 text-white shadow-lg sm:px-9 sm:py-10">
                    <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
                    <div className="pointer-events-none absolute -bottom-24 right-1/3 h-56 w-56 rounded-full bg-violet-300/20 blur-3xl" />

                    <div className="relative z-10 max-w-2xl">
                        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-indigo-50 backdrop-blur-sm">
                            <GraduationCap className="h-4 w-4" />
                            ACADEMIC INFORMATION CENTER
                        </div>

                        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-4xl">
                            Semester & Academic Calendar
                        </h1>

                        <p className="mt-3 max-w-xl text-sm leading-6 text-indigo-100 sm:text-base">
                            Stay informed about official semester dates,
                            academic deadlines, holidays and examination
                            schedules — all in one place.
                        </p>

                        <div className="mt-6 flex flex-wrap gap-2">
                            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-2 text-xs font-medium text-white backdrop-blur-sm">
                                <CalendarDays className="h-4 w-4" />
                                Semester Information
                            </span>
                            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-2 text-xs font-medium text-white backdrop-blur-sm">
                                <ClipboardList className="h-4 w-4" />
                                Academic Deadlines
                            </span>
                            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-2 text-xs font-medium text-white backdrop-blur-sm">
                                <BookOpen className="h-4 w-4" />
                                Exam Schedules
                            </span>
                        </div>
                    </div>

                    <CalendarRange className="pointer-events-none absolute bottom-5 right-7 hidden h-36 w-36 text-white/10 sm:block lg:h-44 lg:w-44" />
                </section>

                {/* ACADEMIC NOTIFICATIONS */}
                {notifications.length > 0 && (
                    <section className="overflow-hidden rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 shadow-sm">
                        <div className="flex items-center gap-3 border-b border-blue-100 px-5 py-4">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                                <BellRing className="h-5 w-5" />
                            </div>
                            <div>
                                <h2 className="font-bold text-gray-900">
                                    Academic Notifications
                                </h2>
                                <p className="text-xs text-gray-600">
                                    Important academic updates and date changes
                                </p>
                            </div>
                            <span className="ml-auto rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-700">
                                {notifications.length} Updates
                            </span>
                        </div>

                        <div className="divide-y divide-blue-100 px-5">
                            {notifications.map((notification) => (
                                <div
                                    key={notification.id}
                                    className="flex gap-3 py-4"
                                >
                                    <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-blue-600 shadow-sm">
                                        <Info className="h-4 w-4" />
                                    </div>

                                    <div className="min-w-0">
                                        <p className="font-semibold text-gray-900">
                                            {notification.data.title}
                                        </p>

                                        <p className="mt-1 text-sm leading-relaxed text-gray-600">
                                            {notification.data.message}
                                        </p>

                                        <p className="mt-2 text-xs font-medium text-blue-700">
                                            New date:{' '}
                                            {formatDate(
                                                notification.data.start_date ||
                                                    notification.data.event_date ||
                                                    '',
                                            )}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* OFFICIAL SEMESTER INFORMATION */}
                <section className="space-y-5">
                    <SectionHeading
                        icon={CalendarDays}
                        title="Official Semester Information"
                        description="Explore published semester calendars, class dates, holidays and academic breaks."
                    />

                    {calendars.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
                            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500">
                                <CalendarRange className="h-7 w-7" />
                            </div>
                            <h3 className="mt-4 font-semibold text-gray-900">
                                No semester calendars available
                            </h3>
                            <p className="mt-1 text-sm text-gray-500">
                                No published semester calendars are currently
                                available.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-5">
                            {calendars.map((calendar) => (
                                <div
                                    key={calendar.id}
                                    className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition duration-200 hover:shadow-md"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 bg-gradient-to-r from-indigo-50/80 to-violet-50/60 px-5 py-5 sm:px-6">
                                        <div className="flex items-start gap-3">
                                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm">
                                                <BookMarked className="h-5 w-5" />
                                            </div>

                                            <div>
                                                <h3 className="text-lg font-bold text-gray-900">
                                                    {calendar.title}
                                                </h3>

                                                <p className="mt-1 text-sm font-medium text-indigo-700">
                                                    {calendar.academic_session} ·{' '}
                                                    {calendar.semester}
                                                </p>

                                                <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
                                                    <Building2 className="h-3.5 w-3.5" />
                                                    {calendar.department ||
                                                        'All Departments'}
                                                </p>
                                            </div>
                                        </div>

                                        <span
                                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
                                                calendar.status === 'updated'
                                                    ? 'bg-amber-100 text-amber-800'
                                                    : 'bg-emerald-100 text-emerald-800'
                                            }`}
                                        >
                                            <span className="h-1.5 w-1.5 rounded-full bg-current" />
                                            {calendar.status === 'updated'
                                                ? 'Updated'
                                                : 'Published'}
                                        </span>
                                    </div>

                                    <div className="space-y-6 p-5 sm:p-6">
                                        {/* SEMESTER DATES */}
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <div className="flex items-center gap-4 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
                                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm">
                                                    <CalendarCheck className="h-5 w-5" />
                                                </div>
                                                <div>
                                                    <p className="text-xs font-medium text-gray-500">
                                                        Semester Start
                                                    </p>
                                                    <p className="mt-1 font-bold text-gray-900">
                                                        {formatDate(
                                                            calendar.start_date,
                                                        )}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-4 rounded-xl border border-violet-100 bg-violet-50/60 p-4">
                                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-violet-600 shadow-sm">
                                                    <CalendarDays className="h-5 w-5" />
                                                </div>
                                                <div>
                                                    <p className="text-xs font-medium text-gray-500">
                                                        Semester End
                                                    </p>
                                                    <p className="mt-1 font-bold text-gray-900">
                                                        {formatDate(
                                                            calendar.end_date,
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* CLASS DATES, HOLIDAYS, BREAKS */}
                                        <div className="grid gap-5 border-t border-gray-100 pt-5 md:grid-cols-3">
                                            <div className="space-y-3">
                                                <div className="flex items-center gap-2">
                                                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                                                        <BookOpen className="h-4 w-4" />
                                                    </div>
                                                    <h4 className="font-bold text-gray-900">
                                                        Class Dates
                                                    </h4>
                                                </div>
                                                {showList(calendar.class_dates)}
                                            </div>

                                            <div className="space-y-3">
                                                <div className="flex items-center gap-2">
                                                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                                                        <PartyPopper className="h-4 w-4" />
                                                    </div>
                                                    <h4 className="font-bold text-gray-900">
                                                        Holidays
                                                    </h4>
                                                </div>
                                                {showList(calendar.holidays)}
                                            </div>

                                            <div className="space-y-3">
                                                <div className="flex items-center gap-2">
                                                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                                                        <Coffee className="h-4 w-4" />
                                                    </div>
                                                    <h4 className="font-bold text-gray-900">
                                                        Breaks
                                                    </h4>
                                                </div>
                                                {showList(calendar.breaks)}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* ACADEMIC DEADLINES AND EXAMS */}
                <section className="space-y-5">
                    <SectionHeading
                        icon={ClipboardList}
                        title="Academic Deadlines & Exam Schedules"
                        description="Keep track of registration, advising, payment deadlines and examination dates."
                    />

                    {/* FILTER PANEL */}
                    <form
                        onSubmit={applyFilters}
                        className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
                    >
                        <div className="mb-5 flex items-center gap-2">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                                <Filter className="h-4 w-4" />
                            </div>
                            <div>
                                <h3 className="font-bold text-gray-900">
                                    Filter Academic Events
                                </h3>
                                <p className="text-xs text-gray-500">
                                    Narrow down events using the options below.
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-gray-700">
                                    Event Type
                                </label>
                                <select
                                    value={eventType}
                                    onChange={(e) =>
                                        setEventType(e.target.value)
                                    }
                                    className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 text-sm text-gray-800 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                                >
                                    <option value="">All Events</option>
                                    <option value="deadline">
                                        Academic Deadlines
                                    </option>
                                    <option value="exam">Exam Schedules</option>
                                </select>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-gray-700">
                                    Academic Session
                                </label>
                                <input
                                    value={session}
                                    onChange={(e) =>
                                        setSession(e.target.value)
                                    }
                                    placeholder="e.g. 2026-2027"
                                    className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-gray-700">
                                    Semester
                                </label>
                                <input
                                    value={semester}
                                    onChange={(e) =>
                                        setSemester(e.target.value)
                                    }
                                    placeholder="e.g. Spring 2027"
                                    className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                                />
                            </div>

                            <div className="flex items-end gap-2">
                                <button
                                    type="submit"
                                    className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                                >
                                    <Filter className="h-4 w-4" />
                                    Filter
                                </button>

                                <button
                                    type="button"
                                    onClick={clearFilters}
                                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 hover:text-gray-900"
                                >
                                    <RotateCcw className="h-4 w-4" />
                                    Clear
                                </button>
                            </div>
                        </div>
                    </form>

                    {/* EVENT CARDS */}
                    {events.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
                            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500">
                                <CalendarDays className="h-7 w-7" />
                            </div>
                            <h3 className="mt-4 font-semibold text-gray-900">
                                No academic information available
                            </h3>
                            <p className="mx-auto mt-1 max-w-md text-sm text-gray-500">
                                No published events match your selected
                                filters. Try changing your filter options.
                            </p>
                        </div>
                    ) : (
                        <div className="grid gap-5 md:grid-cols-2">
                            {events.map((event) => (
                                <div
                                    key={event.id}
                                    className="group flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md"
                                >
                                    <div className="flex items-center justify-between gap-2 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white px-5 py-4">
                                        <span
                                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
                                                event.event_type === 'exam'
                                                    ? 'bg-violet-100 text-violet-800'
                                                    : 'bg-blue-100 text-blue-800'
                                            }`}
                                        >
                                            {event.event_type === 'exam' ? (
                                                <BookOpen className="h-3.5 w-3.5" />
                                            ) : (
                                                <ClipboardList className="h-3.5 w-3.5" />
                                            )}
                                            {event.event_type === 'exam'
                                                ? `${event.exam_type ?? 'Exam'} Exam`
                                                : 'Academic Deadline'}
                                        </span>

                                        {event.status === 'updated' && (
                                            <span className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-800">
                                                Updated
                                            </span>
                                        )}
                                    </div>

                                    <div className="flex flex-1 flex-col p-5">
                                        <h3 className="text-lg font-bold leading-snug text-gray-900 transition group-hover:text-indigo-700">
                                            {event.title}
                                        </h3>

                                        <div className="mt-4 space-y-3">
                                            <div className="flex items-start gap-3">
                                                <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                                                <div>
                                                    <p className="text-xs font-medium text-gray-500">
                                                        Event Date
                                                    </p>
                                                    <p className="text-sm font-semibold text-gray-800">
                                                        {formatDate(
                                                            event.event_date,
                                                        )}
                                                        {event.end_date &&
                                                            ` - ${formatDate(event.end_date)}`}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-start gap-3">
                                                <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                                                <div>
                                                    <p className="text-xs font-medium text-gray-500">
                                                        Academic Session
                                                    </p>
                                                    <p className="text-sm font-semibold text-gray-800">
                                                        {event.academic_session}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-start gap-3">
                                                <BookMarked className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                                                <div>
                                                    <p className="text-xs font-medium text-gray-500">
                                                        Semester
                                                    </p>
                                                    <p className="text-sm font-semibold text-gray-800">
                                                        {event.semester}
                                                    </p>
                                                </div>
                                            </div>

                                            {event.department && (
                                                <div className="flex items-start gap-3">
                                                    <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                                                    <div>
                                                        <p className="text-xs font-medium text-gray-500">
                                                            Department
                                                        </p>
                                                        <p className="text-sm font-semibold text-gray-800">
                                                            {event.department}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}

                                            {(event.start_time ||
                                                event.end_time) && (
                                                <div className="flex items-start gap-3">
                                                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                                                    <div>
                                                        <p className="text-xs font-medium text-gray-500">
                                                            Schedule
                                                        </p>
                                                        <p className="text-sm font-semibold text-gray-800">
                                                            {event.start_time ||
                                                                'Not specified'}
                                                            {event.end_time &&
                                                                ` - ${event.end_time}`}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}

                                            {event.venue && (
                                                <div className="flex items-start gap-3">
                                                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                                                    <div>
                                                        <p className="text-xs font-medium text-gray-500">
                                                            Venue
                                                        </p>
                                                        <p className="text-sm font-semibold text-gray-800">
                                                            {event.venue}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {event.description && (
                                            <div className="mt-5 rounded-xl bg-gray-50 p-4">
                                                <p className="mb-1 text-xs font-bold uppercase tracking-wide text-gray-500">
                                                    Description
                                                </p>
                                                <p className="text-sm leading-relaxed text-gray-600">
                                                    {event.description}
                                                </p>
                                            </div>
                                        )}
                                    </div>

                                    <div className="border-t border-gray-100 bg-gray-50/70 px-5 py-3">
                                        <p className="text-xs font-medium text-gray-500">
                                            Official Academic Information
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* FOOTER NOTE */}
                <div className="flex items-start gap-3 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
                    <Info className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
                    <p className="text-sm leading-relaxed text-indigo-900">
                        Please refer to the published academic calendar and
                        official event information for the latest semester
                        dates, deadlines and examination schedules.
                    </p>
                </div>
            </div>
        </AppLayout>
    );
}
