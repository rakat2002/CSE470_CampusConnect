

import { Head, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';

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

type Props = {
    calendars: CalendarItem[];
    filters: {
        academic_session?: string;
        semester?: string;
    };
};

export default function Calendar({ calendars, filters }: Props) {
    const sessions = Array.from(
        new Set(calendars.map((calendar) => calendar.academic_session))
    );

    const semesters = Array.from(
        new Set(calendars.map((calendar) => calendar.semester))
    );

    const formatDate = (date: string) => {
        if (!date) return 'Not specified';

        // Handles both YYYY-MM-DD and ISO date formats.
        const datePart = date.substring(0, 10);
        const parts = datePart.split('-');

        if (parts.length !== 3) return 'Not specified';

        const year = Number(parts[0]);
        const month = Number(parts[1]);
        const day = Number(parts[2]);

        const parsedDate = new Date(year, month - 1, day);

        if (
            Number.isNaN(parsedDate.getTime()) ||
            parsedDate.getFullYear() !== year ||
            parsedDate.getMonth() !== month - 1 ||
            parsedDate.getDate() !== day
        ) {
            return 'Not specified';
        }

        return parsedDate.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
    };

    const showList = (items: unknown[] | null) => {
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
    };

    const applyFilter = (field: string, value: string) => {
        const params = {
            academic_session:
                field === 'academic_session'
                    ? value
                    : filters.academic_session || '',
            semester:
                field === 'semester'
                    ? value
                    : filters.semester || '',
        };

        router.get('/semester-calendar', params, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    return (
        <AppLayout>
            <Head title="Semester Information" />

            <div className="mx-auto max-w-6xl space-y-6 p-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">
                        Semester Information
                    </h1>
                    <p className="mt-2 text-sm text-gray-600">
                        View official semester calendars, academic dates,
                        holidays and breaks.
                    </p>
                </div>

                <div className="grid gap-4 rounded-xl border bg-white p-5 shadow-sm sm:grid-cols-2">
                    <div>
                        <label className="mb-2 block text-sm font-medium">
                            Academic Session
                        </label>

                        <select
                            value={filters.academic_session || ''}
                            onChange={(e) =>
                                applyFilter('academic_session', e.target.value)
                            }
                            className="w-full rounded-lg border px-3 py-2"
                        >
                            <option value="">All Sessions</option>
                            {sessions.map((session) => (
                                <option key={session} value={session}>
                                    {session}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium">
                            Semester
                        </label>

                        <select
                            value={filters.semester || ''}
                            onChange={(e) =>
                                applyFilter('semester', e.target.value)
                            }
                            className="w-full rounded-lg border px-3 py-2"
                        >
                            <option value="">All Semesters</option>
                            {semesters.map((semester) => (
                                <option key={semester} value={semester}>
                                    {semester}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {calendars.length === 0 ? (
                    <div className="rounded-xl border bg-white p-8 text-center">
                        <h2 className="font-semibold text-gray-800">
                            No semester information available
                        </h2>
                        <p className="mt-2 text-sm text-gray-500">
                            Published semester calendars will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-5">
                        {calendars.map((calendar) => (
                            <div
                                key={calendar.id}
                                className="space-y-5 rounded-xl border bg-white p-6 shadow-sm"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <h2 className="text-xl font-semibold text-gray-900">
                                            {calendar.title}
                                        </h2>
                                        <p className="mt-1 text-sm text-gray-600">
                                            {calendar.academic_session} ·{' '}
                                            {calendar.semester}
                                        </p>
                                        <p className="text-sm text-gray-600">
                                            Department:{' '}
                                            {calendar.department || 'All Departments'}
                                        </p>
                                    </div>

                                    <span
                                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                                            calendar.status === 'updated'
                                                ? 'bg-blue-100 text-blue-700'
                                                : 'bg-green-100 text-green-700'
                                        }`}
                                    >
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
                                        <h3 className="mb-2 font-semibold">
                                            Class Dates
                                        </h3>
                                        {showList(calendar.class_dates)}
                                    </div>

                                    <div>
                                        <h3 className="mb-2 font-semibold">
                                            Holidays
                                        </h3>
                                        {showList(calendar.holidays)}
                                    </div>

                                    <div>
                                        <h3 className="mb-2 font-semibold">
                                            Breaks
                                        </h3>
                                        {showList(calendar.breaks)}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
