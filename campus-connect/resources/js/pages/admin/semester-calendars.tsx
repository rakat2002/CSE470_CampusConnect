


import { Head, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';

type CalendarItem = {
    id: number;
    title: string;
    department: string | null;
    academic_session: string;
    semester: string;
    start_date: string;
    end_date: string;
    class_dates: string[] | null;
    holidays: string[] | null;
    breaks: string[] | null;
    status: 'draft' | 'published' | 'updated';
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
    reminder_days: number;
    status: 'draft' | 'published' | 'updated';
};

type Props = {
    calendars: CalendarItem[];
    events: AcademicEvent[];
};

function formatDate(date: string) {
    if (!date) return 'Not specified';

    const [year, month, day] = date.substring(0, 10).split('-');

    return new Date(
        Number(year),
        Number(month) - 1,
        Number(day),
    ).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
}

export default function SemesterCalendars({
    calendars,
    events,
}: Props) {
    const [editingCalendarId, setEditingCalendarId] = useState<number | null>(null);
    const [editingEventId, setEditingEventId] = useState<number | null>(null);

    const calendarForm = useForm({
        title: '',
        department: '',
        academic_session: '',
        semester: '',
        start_date: '',
        end_date: '',
        class_dates: '',
        holidays: '',
        breaks: '',
    });

    const eventForm = useForm({
        title: '',
        event_type: 'deadline',
        exam_type: '',
        department: '',
        academic_session: '',
        semester: '',
        description: '',
        event_date: '',
        end_date: '',
        start_time: '',
        end_time: '',
        venue: '',
        reminder_days: 1,
    });

    // Semester Calendar functions

    const resetCalendarForm = () => {
        calendarForm.reset();
        calendarForm.clearErrors();
        setEditingCalendarId(null);
    };

    const editCalendar = (calendar: CalendarItem) => {
        setEditingCalendarId(calendar.id);

        calendarForm.setData({
            title: calendar.title,
            department: calendar.department || '',
            academic_session: calendar.academic_session,
            semester: calendar.semester,
            start_date: calendar.start_date.substring(0, 10),
            end_date: calendar.end_date.substring(0, 10),
            class_dates: (calendar.class_dates || []).join('\n'),
            holidays: (calendar.holidays || []).join('\n'),
            breaks: (calendar.breaks || []).join('\n'),
        });

        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const submitCalendar = (e: React.FormEvent) => {
        e.preventDefault();

        if (editingCalendarId !== null) {
            calendarForm.put(
                `/admin/semester-calendars/${editingCalendarId}`,
                { onSuccess: resetCalendarForm },
            );
        } else {
            calendarForm.post(
                '/admin/semester-calendars',
                { onSuccess: resetCalendarForm },
            );
        }
    };

    const publishCalendar = (id: number) => {
        if (confirm('Are you sure you want to publish this calendar?')) {
            router.patch(`/admin/semester-calendars/${id}/publish`);
        }
    };

    // Academic Event functions

    const resetEventForm = () => {
        eventForm.reset();
        eventForm.clearErrors();
        setEditingEventId(null);
    };

    const editEvent = (event: AcademicEvent) => {
        setEditingEventId(event.id);

        eventForm.setData({
            title: event.title,
            event_type: event.event_type,
            exam_type: event.exam_type || '',
            department: event.department || '',
            academic_session: event.academic_session,
            semester: event.semester,
            description: event.description || '',
            event_date: event.event_date.substring(0, 10),
            end_date: event.end_date
                ? event.end_date.substring(0, 10)
                : '',
            start_time: event.start_time || '',
            end_time: event.end_time || '',
            venue: event.venue || '',
            reminder_days: event.reminder_days ?? 1,
        });

        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const submitEvent = (e: React.FormEvent) => {
        e.preventDefault();

        if (editingEventId !== null) {
            eventForm.put(
                `/admin/academic-events/${editingEventId}`,
                { onSuccess: resetEventForm },
            );
        } else {
            eventForm.post(
                '/admin/academic-events',
                { onSuccess: resetEventForm },
            );
        }
    };

    const publishEvent = (id: number) => {
        if (confirm('Are you sure you want to publish this academic event?')) {
            router.patch(`/admin/academic-events/${id}/publish`);
        }
    };

    return (
        <AppLayout>
            <Head title="Semester & Academic Calendar Management" />

            <div className="mx-auto max-w-6xl space-y-10 p-6">
                <div>
                    <h1 className="text-2xl font-bold">
                        Semester & Academic Calendar Management
                    </h1>
                    <p className="mt-2 text-sm text-gray-600">
                        Manage official semester calendars, academic deadlines
                        and examination schedules.
                    </p>
                </div>

                {/* Semester Calendar Form */}

                <section className="space-y-5">
                    <div>
                        <h2 className="text-xl font-semibold">
                            Semester Information Management
                        </h2>
                        <p className="mt-1 text-sm text-gray-600">
                            Create, edit and publish semester calendars.
                        </p>
                    </div>

                    <form
                        onSubmit={submitCalendar}
                        className="space-y-4 rounded-xl border bg-white p-6 shadow-sm"
                    >
                        <h3 className="text-lg font-semibold">
                            {editingCalendarId !== null
                                ? 'Edit Semester Calendar'
                                : 'Create Semester Calendar'}
                        </h3>

                        <div>
                            <label className="mb-1 block text-sm font-medium">
                                Calendar Title *
                            </label>
                            <input
                                className="w-full rounded-lg border p-2"
                                value={calendarForm.data.title}
                                onChange={(e) =>
                                    calendarForm.setData('title', e.target.value)
                                }
                                required
                            />
                            {calendarForm.errors.title && (
                                <p className="text-sm text-red-600">
                                    {calendarForm.errors.title}
                                </p>
                            )}
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    Department
                                </label>
                                <input
                                    className="w-full rounded-lg border p-2"
                                    value={calendarForm.data.department}
                                    onChange={(e) =>
                                        calendarForm.setData(
                                            'department',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="CSE (blank for all departments)"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    Academic Session *
                                </label>
                                <input
                                    className="w-full rounded-lg border p-2"
                                    value={calendarForm.data.academic_session}
                                    onChange={(e) =>
                                        calendarForm.setData(
                                            'academic_session',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    Semester *
                                </label>
                                <input
                                    className="w-full rounded-lg border p-2"
                                    value={calendarForm.data.semester}
                                    onChange={(e) =>
                                        calendarForm.setData(
                                            'semester',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    Start Date *
                                </label>
                                <input
                                    type="date"
                                    className="w-full rounded-lg border p-2"
                                    value={calendarForm.data.start_date}
                                    onChange={(e) =>
                                        calendarForm.setData(
                                            'start_date',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    End Date *
                                </label>
                                <input
                                    type="date"
                                    className="w-full rounded-lg border p-2"
                                    value={calendarForm.data.end_date}
                                    onChange={(e) =>
                                        calendarForm.setData(
                                            'end_date',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">
                                Class Dates
                            </label>
                            <textarea
                                className="w-full rounded-lg border p-2"
                                rows={3}
                                value={calendarForm.data.class_dates}
                                onChange={(e) =>
                                    calendarForm.setData(
                                        'class_dates',
                                        e.target.value,
                                    )
                                }
                                placeholder="One item per line"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">
                                Holidays
                            </label>
                            <textarea
                                className="w-full rounded-lg border p-2"
                                rows={3}
                                value={calendarForm.data.holidays}
                                onChange={(e) =>
                                    calendarForm.setData(
                                        'holidays',
                                        e.target.value,
                                    )
                                }
                                placeholder="One holiday per line"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">
                                Breaks
                            </label>
                            <textarea
                                className="w-full rounded-lg border p-2"
                                rows={3}
                                value={calendarForm.data.breaks}
                                onChange={(e) =>
                                    calendarForm.setData(
                                        'breaks',
                                        e.target.value,
                                    )
                                }
                                placeholder="One break per line"
                            />
                        </div>

                        <div className="flex flex-wrap gap-3">
                            <button
                                type="submit"
                                disabled={calendarForm.processing}
                                className="rounded-lg bg-blue-600 px-5 py-2 text-white disabled:opacity-50"
                            >
                                {calendarForm.processing
                                    ? 'Saving...'
                                    : editingCalendarId !== null
                                      ? 'Update Calendar'
                                      : 'Save as Draft'}
                            </button>

                            {editingCalendarId !== null && (
                                <button
                                    type="button"
                                    onClick={resetCalendarForm}
                                    className="rounded-lg border px-5 py-2"
                                >
                                    Cancel Edit
                                </button>
                            )}
                        </div>
                    </form>

                    <div className="space-y-4">
                        <h3 className="text-lg font-semibold">
                            Existing Semester Calendars
                        </h3>

                        {calendars.length === 0 ? (
                            <div className="rounded-xl border p-6 text-center text-gray-500">
                                No calendars created yet.
                            </div>
                        ) : (
                            calendars.map((calendar) => (
                                <div
                                    key={calendar.id}
                                    className="space-y-3 rounded-xl border bg-white p-5 shadow-sm"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div>
                                            <h4 className="font-semibold">
                                                {calendar.title}
                                            </h4>
                                            <p className="text-sm text-gray-600">
                                                {calendar.academic_session} · {calendar.semester}
                                            </p>
                                            <p className="text-sm text-gray-600">
                                                Department:{' '}
                                                {calendar.department || 'All Departments'}
                                            </p>
                                            <p className="text-sm text-gray-600">
                                                {formatDate(calendar.start_date)} to{' '}
                                                {formatDate(calendar.end_date)}
                                            </p>
                                        </div>

                                        <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold capitalize">
                                            {calendar.status}
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            onClick={() => editCalendar(calendar)}
                                            className="rounded-lg border px-4 py-2 text-sm"
                                        >
                                            Edit
                                        </button>

                                        {calendar.status === 'draft' && (
                                            <button
                                                type="button"
                                                onClick={() => publishCalendar(calendar.id)}
                                                className="rounded-lg bg-green-600 px-4 py-2 text-sm text-white"
                                            >
                                                Publish
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </section>

                {/* Academic Deadlines and Exam Schedule Form */}

                <section className="space-y-5">
                    <div>
                        <h2 className="text-xl font-semibold">
                            Academic Deadlines & Exam Schedule Management
                        </h2>
                        <p className="mt-1 text-sm text-gray-600">
                            Create, edit and publish academic deadlines and exam schedules.
                        </p>
                    </div>

                    <form
                        onSubmit={submitEvent}
                        className="space-y-4 rounded-xl border bg-white p-6 shadow-sm"
                    >
                        <h3 className="text-lg font-semibold">
                            {editingEventId !== null
                                ? 'Edit Academic Event'
                                : 'Create Academic Event'}
                        </h3>

                        <div>
                            <label className="mb-1 block text-sm font-medium">
                                Title *
                            </label>
                            <input
                                className="w-full rounded-lg border p-2"
                                value={eventForm.data.title}
                                onChange={(e) =>
                                    eventForm.setData('title', e.target.value)
                                }
                                required
                            />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    Event Type *
                                </label>
                                <select
                                    className="w-full rounded-lg border p-2"
                                    value={eventForm.data.event_type}
                                    onChange={(e) =>
                                        eventForm.setData('event_type', e.target.value)
                                    }
                                >
                                    <option value="deadline">Academic Deadline</option>
                                    <option value="exam">Exam Schedule</option>
                                </select>
                            </div>

                            {eventForm.data.event_type === 'exam' && (
                                <div>
                                    <label className="mb-1 block text-sm font-medium">
                                        Exam Type *
                                    </label>
                                    <select
                                        className="w-full rounded-lg border p-2"
                                        value={eventForm.data.exam_type}
                                        onChange={(e) =>
                                            eventForm.setData('exam_type', e.target.value)
                                        }
                                        required
                                    >
                                        <option value="">Select Exam Type</option>
                                        <option value="midterm">Midterm</option>
                                        <option value="final">Final</option>
                                    </select>
                                </div>
                            )}

                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    Department
                                </label>
                                <input
                                    className="w-full rounded-lg border p-2"
                                    value={eventForm.data.department}
                                    onChange={(e) =>
                                        eventForm.setData('department', e.target.value)
                                    }
                                    placeholder="CSE (blank for all departments)"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    Academic Session *
                                </label>
                                <input
                                    className="w-full rounded-lg border p-2"
                                    value={eventForm.data.academic_session}
                                    onChange={(e) =>
                                        eventForm.setData(
                                            'academic_session',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    Semester *
                                </label>
                                <input
                                    className="w-full rounded-lg border p-2"
                                    value={eventForm.data.semester}
                                    onChange={(e) =>
                                        eventForm.setData('semester', e.target.value)
                                    }
                                    required
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    Event Date *
                                </label>
                                <input
                                    type="date"
                                    className="w-full rounded-lg border p-2"
                                    value={eventForm.data.event_date}
                                    onChange={(e) =>
                                        eventForm.setData('event_date', e.target.value)
                                    }
                                    required
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    End Date
                                </label>
                                <input
                                    type="date"
                                    className="w-full rounded-lg border p-2"
                                    value={eventForm.data.end_date}
                                    onChange={(e) =>
                                        eventForm.setData('end_date', e.target.value)
                                    }
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    Start Time
                                </label>
                                <input
                                    type="time"
                                    className="w-full rounded-lg border p-2"
                                    value={eventForm.data.start_time}
                                    onChange={(e) =>
                                        eventForm.setData('start_time', e.target.value)
                                    }
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    End Time
                                </label>
                                <input
                                    type="time"
                                    className="w-full rounded-lg border p-2"
                                    value={eventForm.data.end_time}
                                    onChange={(e) =>
                                        eventForm.setData('end_time', e.target.value)
                                    }
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    Venue
                                </label>
                                <input
                                    className="w-full rounded-lg border p-2"
                                    value={eventForm.data.venue}
                                    onChange={(e) =>
                                        eventForm.setData('venue', e.target.value)
                                    }
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    Reminder Days Before Deadline *
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    max="30"
                                    className="w-full rounded-lg border p-2"
                                    value={eventForm.data.reminder_days}
                                    onChange={(e) =>
                                        eventForm.setData(
                                            'reminder_days',
                                            Number(e.target.value),
                                        )
                                    }
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">
                                Description
                            </label>
                            <textarea
                                rows={3}
                                className="w-full rounded-lg border p-2"
                                value={eventForm.data.description}
                                onChange={(e) =>
                                    eventForm.setData('description', e.target.value)
                                }
                            />
                        </div>

                        <div className="flex flex-wrap gap-3">
                            <button
                                type="submit"
                                disabled={eventForm.processing}
                                className="rounded-lg bg-blue-600 px-5 py-2 text-white disabled:opacity-50"
                            >
                                {eventForm.processing
                                    ? 'Saving...'
                                    : editingEventId !== null
                                      ? 'Update Event'
                                      : 'Save as Draft'}
                            </button>

                            {editingEventId !== null && (
                                <button
                                    type="button"
                                    onClick={resetEventForm}
                                    className="rounded-lg border px-5 py-2"
                                >
                                    Cancel Edit
                                </button>
                            )}
                        </div>
                    </form>

                    <div className="space-y-4">
                        <h3 className="text-lg font-semibold">
                            Existing Academic Deadlines & Exam Schedules
                        </h3>

                        {events.length === 0 ? (
                            <div className="rounded-xl border p-6 text-center text-gray-500">
                                No academic events created yet.
                            </div>
                        ) : (
                            events.map((event) => (
                                <div
                                    key={event.id}
                                    className="space-y-3 rounded-xl border bg-white p-5 shadow-sm"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div>
                                            <h4 className="font-semibold">
                                                {event.title}
                                            </h4>
                                            <p className="text-sm text-gray-600">
                                                {event.event_type === 'exam'
                                                    ? `${event.exam_type || 'Exam'} Exam`
                                                    : 'Academic Deadline'}
                                            </p>
                                            <p className="text-sm text-gray-600">
                                                Date: {formatDate(event.event_date)}
                                                {event.end_date &&
                                                    ` to ${formatDate(event.end_date)}`}
                                            </p>
                                            <p className="text-sm text-gray-600">
                                                {event.academic_session} · {event.semester}
                                            </p>
                                            <p className="text-sm text-gray-600">
                                                Department: {event.department || 'All Departments'}
                                            </p>
                                            <p className="text-sm text-gray-600">
                                                Reminder: {event.reminder_days} day(s) before
                                            </p>
                                        </div>

                                        <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold capitalize">
                                            {event.status}
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            onClick={() => editEvent(event)}
                                            className="rounded-lg border px-4 py-2 text-sm"
                                        >
                                            Edit
                                        </button>

                                        {event.status === 'draft' && (
                                            <button
                                                type="button"
                                                onClick={() => publishEvent(event.id)}
                                                className="rounded-lg bg-green-600 px-4 py-2 text-sm text-white"
                                            >
                                                Publish
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </section>
            </div>
        </AppLayout>
    );
}
