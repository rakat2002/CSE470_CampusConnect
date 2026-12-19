import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Info } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { CampusEvent } from '@/lib/event-utils';

interface Props {
    event: CampusEvent | null;
    activeRegistrationsCount: number;
    categories: string[];
    isAdmin: boolean;
}

export default function EventsForm({
    event,
    activeRegistrationsCount,
    categories,
    isAdmin,
}: Props) {
    const isEditing = event !== null;

    const [data, setData] = useState({
        title: event?.title ?? '',
        description: event?.description ?? '',
        category: event?.category ?? categories[0] ?? 'Workshop',
        event_date: event ? event.event_date.slice(0, 10) : '',
        start_time: event ? event.start_time.slice(0, 5) : '',
        end_time: event ? event.end_time.slice(0, 5) : '',
        venue: event?.venue ?? '',
        capacity: event ? String(event.capacity) : '50',
        registration_deadline: event
            ? (event.registration_deadline_local ??
              event.registration_deadline.slice(0, 16))
            : '',
        banner_image: null as File | null,
    });

    const [errors, setErrors] = useState<Record<string, string>>({});
    const [processing, setProcessing] = useState(false);

    const updateField = (field: string, value: string | File | null) => {
        setData((prev) => ({ ...prev, [field]: value }));
    };

    const existingBanner =
        event?.banner_url ??
        (event?.banner_image ? `/storage/${event.banner_image}` : null);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        setProcessing(true);
        setErrors({});

        const formData = new FormData();

        Object.entries(data).forEach(([key, value]) => {
            if (value !== null) {
                formData.append(key, value instanceof File ? value : String(value));
            }
        });

        const options = {
            forceFormData: true,
            onError: (validationErrors: Record<string, string>) => {
                setErrors(validationErrors);
            },
            onFinish: () => setProcessing(false),
        };

        if (isEditing && event) {
            formData.append('_method', 'PUT');
            router.post(`/events/${event.id}`, formData, options);
        } else {
            router.post('/events', formData, options);
        }
    };

    return (
        <>
            <Head title={isEditing ? `Edit Event - ${event.title}` : 'Create Campus Event'} />

            <div className="mx-auto max-w-3xl space-y-6 p-4 md:p-6">
                <Link
                    href={isEditing && event ? `/events/${event.id}` : '/events'}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                    <ArrowLeft className="size-4" />
                    {isEditing ? 'Back to Event Details' : 'Back to Campus Events'}
                </Link>

                <div>
                    <h1 className="text-2xl font-bold tracking-tight">
                        {isEditing
                            ? 'Edit Campus Event'
                            : isAdmin
                              ? 'Create University Event'
                              : 'Submit a Campus Event'}
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {isEditing
                            ? 'If you change the date, time, or venue, all registered students will be notified automatically.'
                            : isAdmin
                              ? 'As an admin, your university event will be published immediately.'
                              : 'Student-submitted events start as Pending and appear in search after Admin approval.'}
                    </p>
                </div>

                <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-200">
                    <Info className="mt-0.5 size-4 shrink-0" />
                    <p>
                        All campus events are <strong>free</strong> (no tickets or payments).
                        Venue is text only — room bookings are managed separately by Admin in{' '}
                        <Link href="/classrooms" className="font-medium underline">
                            Find a Free Classroom
                        </Link>
                        .
                    </p>
                </div>

                <form
                    onSubmit={submit}
                    className="space-y-5 rounded-2xl border bg-card p-6 shadow-sm"
                >
                    <div className="space-y-1.5">
                        <Label htmlFor="title">Event Title *</Label>
                        <Input
                            id="title"
                            required
                            maxLength={255}
                            value={data.title}
                            onChange={(e) => updateField('title', e.target.value)}
                            placeholder="e.g. Annual Tech Fest 2027"
                        />
                        {errors.title && (
                            <p className="text-xs text-red-600">{errors.title}</p>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="description">Description *</Label>
                        <textarea
                            id="description"
                            required
                            rows={5}
                            value={data.description}
                            onChange={(e) => updateField('description', e.target.value)}
                            placeholder="Describe the event, schedule, and what students can expect..."
                            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
                        {errors.description && (
                            <p className="text-xs text-red-600">{errors.description}</p>
                        )}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="category">Category *</Label>
                            <select
                                id="category"
                                value={data.category}
                                onChange={(e) => updateField('category', e.target.value)}
                                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                                {categories.map((cat) => (
                                    <option key={cat} value={cat}>
                                        {cat}
                                    </option>
                                ))}
                            </select>
                            {errors.category && (
                                <p className="text-xs text-red-600">{errors.category}</p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="venue">Venue (text only) *</Label>
                            <Input
                                id="venue"
                                required
                                maxLength={255}
                                value={data.venue}
                                onChange={(e) => updateField('venue', e.target.value)}
                                placeholder="e.g. Auditorium, Building B"
                            />
                            {errors.venue && (
                                <p className="text-xs text-red-600">{errors.venue}</p>
                            )}
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="event_date">Event Date *</Label>
                            <Input
                                id="event_date"
                                required
                                type="date"
                                value={data.event_date}
                                onChange={(e) => updateField('event_date', e.target.value)}
                            />
                            {errors.event_date && (
                                <p className="text-xs text-red-600">{errors.event_date}</p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="start_time">Start Time *</Label>
                            <Input
                                id="start_time"
                                required
                                type="time"
                                value={data.start_time}
                                onChange={(e) => updateField('start_time', e.target.value)}
                            />
                            {errors.start_time && (
                                <p className="text-xs text-red-600">{errors.start_time}</p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="end_time">End Time *</Label>
                            <Input
                                id="end_time"
                                required
                                type="time"
                                value={data.end_time}
                                onChange={(e) => updateField('end_time', e.target.value)}
                            />
                            {errors.end_time && (
                                <p className="text-xs text-red-600">{errors.end_time}</p>
                            )}
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="registration_deadline">
                                Registration Deadline *
                            </Label>
                            <Input
                                id="registration_deadline"
                                required
                                type="datetime-local"
                                value={data.registration_deadline}
                                onChange={(e) =>
                                    updateField('registration_deadline', e.target.value)
                                }
                            />
                            <p className="text-xs text-muted-foreground">
                                Must be before the event start time (campus time, Asia/Dhaka).
                            </p>
                            {errors.registration_deadline && (
                                <p className="text-xs text-red-600">
                                    {errors.registration_deadline}
                                </p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="capacity">Capacity (Seat Limit) *</Label>
                            <Input
                                id="capacity"
                                required
                                type="number"
                                min={Math.max(1, activeRegistrationsCount)}
                                max={10000}
                                value={data.capacity}
                                onChange={(e) => updateField('capacity', e.target.value)}
                            />
                            {isEditing && activeRegistrationsCount > 0 && (
                                <p className="text-xs text-muted-foreground">
                                    Minimum {activeRegistrationsCount} (current active registrations).
                                </p>
                            )}
                            {errors.capacity && (
                                <p className="text-xs text-red-600">{errors.capacity}</p>
                            )}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="banner_image">
                            Banner Image {isEditing ? '(leave blank to keep current)' : '(Optional)'}
                        </Label>
                        {existingBanner && !data.banner_image && (
                            <img
                                src={existingBanner}
                                alt={event?.title ?? 'Current banner'}
                                className="h-36 w-full rounded-lg border object-cover"
                            />
                        )}
                        <input
                            id="banner_image"
                            type="file"
                            accept="image/*"
                            onChange={(e) =>
                                updateField('banner_image', e.target.files?.[0] ?? null)
                            }
                            className="block w-full text-sm text-muted-foreground file:mr-4 file:rounded-md file:border-0 file:bg-muted file:px-4 file:py-2 file:text-sm file:font-medium file:text-foreground hover:file:bg-muted/80"
                        />
                        {errors.banner_image && (
                            <p className="text-xs text-red-600">{errors.banner_image}</p>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
                        <p className="text-xs text-muted-foreground">
                            {isEditing
                                ? 'Saving schedule changes notifies all registered students.'
                                : isAdmin
                                  ? 'Event will be published immediately.'
                                  : 'Event will remain Pending until approved by Admin.'}
                        </p>

                        <div className="flex gap-2">
                            <Button asChild type="button" variant="outline">
                                <Link
                                    href={isEditing && event ? `/events/${event.id}` : '/events'}
                                >
                                    Cancel
                                </Link>
                            </Button>
                            <Button type="submit" disabled={processing}>
                                {processing
                                    ? 'Saving...'
                                    : isEditing
                                      ? 'Save Changes'
                                      : isAdmin
                                        ? 'Create & Publish'
                                        : 'Submit for Approval'}
                            </Button>
                        </div>
                    </div>
                </form>
            </div>
        </>
    );
}

EventsForm.layout = {
    breadcrumbs: [
        { title: 'Campus Events', href: '/events' },
        { title: 'Event Form', href: '/events/create' },
    ],
};
