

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

type Props = {
    calendars: CalendarItem[];
};

export default function SemesterCalendars({ calendars }: Props) {
    const [editingId, setEditingId] = useState<number | null>(null);

    const form = useForm({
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

    const resetForm = () => {
        form.reset();
        form.clearErrors();
        setEditingId(null);
    };

    const editCalendar = (calendar: CalendarItem) => {
        setEditingId(calendar.id);

        form.setData({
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

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        if (editingId !== null) {
            form.put(`/admin/semester-calendars/${editingId}`, {
                onSuccess: resetForm,
            });
        } else {
            form.post('/admin/semester-calendars', {
                onSuccess: resetForm,
            });
        }
    };

    const publishCalendar = (id: number) => {
        if (confirm('Are you sure you want to publish this calendar?')) {
            router.patch(`/admin/semester-calendars/${id}/publish`);
        }
    };

    return (
        <>
            <Head title="Semester Calendar Management" />

            <AppLayout>
                <div className="mx-auto max-w-6xl space-y-6 p-6">
                    <div>
                        <h1 className="text-2xl font-bold">
                            Semester Calendar Management
                        </h1>
                        <p className="mt-2 text-sm text-gray-600">
                            Create, edit and publish official semester calendars.
                        </p>
                    </div>

                    <form
                        onSubmit={submit}
                        className="space-y-4 rounded-xl border bg-white p-6 shadow-sm"
                    >
                        <h2 className="text-lg font-semibold">
                            {editingId !== null
                                ? 'Edit Semester Calendar'
                                : 'Create Semester Calendar'}
                        </h2>

                        <div>
                            <label className="mb-1 block text-sm font-medium">
                                Calendar Title *
                            </label>
                            <input
                                className="w-full rounded-lg border p-2"
                                value={form.data.title}
                                onChange={(e) =>
                                    form.setData('title', e.target.value)
                                }
                                required
                            />
                            {form.errors.title && (
                                <p className="text-sm text-red-600">
                                    {form.errors.title}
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
                                    value={form.data.department}
                                    onChange={(e) =>
                                        form.setData('department', e.target.value)
                                    }
                                    placeholder="CSE (leave blank for all departments)"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    Academic Session *
                                </label>
                                <input
                                    className="w-full rounded-lg border p-2"
                                    value={form.data.academic_session}
                                    onChange={(e) =>
                                        form.setData(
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
                                    value={form.data.semester}
                                    onChange={(e) =>
                                        form.setData('semester', e.target.value)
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
                                    value={form.data.start_date}
                                    onChange={(e) =>
                                        form.setData('start_date', e.target.value)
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
                                    value={form.data.end_date}
                                    onChange={(e) =>
                                        form.setData('end_date', e.target.value)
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
                                value={form.data.class_dates}
                                onChange={(e) =>
                                    form.setData('class_dates', e.target.value)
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
                                value={form.data.holidays}
                                onChange={(e) =>
                                    form.setData('holidays', e.target.value)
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
                                value={form.data.breaks}
                                onChange={(e) =>
                                    form.setData('breaks', e.target.value)
                                }
                                placeholder="One break per line"
                            />
                        </div>

                        <div className="flex flex-wrap gap-3">
                            <button
                                type="submit"
                                disabled={form.processing}
                                className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
                            >
                                {form.processing
                                    ? 'Saving...'
                                    : editingId !== null
                                      ? 'Update Calendar'
                                      : 'Save as Draft'}
                            </button>

                            {editingId !== null && (
                                <button
                                    type="button"
                                    onClick={resetForm}
                                    className="rounded-lg border px-5 py-2"
                                >
                                    Cancel Edit
                                </button>
                            )}
                        </div>
                    </form>

                    <section className="space-y-4">
                        <h2 className="text-xl font-semibold">
                            Existing Semester Calendars
                        </h2>

                        {calendars.length === 0 ? (
                            <div className="rounded-xl border bg-white p-6 text-center text-gray-500">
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
                                            <h3 className="text-lg font-semibold">
                                                {calendar.title}
                                            </h3>
                                            <p className="text-sm text-gray-600">
                                                {calendar.academic_session} ·{' '}
                                                {calendar.semester}
                                            </p>
                                            <p className="text-sm text-gray-600">
                                                Department:{' '}
                                                {calendar.department ||
                                                    'All Departments'}
                                            </p>
                                            <p className="text-sm text-gray-600">
                                                {calendar.start_date.substring(
                                                    0,
                                                    10,
                                                )}{' '}
                                                to{' '}
                                                {calendar.end_date.substring(
                                                    0,
                                                    10,
                                                )}
                                            </p>
                                        </div>

                                        <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold capitalize">
                                            {calendar.status}
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                editCalendar(calendar)
                                            }
                                            className="rounded-lg border px-4 py-2 text-sm hover:bg-gray-50"
                                        >
                                            Edit
                                        </button>

                                        {calendar.status === 'draft' && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    publishCalendar(calendar.id)
                                                }
                                                className="rounded-lg bg-green-600 px-4 py-2 text-sm text-white hover:bg-green-700"
                                            >
                                                Publish
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </section>
                </div>
            </AppLayout>
        </>
    );
}
