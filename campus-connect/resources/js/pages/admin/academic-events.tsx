
import AppLayout from '@/layouts/app-layout';
import { Head, router, useForm } from '@inertiajs/react';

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
    reminder_days: number;
    status: string;
}

interface Props {
    events: AcademicEvent[];
}

const initialValues = {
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
    reminder_days: '1',
};

export default function AcademicEvents({ events }: Props) {
    const { data, setData, post, processing, errors, reset } =
        useForm(initialValues);

    function submit(e: React.FormEvent) {
        e.preventDefault();

        post('/admin/academic-events', {
            onSuccess: () => reset(),
        });
    }

    function publishEvent(id: number) {
        if (confirm('Are you sure you want to publish this event?')) {
            router.patch(`/admin/academic-events/${id}/publish`);
        }
    }

    function formatDate(date: string) {
        const [year, month, day] = date.substring(0, 10).split('-');
        return new Date(Number(year), Number(month) - 1, Number(day))
            .toLocaleDateString('en-GB');
    }

    return (
        <AppLayout>
            <Head title="Academic Events Management" />

            <div className="space-y-6 p-4 md:p-6">
                <div>
                    <h1 className="text-2xl font-bold">
                        Academic Events Management
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Create and publish academic deadlines and exam schedules.
                    </p>
                </div>

                <form
                    onSubmit={submit}
                    className="space-y-4 rounded-lg border p-5"
                >
                    <h2 className="text-lg font-semibold">
                        Create Academic Event
                    </h2>

                    <div className="grid gap-4 md:grid-cols-2">
                        <div>
                            <label className="mb-1 block text-sm font-medium">
                                Event Title *
                            </label>
                            <input
                                required
                                value={data.title}
                                onChange={(e) => setData('title', e.target.value)}
                                className="w-full rounded-md border bg-background p-2"
                                placeholder="e.g. Registration Deadline"
                            />
                            {errors.title && (
                                <p className="text-sm text-red-500">{errors.title}</p>
                            )}
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">
                                Event Type *
                            </label>
                            <select
                                value={data.event_type}
                                onChange={(e) => {
                                    setData('event_type', e.target.value);
                                    setData('exam_type', '');
                                }}
                                className="w-full rounded-md border bg-background p-2"
                            >
                                <option value="deadline">Academic Deadline</option>
                                <option value="exam">Exam Schedule</option>
                            </select>
                        </div>

                        {data.event_type === 'exam' && (
                            <div>
                                <label className="mb-1 block text-sm font-medium">
                                    Exam Type *
                                </label>
                                <select
                                    required
                                    value={data.exam_type}
                                    onChange={(e) => setData('exam_type', e.target.value)}
                                    className="w-full rounded-md border bg-background p-2"
                                >
                                    <option value="">Select Exam</option>
                                    <option value="midterm">Midterm</option>
                                    <option value="final">Final</option>
                                </select>
                                {errors.exam_type && (
                                    <p className="text-sm text-red-500">{errors.exam_type}</p>
                                )}
                            </div>
                        )}

                        <div>
                            <label className="mb-1 block text-sm font-medium">
                                Department (optional)
                            </label>
                            <input
                                value={data.department}
                                onChange={(e) => setData('department', e.target.value)}
                                className="w-full rounded-md border bg-background p-2"
                                placeholder="Leave empty for all departments"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">
                                Academic Session *
                            </label>
                            <input
                                required
                                value={data.academic_session}
                                onChange={(e) => setData('academic_session', e.target.value)}
                                className="w-full rounded-md border bg-background p-2"
                                placeholder="e.g. 2026-2027"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">
                                Semester *
                            </label>
                            <input
                                required
                                value={data.semester}
                                onChange={(e) => setData('semester', e.target.value)}
                                className="w-full rounded-md border bg-background p-2"
                                placeholder="e.g. Spring 2027"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">
                                Event Date *
                            </label>
                            <input
                                required
                                type="date"
                                value={data.event_date}
                                onChange={(e) => setData('event_date', e.target.value)}
                                className="w-full rounded-md border bg-background p-2"
                            />
                            {errors.event_date && (
                                <p className="text-sm text-red-500">{errors.event_date}</p>
                            )}
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">
                                End Date (optional)
                            </label>
                            <input
                                type="date"
                                value={data.end_date}
                                onChange={(e) => setData('end_date', e.target.value)}
                                className="w-full rounded-md border bg-background p-2"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">
                                Start Time
                            </label>
                            <input
                                type="time"
                                value={data.start_time}
                                onChange={(e) => setData('start_time', e.target.value)}
                                className="w-full rounded-md border bg-background p-2"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">
                                End Time
                            </label>
                            <input
                                type="time"
                                value={data.end_time}
                                onChange={(e) => setData('end_time', e.target.value)}
                                className="w-full rounded-md border bg-background p-2"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">
                                Venue
                            </label>
                            <input
                                value={data.venue}
                                onChange={(e) => setData('venue', e.target.value)}
                                className="w-full rounded-md border bg-background p-2"
                                placeholder="Exam room or location"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">
                                Reminder Days Before Event
                            </label>
                            <input
                                type="number"
                                min="0"
                                max="30"
                                value={data.reminder_days}
                                onChange={(e) => setData('reminder_days', e.target.value)}
                                className="w-full rounded-md border bg-background p-2"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="mb-1 block text-sm font-medium">
                            Description
                        </label>
                        <textarea
                            value={data.description}
                            onChange={(e) => setData('description', e.target.value)}
                            className="w-full rounded-md border bg-background p-2"
                            rows={3}
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="rounded-md bg-primary px-5 py-2 text-primary-foreground disabled:opacity-50"
                    >
                        {processing ? 'Saving...' : 'Save as Draft'}
                    </button>
                </form>

                <div className="space-y-4">
                    <h2 className="text-lg font-semibold">
                        All Academic Events ({events.length})
                    </h2>

                    {events.length === 0 ? (
                        <div className="rounded-lg border p-6 text-center text-muted-foreground">
                            No academic events created yet.
                        </div>
                    ) : (
                        events.map((event) => (
                            <div
                                key={event.id}
                                className="rounded-lg border p-5"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <h3 className="font-semibold">{event.title}</h3>
                                        <p className="mt-1 text-sm text-muted-foreground">
                                            {event.event_type === 'exam'
                                                ? `${event.exam_type ?? ''} Exam`
                                                : 'Academic Deadline'}
                                            {' • '}
                                            {formatDate(event.event_date)}
                                        </p>
                                        <p className="mt-1 text-sm text-muted-foreground">
                                            {event.academic_session} • {event.semester}
                                        </p>
                                        {event.department && (
                                            <p className="text-sm text-muted-foreground">
                                                Department: {event.department}
                                            </p>
                                        )}
                                    </div>

                                    <span className="rounded-full border px-3 py-1 text-xs capitalize">
                                        {event.status}
                                    </span>
                                </div>

                                {event.description && (
                                    <p className="mt-3 text-sm">
                                        {event.description}
                                    </p>
                                )}

                                {event.status === 'draft' && (
                                    <button
                                        type="button"
                                        onClick={() => publishEvent(event.id)}
                                        className="mt-4 rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground"
                                    >
                                        Publish Event
                                    </button>
                                )}
                            </div>
                        ))
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
