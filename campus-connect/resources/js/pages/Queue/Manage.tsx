import { Head, Link, router, useForm, usePage, usePoll } from '@inertiajs/react';
import { Clock, MapPin, Plus } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface TokenRow {
    id: number;
    number: number;
    purpose: string | null;
    student_name: string | null;
    student_id: string | null;
    created_at: string;
}

interface Service {
    id: number;
    name: string;
    location: string;
    description: string | null;
    default_service_minutes: number;
    opens_at: string;
    closes_at: string;
    status: 'open' | 'paused';
    availability: 'open' | 'paused' | 'closed';
    average_minutes: number;
    called: TokenRow | null;
    waiting: TokenRow[];
    stats: { issued: number; served: number; no_show: number; cancelled: number };
}

interface Props {
    services: Service[];
}

const availabilityLabel = { open: 'Open', paused: 'Paused', closed: 'Closed now' };

function time(value: string) {
    return new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// One form for both "add service" and "edit service"
function ServiceForm({ service, onDone }: { service?: Service; onDone: () => void }) {
    const form = useForm({
        name: service?.name ?? '',
        location: service?.location ?? '',
        description: service?.description ?? '',
        default_service_minutes: service?.default_service_minutes ?? 5,
        opens_at: service?.opens_at ?? '09:00',
        closes_at: service?.closes_at ?? '17:00',
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: onDone };

        if (service) {
            form.patch(`/queue/services/${service.id}`, options);
        } else {
            form.post('/queue/services', options);
        }
    }

    const error = (field: keyof typeof form.data) =>
        form.errors[field] && <p className="text-sm text-destructive">{form.errors[field]}</p>;

    return (
        <form onSubmit={submit} className="grid gap-3 rounded-xl border bg-card p-5 md:grid-cols-2">
            <div className="grid gap-1">
                <Label htmlFor="name">Service name</Label>
                <Input id="name" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} placeholder="e.g. Registrar Office" />
                {error('name')}
            </div>
            <div className="grid gap-1">
                <Label htmlFor="location">Location</Label>
                <Input id="location" value={form.data.location} onChange={(e) => form.setData('location', e.target.value)} placeholder="e.g. Main Building, Level 2" />
                {error('location')}
            </div>
            <div className="grid gap-1 md:col-span-2">
                <Label htmlFor="description">Description (optional)</Label>
                <Input id="description" value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} placeholder="What students can get done here" />
                {error('description')}
            </div>
            <div className="grid gap-1">
                <Label htmlFor="minutes">Default minutes per student</Label>
                <Input
                    id="minutes"
                    type="number"
                    min={1}
                    max={60}
                    value={form.data.default_service_minutes}
                    onChange={(e) => form.setData('default_service_minutes', Number(e.target.value))}
                />
                {error('default_service_minutes')}
            </div>
            <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1">
                    <Label htmlFor="opens">Opens</Label>
                    <Input id="opens" type="time" value={form.data.opens_at} onChange={(e) => form.setData('opens_at', e.target.value)} />
                    {error('opens_at')}
                </div>
                <div className="grid gap-1">
                    <Label htmlFor="closes">Closes</Label>
                    <Input id="closes" type="time" value={form.data.closes_at} onChange={(e) => form.setData('closes_at', e.target.value)} />
                    {error('closes_at')}
                </div>
            </div>
            <div className="flex gap-2 md:col-span-2">
                <Button type="submit" disabled={form.processing}>
                    {service ? 'Save changes' : 'Add service'}
                </Button>
                <Button type="button" variant="outline" onClick={onDone}>
                    Cancel
                </Button>
            </div>
        </form>
    );
}

export default function QueueManage({ services }: Props) {
    const { errors } = usePage().props as unknown as { errors: Record<string, string> };
    // null = no form open, 'new' = add form, a number = editing that service
    const [formFor, setFormFor] = useState<'new' | number | null>(null);

    // Keep the counter view fresh while new students join
    usePoll(10000, { only: ['services'] });

    const action = (method: 'post' | 'patch', url: string) => router[method](url, {}, { preserveScroll: true });

    function remove(service: Service) {
        if (!window.confirm(`Delete ${service.name}? Its token history will also be deleted.`)) return;

        router.delete(`/queue/services/${service.id}`, { preserveScroll: true });
    }

    return (
        <>
            <Head title="Queue Counter" />

            <div className="flex flex-col gap-6 p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold">Queue Counter (Admin)</h1>
                        <p className="text-sm text-muted-foreground">Call students in order, mark them served or missed, and manage service hours.</p>
                    </div>
                    <div className="flex gap-2">
                        <Button asChild variant="outline">
                            <Link href="/queue">Student view</Link>
                        </Button>
                        {formFor !== 'new' && (
                            <Button onClick={() => setFormFor('new')}>
                                <Plus /> Add service
                            </Button>
                        )}
                    </div>
                </div>

                {errors.queue && (
                    <div className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive">{errors.queue}</div>
                )}

                {formFor === 'new' && <ServiceForm onDone={() => setFormFor(null)} />}

                {services.length === 0 && formFor !== 'new' && (
                    <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">No services yet. Click "Add service" to create the first one.</p>
                )}

                {services.map((service) =>
                    formFor === service.id ? (
                        <ServiceForm key={service.id} service={service} onDone={() => setFormFor(null)} />
                    ) : (
                        <section key={service.id} className="rounded-xl border bg-card p-5">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h2 className="text-lg font-semibold">{service.name}</h2>
                                        <Badge variant={service.availability === 'open' ? 'default' : 'outline'}>{availabilityLabel[service.availability]}</Badge>
                                    </div>
                                    <p className="mt-1 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                                        <span className="flex items-center gap-1">
                                            <MapPin className="size-4" /> {service.location}
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <Clock className="size-4" /> {service.opens_at} to {service.closes_at}
                                        </span>
                                        <span>About {service.average_minutes} min per student</span>
                                    </p>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <Button size="sm" variant="outline" onClick={() => action('patch', `/queue/services/${service.id}/toggle`)}>
                                        {service.status === 'open' ? 'Pause tokens' : 'Resume tokens'}
                                    </Button>
                                    <Button size="sm" variant="outline" onClick={() => setFormFor(service.id)}>
                                        Edit
                                    </Button>
                                    <Button size="sm" variant="destructive" onClick={() => remove(service)}>
                                        Delete
                                    </Button>
                                </div>
                            </div>

                            {/* Counter */}
                            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-muted p-4">
                                {service.called ? (
                                    <div>
                                        <p className="text-sm text-muted-foreground">At the counter</p>
                                        <p className="text-3xl font-bold">#{service.called.number}</p>
                                        <p className="text-sm">
                                            {service.called.student_name} ({service.called.student_id})
                                            {service.called.purpose && ` · ${service.called.purpose}`}
                                        </p>
                                    </div>
                                ) : (
                                    <p className="text-sm text-muted-foreground">Nobody is at the counter.</p>
                                )}

                                <div className="flex flex-wrap gap-2">
                                    {service.called ? (
                                        <>
                                            <Button onClick={() => action('patch', `/queue-tokens/${service.called!.id}/served`)}>Served</Button>
                                            <Button variant="outline" onClick={() => action('patch', `/queue-tokens/${service.called!.id}/no-show`)}>
                                                No-show
                                            </Button>
                                        </>
                                    ) : (
                                        <Button disabled={service.waiting.length === 0} onClick={() => action('post', `/queue/services/${service.id}/call-next`)}>
                                            Call next ({service.waiting.length} waiting)
                                        </Button>
                                    )}
                                </div>
                            </div>

                            {/* Today's numbers */}
                            <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted-foreground">
                                <span>Issued today: {service.stats.issued}</span>
                                <span>Served: {service.stats.served}</span>
                                <span>No-show: {service.stats.no_show}</span>
                                <span>Cancelled: {service.stats.cancelled}</span>
                            </div>

                            {/* Waiting line */}
                            {service.waiting.length > 0 && (
                                <div className="mt-4 overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead className="border-b text-muted-foreground">
                                            <tr>
                                                <th className="py-2 pr-4 font-medium">Token</th>
                                                <th className="py-2 pr-4 font-medium">Student</th>
                                                <th className="py-2 pr-4 font-medium">Purpose</th>
                                                <th className="py-2 font-medium">Joined</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {service.waiting.map((token) => (
                                                <tr key={token.id} className="border-b last:border-0">
                                                    <td className="py-2 pr-4 font-semibold">#{token.number}</td>
                                                    <td className="py-2 pr-4">
                                                        {token.student_name} <span className="text-muted-foreground">({token.student_id})</span>
                                                    </td>
                                                    <td className="py-2 pr-4">{token.purpose ?? '-'}</td>
                                                    <td className="py-2">{time(token.created_at)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </section>
                    ),
                )}
            </div>
        </>
    );
}

QueueManage.layout = {
    breadcrumbs: [
        { title: 'Smart Campus Queue', href: '/queue' },
        { title: 'Queue Counter', href: '/queue/manage' },
    ],
};
