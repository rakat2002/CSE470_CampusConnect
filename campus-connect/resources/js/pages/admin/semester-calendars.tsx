
import { Head, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import {
    CalendarDays,
    GraduationCap,
    BookOpen,
    ClipboardList,
    Clock,
    MapPin,
    Pencil,
    Plus,
    Send,
    CalendarCheck,
    FileText,
    Sparkles,
} from 'lucide-react';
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

const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100';

const labelClass = 'mb-2 block text-sm font-semibold text-slate-700';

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

function StatusBadge({ status }: { status: CalendarItem['status'] }) {
    const styles = {
        draft: 'bg-amber-50 text-amber-700 ring-amber-200',
        published: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
        updated: 'bg-blue-50 text-blue-700 ring-blue-200',
    };

    return (
        <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold capitalize ring-1 ${styles[status]}`}>
            {status}
        </span>
    );
}

function SectionTitle({
    icon: Icon,
    title,
    description,
}: {
    icon: typeof CalendarDays;
    title: string;
    description: string;
}) {
    return (
        <div className="flex items-start gap-3">
            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                <Icon size={22} />
            </div>
            <div>
                <h2 className="text-lg font-bold text-slate-800">{title}</h2>
                <p className="mt-1 text-sm text-slate-500">{description}</p>
            </div>
        </div>
    );
}

export default function SemesterCalendars({ calendars, events }: Props) {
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

            <div className="mx-auto max-w-7xl space-y-8 p-4 sm:p-6 lg:p-8">
                {/* Hero Banner */}
                <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600 p-7 text-white shadow-lg sm:p-10">
                    <div className="absolute -right-12 -top-16 h-64 w-64 rounded-full bg-white/10" />
                    <div className="absolute -bottom-24 right-40 h-64 w-64 rounded-full bg-violet-300/10" />

                    <div className="relative z-10 max-w-3xl">
                        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold tracking-wide text-indigo-50">
                            <GraduationCap size={15} />
                            ADMINISTRATION PORTAL
                        </div>

                        <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
                            Semester & Academic Calendar Management
                        </h1>

                        <p className="mt-3 max-w-2xl text-sm leading-7 text-indigo-100 sm:text-base">
                            Manage official semester information, academic deadlines
                            and examination schedules from one central workspace.
                        </p>

                        <div className="mt-6 flex flex-wrap gap-2">
                            <span className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium">
                                Semester Calendars
                            </span>
                            <span className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium">
                                Academic Deadlines
                            </span>
                            <span className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium">
                                Exam Schedules
                            </span>
                        </div>
                    </div>

                    <div className="absolute bottom-7 right-8 hidden rounded-3xl border border-white/15 bg-white/10 p-6 text-white/90 lg:block">
                        <CalendarDays size={76} strokeWidth={1.2} />
                    </div>
                </div>

                {/* Overview Cards */}
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="rounded-2xl bg-indigo-50 p-4 text-indigo-600">
                            <CalendarCheck size={25} />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-slate-500">Semester Calendars</p>
                            <p className="mt-1 text-2xl font-extrabold text-slate-800">{calendars.length}</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="rounded-2xl bg-violet-50 p-4 text-violet-600">
                            <ClipboardList size={25} />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-slate-500">Academic Events</p>
                            <p className="mt-1 text-2xl font-extrabold text-slate-800">{events.length}</p>
                        </div>
                    </div>
                </div>

                {/* Semester Calendar Section */}
                <section className="space-y-5">
                    <SectionTitle
                        icon={CalendarDays}
                        title="Semester Information Management"
                        description="Create, edit and publish official semester calendars."
                    />

                    <form
                        onSubmit={submitCalendar}
                        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
                            <div className="flex items-center gap-3">
                                <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
                                    {editingCalendarId !== null ? <Pencil size={20} /> : <Plus size={20} />}
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-800">
                                        {editingCalendarId !== null
                                            ? 'Edit Semester Calendar'
                                            : 'Create Semester Calendar'}
                                    </h3>
                                    <p className="text-xs text-slate-500">
                                        Enter the official semester information below.
                                    </p>
                                </div>
                            </div>
                            {editingCalendarId !== null && (
                                <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                                    Editing calendar
                                </span>
                            )}
                        </div>

                        <div className="space-y-5">
                            <div>
                                <label className={labelClass}>Calendar Title *</label>
                                <input
                                    className={inputClass}
                                    value={calendarForm.data.title}
                                    onChange={(e) => calendarForm.setData('title', e.target.value)}
                                    placeholder="Enter calendar title"
                                    required
                                />
                                {calendarForm.errors.title && (
                                    <p className="mt-1 text-sm text-red-600">{calendarForm.errors.title}</p>
                                )}
                            </div>

                            <div className="grid gap-5 sm:grid-cols-2">
                                <div>
                                    <label className={labelClass}>Department</label>
                                    <input
                                        className={inputClass}
                                        value={calendarForm.data.department}
                                        onChange={(e) => calendarForm.setData('department', e.target.value)}
                                        placeholder="CSE (blank for all departments)"
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>Academic Session *</label>
                                    <input
                                        className={inputClass}
                                        value={calendarForm.data.academic_session}
                                        onChange={(e) => calendarForm.setData('academic_session', e.target.value)}
                                        placeholder="e.g. 2026-2027"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>Semester *</label>
                                    <input
                                        className={inputClass}
                                        value={calendarForm.data.semester}
                                        onChange={(e) => calendarForm.setData('semester', e.target.value)}
                                        placeholder="e.g. Spring 2027"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>Start Date *</label>
                                    <input
                                        type="date"
                                        className={inputClass}
                                        value={calendarForm.data.start_date}
                                        onChange={(e) => calendarForm.setData('start_date', e.target.value)}
                                        required
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>End Date *</label>
                                    <input
                                        type="date"
                                        className={inputClass}
                                        value={calendarForm.data.end_date}
                                        onChange={(e) => calendarForm.setData('end_date', e.target.value)}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="grid gap-5 lg:grid-cols-3">
                                <div>
                                    <label className={labelClass}>Class Dates</label>
                                    <textarea
                                        className={inputClass}
                                        rows={4}
                                        value={calendarForm.data.class_dates}
                                        onChange={(e) => calendarForm.setData('class_dates', e.target.value)}
                                        placeholder="One item per line"
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>Holidays</label>
                                    <textarea
                                        className={inputClass}
                                        rows={4}
                                        value={calendarForm.data.holidays}
                                        onChange={(e) => calendarForm.setData('holidays', e.target.value)}
                                        placeholder="One holiday per line"
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>Breaks</label>
                                    <textarea
                                        className={inputClass}
                                        rows={4}
                                        value={calendarForm.data.breaks}
                                        onChange={(e) => calendarForm.setData('breaks', e.target.value)}
                                        placeholder="One break per line"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
                            <button
                                type="submit"
                                disabled={calendarForm.processing}
                                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
                            >
                                <Send size={16} />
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
                                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                                >
                                    Cancel Edit
                                </button>
                            )}
                        </div>
                    </form>

                    {/* Existing Calendars */}
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-base font-bold text-slate-800">Existing Semester Calendars</h3>
                            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                                {calendars.length} calendar(s)
                            </span>
                        </div>

                        {calendars.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
                                <CalendarDays className="mx-auto text-slate-300" size={42} />
                                <h4 className="mt-3 font-semibold text-slate-700">No calendars created yet</h4>
                                <p className="mt-1 text-sm text-slate-500">Created semester calendars will appear here.</p>
                            </div>
                        ) : (
                            <div className="grid gap-4 lg:grid-cols-2">
                                {calendars.map((calendar) => (
                                    <div
                                        key={calendar.id}
                                        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                                    >
                                        <div className="h-1.5 bg-gradient-to-r from-indigo-500 to-violet-500" />
                                        <div className="space-y-4 p-5">
                                            <div className="flex flex-wrap items-start justify-between gap-3">
                                                <div className="flex items-start gap-3">
                                                    <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                                                        <BookOpen size={21} />
                                                    </div>
                                                    <div>
                                                        <h4 className="font-bold text-slate-800">{calendar.title}</h4>
                                                        <p className="mt-1 text-sm text-slate-500">
                                                            {calendar.academic_session} · {calendar.semester}
                                                        </p>
                                                    </div>
                                                </div>
                                                <StatusBadge status={calendar.status} />
                                            </div>

                                            <div className="grid grid-cols-2 gap-3">
                                                <div className="rounded-xl bg-slate-50 p-3">
                                                    <p className="text-xs font-medium text-slate-500">Start Date</p>
                                                    <p className="mt-1 text-sm font-semibold text-slate-700">{formatDate(calendar.start_date)}</p>
                                                </div>
                                                <div className="rounded-xl bg-slate-50 p-3">
                                                    <p className="text-xs font-medium text-slate-500">End Date</p>
                                                    <p className="mt-1 text-sm font-semibold text-slate-700">{formatDate(calendar.end_date)}</p>
                                                </div>
                                            </div>

                                            <p className="text-sm text-slate-600">
                                                <span className="font-semibold text-slate-700">Department:</span>{' '}
                                                {calendar.department || 'All Departments'}
                                            </p>

                                            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                                                <button
                                                    type="button"
                                                    onClick={() => editCalendar(calendar)}
                                                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                                                >
                                                    <Pencil size={15} />
                                                    Edit
                                                </button>

                                                {calendar.status === 'draft' && (
                                                    <button
                                                        type="button"
                                                        onClick={() => publishCalendar(calendar.id)}
                                                        className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
                                                    >
                                                        <Send size={15} />
                                                        Publish
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </section>

                {/* Academic Events Section */}
                <section className="space-y-5">
                    <SectionTitle
                        icon={ClipboardList}
                        title="Academic Deadlines & Exam Schedule Management"
                        description="Create, edit and publish official academic deadlines and examination schedules."
                    />

                    <form
                        onSubmit={submitEvent}
                        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
                            <div className="flex items-center gap-3">
                                <div className="rounded-xl bg-violet-50 p-2.5 text-violet-600">
                                    {editingEventId !== null ? <Pencil size={20} /> : <Plus size={20} />}
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-800">
                                        {editingEventId !== null ? 'Edit Academic Event' : 'Create Academic Event'}
                                    </h3>
                                    <p className="text-xs text-slate-500">
                                        Add an academic deadline or examination schedule.
                                    </p>
                                </div>
                            </div>
                            {editingEventId !== null && (
                                <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                                    Editing event
                                </span>
                            )}
                        </div>

                        <div className="space-y-5">
                            <div>
                                <label className={labelClass}>Title *</label>
                                <input
                                    className={inputClass}
                                    value={eventForm.data.title}
                                    onChange={(e) => eventForm.setData('title', e.target.value)}
                                    placeholder="Enter event title"
                                    required
                                />
                            </div>

                            <div className="grid gap-5 sm:grid-cols-2">
                                <div>
                                    <label className={labelClass}>Event Type *</label>
                                    <select
                                        className={inputClass}
                                        value={eventForm.data.event_type}
                                        onChange={(e) => eventForm.setData('event_type', e.target.value)}
                                    >
                                        <option value="deadline">Academic Deadline</option>
                                        <option value="exam">Exam Schedule</option>
                                    </select>
                                </div>

                                {eventForm.data.event_type === 'exam' && (
                                    <div>
                                        <label className={labelClass}>Exam Type *</label>
                                        <select
                                            className={inputClass}
                                            value={eventForm.data.exam_type}
                                            onChange={(e) => eventForm.setData('exam_type', e.target.value)}
                                            required
                                        >
                                            <option value="">Select Exam Type</option>
                                            <option value="midterm">Midterm</option>
                                            <option value="final">Final</option>
                                        </select>
                                    </div>
                                )}

                                <div>
                                    <label className={labelClass}>Department</label>
                                    <input
                                        className={inputClass}
                                        value={eventForm.data.department}
                                        onChange={(e) => eventForm.setData('department', e.target.value)}
                                        placeholder="CSE (blank for all departments)"
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>Academic Session *</label>
                                    <input
                                        className={inputClass}
                                        value={eventForm.data.academic_session}
                                        onChange={(e) => eventForm.setData('academic_session', e.target.value)}
                                        placeholder="e.g. 2026-2027"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>Semester *</label>
                                    <input
                                        className={inputClass}
                                        value={eventForm.data.semester}
                                        onChange={(e) => eventForm.setData('semester', e.target.value)}
                                        placeholder="e.g. Spring 2027"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>Event Date *</label>
                                    <input
                                        type="date"
                                        className={inputClass}
                                        value={eventForm.data.event_date}
                                        onChange={(e) => eventForm.setData('event_date', e.target.value)}
                                        required
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>End Date</label>
                                    <input
                                        type="date"
                                        className={inputClass}
                                        value={eventForm.data.end_date}
                                        onChange={(e) => eventForm.setData('end_date', e.target.value)}
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>Start Time</label>
                                    <input
                                        type="time"
                                        className={inputClass}
                                        value={eventForm.data.start_time}
                                        onChange={(e) => eventForm.setData('start_time', e.target.value)}
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>End Time</label>
                                    <input
                                        type="time"
                                        className={inputClass}
                                        value={eventForm.data.end_time}
                                        onChange={(e) => eventForm.setData('end_time', e.target.value)}
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>Venue</label>
                                    <input
                                        className={inputClass}
                                        value={eventForm.data.venue}
                                        onChange={(e) => eventForm.setData('venue', e.target.value)}
                                        placeholder="Enter venue"
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>Reminder Days Before Deadline *</label>
                                    <input
                                        type="number"
                                        min="0"
                                        max="30"
                                        className={inputClass}
                                        value={eventForm.data.reminder_days}
                                        onChange={(e) => eventForm.setData('reminder_days', Number(e.target.value))}
                                        required
                                    />
                                </div>
                            </div>

                            <div>
                                <label className={labelClass}>Description</label>
                                <textarea
                                    rows={4}
                                    className={inputClass}
                                    value={eventForm.data.description}
                                    onChange={(e) => eventForm.setData('description', e.target.value)}
                                    placeholder="Add event details..."
                                />
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
                            <button
                                type="submit"
                                disabled={eventForm.processing}
                                className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700 disabled:opacity-50"
                            >
                                <Send size={16} />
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
                                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                                >
                                    Cancel Edit
                                </button>
                            )}
                        </div>
                    </form>

                    {/* Existing Academic Events */}
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-base font-bold text-slate-800">
                                Existing Academic Deadlines & Exam Schedules
                            </h3>
                            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                                {events.length} event(s)
                            </span>
                        </div>

                        {events.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
                                <FileText className="mx-auto text-slate-300" size={42} />
                                <h4 className="mt-3 font-semibold text-slate-700">No academic events created yet</h4>
                                <p className="mt-1 text-sm text-slate-500">Created deadlines and exam schedules will appear here.</p>
                            </div>
                        ) : (
                            <div className="grid gap-4 lg:grid-cols-2">
                                {events.map((event) => (
                                    <div
                                        key={event.id}
                                        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                                    >
                                        <div className={`h-1.5 ${event.event_type === 'exam' ? 'bg-gradient-to-r from-violet-500 to-fuchsia-500' : 'bg-gradient-to-r from-blue-500 to-indigo-500'}`} />

                                        <div className="space-y-4 p-5">
                                            <div className="flex flex-wrap items-start justify-between gap-3">
                                                <div className="flex items-start gap-3">
                                                    <div className={`rounded-xl p-3 ${event.event_type === 'exam' ? 'bg-violet-50 text-violet-600' : 'bg-blue-50 text-blue-600'}`}>
                                                        {event.event_type === 'exam' ? <BookOpen size={21} /> : <Clock size={21} />}
                                                    </div>
                                                    <div>
                                                        <h4 className="font-bold text-slate-800">{event.title}</h4>
                                                        <p className="mt-1 text-sm text-slate-500">
                                                            {event.event_type === 'exam'
                                                                ? `${event.exam_type || 'Exam'} Exam`
                                                                : 'Academic Deadline'}
                                                        </p>
                                                    </div>
                                                </div>
                                                <StatusBadge status={event.status} />
                                            </div>

                                            <div className="grid grid-cols-2 gap-3">
                                                <div className="rounded-xl bg-slate-50 p-3">
                                                    <p className="text-xs font-medium text-slate-500">Event Date</p>
                                                    <p className="mt-1 text-sm font-semibold text-slate-700">
                                                        {formatDate(event.event_date)}
                                                    </p>
                                                </div>
                                                <div className="rounded-xl bg-slate-50 p-3">
                                                    <p className="text-xs font-medium text-slate-500">End Date</p>
                                                    <p className="mt-1 text-sm font-semibold text-slate-700">
                                                        {event.end_date ? formatDate(event.end_date) : 'Not specified'}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="space-y-2 text-sm text-slate-600">
                                                <p>
                                                    <span className="font-semibold text-slate-700">Session:</span>{' '}
                                                    {event.academic_session} · {event.semester}
                                                </p>
                                                <p>
                                                    <span className="font-semibold text-slate-700">Department:</span>{' '}
                                                    {event.department || 'All Departments'}
                                                </p>
                                                <p>
                                                    <span className="font-semibold text-slate-700">Reminder:</span>{' '}
                                                    {event.reminder_days} day(s) before
                                                </p>
                                                {event.start_time && (
                                                    <p>
                                                        <span className="font-semibold text-slate-700">Time:</span>{' '}
                                                        {event.start_time}
                                                        {event.end_time ? ` - ${event.end_time}` : ''}
                                                    </p>
                                                )}
                                                {event.venue && (
                                                    <p className="flex items-center gap-1">
                                                        <MapPin size={14} />
                                                        <span className="font-semibold text-slate-700">Venue:</span>{' '}
                                                        {event.venue}
                                                    </p>
                                                )}
                                            </div>

                                            {event.description && (
                                                <p className="rounded-xl bg-slate-50 p-3 text-sm leading-6 text-slate-600">
                                                    {event.description}
                                                </p>
                                            )}

                                            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                                                <button
                                                    type="button"
                                                    onClick={() => editEvent(event)}
                                                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                                                >
                                                    <Pencil size={15} />
                                                    Edit
                                                </button>

                                                {event.status === 'draft' && (
                                                    <button
                                                        type="button"
                                                        onClick={() => publishEvent(event.id)}
                                                        className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
                                                    >
                                                        <Send size={15} />
                                                        Publish
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </section>

                {/* Footer */}
                <div className="flex items-center gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 text-sm text-indigo-800">
                    <Sparkles size={20} className="shrink-0" />
                    <p>Keep official semester information, academic deadlines and examination schedules updated for students.</p>
                </div>
            </div>
        </AppLayout>
    );
}
