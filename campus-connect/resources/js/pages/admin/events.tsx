import { Head, Link, router, usePage } from '@inertiajs/react';
import { Check, Edit, Flag, Plus, Trash2, Users, X, XCircle } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    eventStatusClasses,
    formatEventDate,
    formatEventTime,
    type CampusEvent,
} from '@/lib/event-utils';

type EventReport = {
    id: number;
    event_id: number;
    reason: string;
    status: string;
    created_at: string;
    event: {
        id: number;
        title: string;
        status: string;
    };
    reporter: {
        id: number;
        name: string;
        student_id: string | null;
    };
};

type Props = {
    events: CampusEvent[];
    reports: EventReport[];
    categories: string[];
};

const statusFilters = [
    'all',
    'pending',
    'published',
    'rejected',
    'cancelled',
    'completed',
] as const;

export default function AdminEvents({ events, reports, categories }: Props) {
    const { flash } = usePage().props as unknown as {
        flash?: { success?: string | null; error?: string | null };
    };

    const emptyForm = {
        title: '',
        description: '',
        category: categories[0] ?? 'Workshop',
        event_date: '',
        start_time: '',
        end_time: '',
        venue: '',
        capacity: '50',
        registration_deadline: '',
        banner_image: null as File | null,
    };

    const [activeTab, setActiveTab] = useState<'events' | 'reports'>('events');
    const [statusFilter, setStatusFilter] = useState<(typeof statusFilters)[number]>('all');
    const [showForm, setShowForm] = useState(false);
    const [editingEvent, setEditingEvent] = useState<CampusEvent | null>(null);
    const [rejectingEvent, setRejectingEvent] = useState<CampusEvent | null>(null);
    const [rejectionReason, setRejectionReason] = useState('');
    const [formData, setFormData] = useState({ ...emptyForm });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [processing, setProcessing] = useState(false);

    const pendingCount = events.filter((e) => e.status === 'pending').length;
    const publishedCount = events.filter((e) => e.status === 'published').length;
    const pendingReportsCount = reports.filter((r) => r.status === 'pending').length;

    const filteredEvents =
        statusFilter === 'all'
            ? events
            : events.filter((e) => e.status === statusFilter);

    const openCreateForm = () => {
        setEditingEvent(null);
        setFormData({ ...emptyForm });
        setErrors({});
        setShowForm(true);
    };

    const openEditForm = (event: CampusEvent) => {
        setEditingEvent(event);
        setFormData({
            title: event.title,
            description: event.description,
            category: event.category,
            event_date: event.event_date.slice(0, 10),
            start_time: event.start_time.slice(0, 5),
            end_time: event.end_time.slice(0, 5),
            venue: event.venue,
            capacity: String(event.capacity),
            registration_deadline:
                event.registration_deadline_local ??
                event.registration_deadline.slice(0, 16),
            banner_image: null,
        });
        setErrors({});
        setShowForm(true);
    };

    const updateField = (field: string, value: string | File | null) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    const submitEvent = (e: FormEvent) => {
        e.preventDefault();
        setProcessing(true);
        setErrors({});

        const payload = new FormData();

        Object.entries(formData).forEach(([key, value]) => {
            if (value !== null) {
                payload.append(key, value instanceof File ? value : String(value));
            }
        });

        const options = {
            forceFormData: true,
            preserveScroll: true,
            onError: (validationErrors: Record<string, string>) => {
                setErrors(validationErrors);
            },
            onSuccess: () => {
                setShowForm(false);
                setEditingEvent(null);
                setFormData({ ...emptyForm });
            },
            onFinish: () => setProcessing(false),
        };

        if (editingEvent) {
            payload.append('_method', 'PUT');
            router.post(`/admin/events/${editingEvent.id}`, payload, options);
        } else {
            router.post('/admin/events', payload, options);
        }
    };

    const approveEvent = (event: CampusEvent) => {
        if (confirm(`Approve and publish "${event.title}"?`)) {
            router.patch(`/admin/events/${event.id}/approve`, {}, { preserveScroll: true });
        }
    };

    const rejectEvent = (e: FormEvent) => {
        e.preventDefault();

        if (!rejectingEvent || rejectionReason.trim().length < 5) {
            return;
        }

        router.patch(
            `/admin/events/${rejectingEvent.id}/reject`,
            { rejection_reason: rejectionReason.trim() },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setRejectingEvent(null);
                    setRejectionReason('');
                },
            },
        );
    };

    const cancelEvent = (eventId: number, title: string) => {
        if (
            confirm(`Cancel "${title}"? All registered students will be notified.`)
        ) {
            router.patch(`/admin/events/${eventId}/cancel`, {}, { preserveScroll: true });
        }
    };

    const deleteEvent = (eventId: number, title: string) => {
        if (
            confirm(
                `Permanently remove "${title}"? Registered students and the organizer will be notified.`,
            )
        ) {
            router.delete(`/admin/events/${eventId}`, { preserveScroll: true });
        }
    };

    const reviewReport = (report: EventReport, status: 'reviewed' | 'dismissed') => {
        router.patch(
            `/admin/events/reports/${report.id}/review`,
            { status },
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title="Manage Campus Events" />

            <div className="space-y-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            Campus Events Management
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Create university events, review student submissions, and moderate reported events.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <Button asChild variant="outline">
                            <Link href="/events">View Public Page</Link>
                        </Button>
                        <Button onClick={openCreateForm}>
                            <Plus className="size-4" />
                            Create University Event
                        </Button>
                    </div>
                </div>

                {flash?.success && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                        {flash.success}
                    </div>
                )}
                {flash?.error && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                        {flash.error}
                    </div>
                )}

                {/* Stats */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-2xl border bg-card p-5 shadow-sm">
                        <p className="text-sm text-muted-foreground">Total Events</p>
                        <p className="mt-1 text-3xl font-bold">{events.length}</p>
                    </div>
                    <div className="rounded-2xl border bg-card p-5 shadow-sm">
                        <p className="text-sm text-muted-foreground">Pending Approval</p>
                        <p className="mt-1 text-3xl font-bold text-amber-600">{pendingCount}</p>
                    </div>
                    <div className="rounded-2xl border bg-card p-5 shadow-sm">
                        <p className="text-sm text-muted-foreground">Published</p>
                        <p className="mt-1 text-3xl font-bold text-emerald-600">{publishedCount}</p>
                    </div>
                    <div className="rounded-2xl border bg-card p-5 shadow-sm">
                        <p className="text-sm text-muted-foreground">Pending Reports</p>
                        <p className="mt-1 text-3xl font-bold text-red-600">{pendingReportsCount}</p>
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex flex-wrap gap-2 border-b pb-3">
                    <Button
                        size="sm"
                        variant={activeTab === 'events' ? 'default' : 'ghost'}
                        onClick={() => setActiveTab('events')}
                    >
                        Events ({events.length})
                    </Button>
                    <Button
                        size="sm"
                        variant={activeTab === 'reports' ? 'default' : 'ghost'}
                        onClick={() => setActiveTab('reports')}
                    >
                        <Flag className="size-4" />
                        Reported Events ({pendingReportsCount} pending)
                    </Button>
                </div>

                {activeTab === 'events' ? (
                    <div className="space-y-4">
                        <div className="flex flex-wrap gap-2">
                            {statusFilters.map((status) => (
                                <Button
                                    key={status}
                                    size="sm"
                                    variant={statusFilter === status ? 'secondary' : 'outline'}
                                    onClick={() => setStatusFilter(status)}
                                    className="capitalize"
                                >
                                    {status}
                                </Button>
                            ))}
                        </div>

                        {filteredEvents.length === 0 ? (
                            <p className="rounded-xl border border-dashed bg-card p-8 text-center text-sm text-muted-foreground">
                                No events match this filter.
                            </p>
                        ) : (
                            <div className="grid gap-4 lg:grid-cols-2">
                                {filteredEvents.map((event) => (
                                    <article
                                        key={event.id}
                                        className="flex flex-col space-y-3 rounded-2xl border bg-card p-5 shadow-sm"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800 dark:bg-blue-950/60 dark:text-blue-200">
                                                {event.category}
                                            </span>
                                            <span
                                                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${eventStatusClasses(event.status)}`}
                                            >
                                                {event.status}
                                            </span>
                                        </div>

                                        <div>
                                            <Link
                                                href={`/events/${event.id}`}
                                                className="text-lg font-semibold hover:underline"
                                            >
                                                {event.title}
                                            </Link>
                                            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                                                {event.description}
                                            </p>
                                        </div>

                                        <div className="space-y-1 text-xs text-muted-foreground">
                                            <p>
                                                {formatEventDate(event.event_date)} ·{' '}
                                                {formatEventTime(event.start_time)} –{' '}
                                                {formatEventTime(event.end_time)} · {event.venue}
                                            </p>
                                            <p>
                                                Organizer: {event.organizer?.name ?? 'Unknown'}{' '}
                                                {event.organizer?.student_id
                                                    ? `(${event.organizer.student_id}, ${event.organizer.department})`
                                                    : ''}
                                            </p>
                                            <p>
                                                Registrations:{' '}
                                                <strong className="text-foreground">
                                                    {event.active_registrations_count ?? 0}
                                                </strong>{' '}
                                                / {event.capacity}
                                            </p>
                                        </div>

                                        {event.status === 'rejected' && event.rejection_reason && (
                                            <p className="rounded-lg bg-red-50 p-2.5 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">
                                                <strong>Rejection reason:</strong>{' '}
                                                {event.rejection_reason}
                                            </p>
                                        )}

                                        <div className="mt-auto flex flex-wrap gap-2 border-t pt-3">
                                            {event.status === 'pending' && (
                                                <>
                                                    <Button
                                                        size="sm"
                                                        onClick={() => approveEvent(event)}
                                                    >
                                                        <Check className="size-3.5" />
                                                        Approve
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="destructive"
                                                        onClick={() => {
                                                            setRejectingEvent(event);
                                                            setRejectionReason('');
                                                        }}
                                                    >
                                                        <X className="size-3.5" />
                                                        Reject
                                                    </Button>
                                                </>
                                            )}

                                            <Button asChild size="sm" variant="outline">
                                                <Link href={`/events/${event.id}/attendees`}>
                                                    <Users className="size-3.5" />
                                                    Attendees
                                                </Link>
                                            </Button>

                                            {!['cancelled', 'completed'].includes(event.status) && (
                                                <>
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() => openEditForm(event)}
                                                    >
                                                        <Edit className="size-3.5" />
                                                        Edit
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() =>
                                                            cancelEvent(event.id, event.title)
                                                        }
                                                    >
                                                        <XCircle className="size-3.5" />
                                                        Cancel
                                                    </Button>
                                                </>
                                            )}

                                            <Button
                                                size="sm"
                                                variant="destructive"
                                                onClick={() => deleteEvent(event.id, event.title)}
                                            >
                                                <Trash2 className="size-3.5" />
                                                Remove
                                            </Button>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="space-y-4">
                        {reports.length === 0 ? (
                            <p className="rounded-xl border border-dashed bg-card p-8 text-center text-sm text-muted-foreground">
                                No events have been reported.
                            </p>
                        ) : (
                            <div className="grid gap-4 lg:grid-cols-2">
                                {reports.map((report) => (
                                    <article
                                        key={report.id}
                                        className="space-y-3 rounded-2xl border bg-card p-5 shadow-sm"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <Link
                                                href={`/events/${report.event.id}`}
                                                className="font-semibold hover:underline"
                                            >
                                                {report.event.title}
                                            </Link>
                                            <span
                                                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${eventStatusClasses(report.status)}`}
                                            >
                                                {report.status}
                                            </span>
                                        </div>

                                        <p className="text-sm">{report.reason}</p>

                                        <p className="text-xs text-muted-foreground">
                                            Reported by {report.reporter.name}
                                            {report.reporter.student_id
                                                ? ` (${report.reporter.student_id})`
                                                : ''}{' '}
                                            · Event status: {report.event.status}
                                        </p>

                                        <div className="flex flex-wrap gap-2 border-t pt-3">
                                            {report.status === 'pending' && (
                                                <>
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() =>
                                                            reviewReport(report, 'reviewed')
                                                        }
                                                    >
                                                        Mark Reviewed
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() =>
                                                            reviewReport(report, 'dismissed')
                                                        }
                                                    >
                                                        Dismiss
                                                    </Button>
                                                </>
                                            )}

                                            <Button
                                                size="sm"
                                                variant="destructive"
                                                onClick={() =>
                                                    deleteEvent(report.event.id, report.event.title)
                                                }
                                            >
                                                <Trash2 className="size-3.5" />
                                                Remove Event
                                            </Button>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Create / Edit modal */}
                {showForm && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
                        <div className="my-8 w-full max-w-2xl rounded-2xl border bg-card p-6 shadow-xl">
                            <h2 className="text-xl font-bold">
                                {editingEvent ? 'Edit Event' : 'Create University Event'}
                            </h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {editingEvent
                                    ? 'Schedule changes automatically notify all registered students.'
                                    : 'Published directly on the Campus Events page.'}
                            </p>

                            <form onSubmit={submitEvent} className="mt-5 space-y-4">
                                <div className="space-y-1">
                                    <Label htmlFor="admin-title">Title *</Label>
                                    <Input
                                        id="admin-title"
                                        required
                                        maxLength={255}
                                        value={formData.title}
                                        onChange={(e) => updateField('title', e.target.value)}
                                    />
                                    {errors.title && (
                                        <p className="text-xs text-red-600">{errors.title}</p>
                                    )}
                                </div>

                                <div className="space-y-1">
                                    <Label htmlFor="admin-description">Description *</Label>
                                    <textarea
                                        id="admin-description"
                                        required
                                        rows={4}
                                        value={formData.description}
                                        onChange={(e) =>
                                            updateField('description', e.target.value)
                                        }
                                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                    />
                                    {errors.description && (
                                        <p className="text-xs text-red-600">{errors.description}</p>
                                    )}
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="space-y-1">
                                        <Label htmlFor="admin-category">Category *</Label>
                                        <select
                                            id="admin-category"
                                            value={formData.category}
                                            onChange={(e) =>
                                                updateField('category', e.target.value)
                                            }
                                            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                                        >
                                            {categories.map((cat) => (
                                                <option key={cat} value={cat}>
                                                    {cat}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="space-y-1">
                                        <Label htmlFor="admin-venue">Venue (text only) *</Label>
                                        <Input
                                            id="admin-venue"
                                            required
                                            value={formData.venue}
                                            onChange={(e) => updateField('venue', e.target.value)}
                                        />
                                        {errors.venue && (
                                            <p className="text-xs text-red-600">{errors.venue}</p>
                                        )}
                                    </div>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-3">
                                    <div className="space-y-1">
                                        <Label htmlFor="admin-date">Event Date *</Label>
                                        <Input
                                            id="admin-date"
                                            type="date"
                                            required
                                            value={formData.event_date}
                                            onChange={(e) =>
                                                updateField('event_date', e.target.value)
                                            }
                                        />
                                        {errors.event_date && (
                                            <p className="text-xs text-red-600">
                                                {errors.event_date}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-1">
                                        <Label htmlFor="admin-start">Start Time *</Label>
                                        <Input
                                            id="admin-start"
                                            type="time"
                                            required
                                            value={formData.start_time}
                                            onChange={(e) =>
                                                updateField('start_time', e.target.value)
                                            }
                                        />
                                        {errors.start_time && (
                                            <p className="text-xs text-red-600">
                                                {errors.start_time}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-1">
                                        <Label htmlFor="admin-end">End Time *</Label>
                                        <Input
                                            id="admin-end"
                                            type="time"
                                            required
                                            value={formData.end_time}
                                            onChange={(e) =>
                                                updateField('end_time', e.target.value)
                                            }
                                        />
                                        {errors.end_time && (
                                            <p className="text-xs text-red-600">
                                                {errors.end_time}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="space-y-1">
                                        <Label htmlFor="admin-deadline">
                                            Registration Deadline *
                                        </Label>
                                        <Input
                                            id="admin-deadline"
                                            type="datetime-local"
                                            required
                                            value={formData.registration_deadline}
                                            onChange={(e) =>
                                                updateField(
                                                    'registration_deadline',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                        {errors.registration_deadline && (
                                            <p className="text-xs text-red-600">
                                                {errors.registration_deadline}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-1">
                                        <Label htmlFor="admin-capacity">Capacity *</Label>
                                        <Input
                                            id="admin-capacity"
                                            type="number"
                                            min="1"
                                            required
                                            value={formData.capacity}
                                            onChange={(e) =>
                                                updateField('capacity', e.target.value)
                                            }
                                        />
                                        {errors.capacity && (
                                            <p className="text-xs text-red-600">
                                                {errors.capacity}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-1">
                                    <Label htmlFor="admin-banner">Banner Image (Optional)</Label>
                                    <input
                                        id="admin-banner"
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) =>
                                            updateField(
                                                'banner_image',
                                                e.target.files?.[0] ?? null,
                                            )
                                        }
                                        className="block w-full text-sm text-muted-foreground file:mr-4 file:rounded-md file:border-0 file:bg-muted file:px-4 file:py-2 file:text-sm file:font-medium file:text-foreground"
                                    />
                                    {errors.banner_image && (
                                        <p className="text-xs text-red-600">
                                            {errors.banner_image}
                                        </p>
                                    )}
                                </div>

                                <div className="flex justify-end gap-2 border-t pt-4">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setShowForm(false)}
                                    >
                                        Close
                                    </Button>
                                    <Button type="submit" disabled={processing}>
                                        {processing
                                            ? 'Saving...'
                                            : editingEvent
                                              ? 'Save Changes'
                                              : 'Create & Publish'}
                                    </Button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* Rejection modal */}
                {rejectingEvent && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                        <form
                            onSubmit={rejectEvent}
                            className="w-full max-w-md space-y-4 rounded-2xl border bg-card p-6 shadow-xl"
                        >
                            <h2 className="text-xl font-bold">Reject Event</h2>
                            <p className="text-sm text-muted-foreground">
                                Provide a reason for rejecting &ldquo;{rejectingEvent.title}&rdquo;.
                                The organizer will be notified.
                            </p>

                            <textarea
                                required
                                minLength={5}
                                maxLength={2000}
                                rows={4}
                                value={rejectionReason}
                                onChange={(e) => setRejectionReason(e.target.value)}
                                placeholder="Explain why this event cannot be published..."
                                className="w-full rounded-md border border-input bg-background p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            />

                            <div className="flex justify-end gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setRejectingEvent(null)}
                                >
                                    Close
                                </Button>
                                <Button
                                    type="submit"
                                    variant="destructive"
                                    disabled={rejectionReason.trim().length < 5}
                                >
                                    Reject Event
                                </Button>
                            </div>
                        </form>
                    </div>
                )}
            </div>
        </>
    );
}

AdminEvents.layout = {
    breadcrumbs: [
        { title: 'Admin Panel', href: '/admin' },
        { title: 'Campus Events', href: '/admin/events' },
    ],
};
