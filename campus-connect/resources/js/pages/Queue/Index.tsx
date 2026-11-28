import { Head, Link, router, usePage, usePoll } from '@inertiajs/react';
import { Clock, MapPin, Ticket, Users } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface Service {
    id: number;
    name: string;
    location: string;
    description: string | null;
    opens_at: string;
    closes_at: string;
    availability: 'open' | 'paused' | 'closed';
    waiting_count: number;
    now_serving: number | null;
    average_minutes: number;
    estimated_wait_for_new: number;
}

interface MyToken {
    id: number;
    number: number;
    status: 'waiting' | 'called' | 'served' | 'no_show' | 'cancelled' | 'expired';
    purpose: string | null;
    service_id: number;
    service_name: string;
    service_location: string;
    position: number | null;
    estimated_wait: number | null;
    created_at: string;
}

interface Props {
    services: Service[];
    myTokens: MyToken[];
    isAdmin: boolean;
}

const availabilityLabel = { open: 'Open', paused: 'Paused', closed: 'Closed now' };

const statusLabel: Record<MyToken['status'], string> = {
    waiting: 'Waiting',
    called: 'Your turn',
    served: 'Served',
    no_show: 'Missed',
    cancelled: 'Cancelled',
    expired: 'Expired',
};

function minutes(value: number) {
    return value === 1 ? '1 min' : `${value} min`;
}

export default function QueueIndex({ services, myTokens, isAdmin }: Props) {
    const { errors } = usePage().props as unknown as { errors: Record<string, string> };
    const [purposes, setPurposes] = useState<Record<number, string>>({});
    const [busyId, setBusyId] = useState<number | null>(null);

    // Refresh positions and waiting times every 15 seconds
    usePoll(15000, { only: ['services', 'myTokens'] });

    const activeTokens = myTokens.filter((token) => token.status === 'waiting' || token.status === 'called');
    const pastTokens = myTokens.filter((token) => token.status !== 'waiting' && token.status !== 'called');
    const hasActiveFor = (serviceId: number) => activeTokens.some((token) => token.service_id === serviceId);

    function takeToken(service: Service) {
        setBusyId(service.id);
        router.post(
            `/queue/services/${service.id}/tokens`,
            { purpose: purposes[service.id] ?? '' },
            {
                preserveScroll: true,
                onSuccess: () => setPurposes((previous) => ({ ...previous, [service.id]: '' })),
                onFinish: () => setBusyId(null),
            },
        );
    }

    function cancel(token: MyToken) {
        if (!window.confirm(`Cancel token #${token.number} for ${token.service_name}?`)) return;

        router.patch(`/queue-tokens/${token.id}/cancel`, {}, { preserveScroll: true });
    }

    return (
        <>
            <Head title="Smart Campus Queue" />

            <div className="flex flex-col gap-6 p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold">Smart Campus Queue</h1>
                        <p className="text-sm text-muted-foreground">
                            Take a token, see your place in line, and arrive when it is your turn. This page updates every 15 seconds.
                        </p>
                    </div>
                    {isAdmin && (
                        <Button asChild variant="outline">
                            <Link href="/queue/manage">Manage counters</Link>
                        </Button>
                    )}
                </div>

                {errors.queue && (
                    <div className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive">{errors.queue}</div>
                )}

                {/* ===== My tokens ===== */}
                <section>
                    <h2 className="mb-3 text-lg font-semibold">My tokens today</h2>

                    {activeTokens.length === 0 ? (
                        <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                            You have no active token. Choose a service below to join its line.
                        </p>
                    ) : (
                        <div className="grid gap-3 md:grid-cols-2">
                            {activeTokens.map((token) => (
                                <div
                                    key={token.id}
                                    className={`rounded-xl border bg-card p-5 ${token.status === 'called' ? 'border-primary ring-2 ring-primary' : ''}`}
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <p className="text-sm text-muted-foreground">{token.service_name}</p>
                                            <p className="text-4xl font-bold tracking-tight">#{token.number}</p>
                                        </div>
                                        <Badge variant={token.status === 'called' ? 'default' : 'secondary'}>{statusLabel[token.status]}</Badge>
                                    </div>

                                    {token.status === 'called' ? (
                                        <p className="mt-3 font-medium text-primary">
                                            It is your turn. Please go to {token.service_location} now.
                                        </p>
                                    ) : (
                                        <p className="mt-3 text-sm">
                                            Position <span className="font-semibold">{token.position}</span> in line · about{' '}
                                            <span className="font-semibold">{minutes(token.estimated_wait ?? 0)}</span> wait
                                        </p>
                                    )}

                                    {token.purpose && <p className="mt-1 text-sm text-muted-foreground">Purpose: {token.purpose}</p>}

                                    {token.status === 'waiting' && (
                                        <Button size="sm" variant="outline" className="mt-4" onClick={() => cancel(token)}>
                                            Cancel token
                                        </Button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}

                    {pastTokens.length > 0 && (
                        <ul className="mt-3 flex flex-wrap gap-2 text-sm text-muted-foreground">
                            {pastTokens.map((token) => (
                                <li key={token.id} className="rounded-md border px-3 py-1">
                                    #{token.number} {token.service_name} · {statusLabel[token.status]}
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                {/* ===== Services ===== */}
                <section>
                    <h2 className="mb-3 text-lg font-semibold">Campus services</h2>

                    {services.length === 0 ? (
                        <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">No services have been added yet.</p>
                    ) : (
                        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                            {services.map((service) => {
                                const alreadyInLine = hasActiveFor(service.id);
                                const canTake = service.availability === 'open' && !alreadyInLine;

                                return (
                                    <div key={service.id} className="flex flex-col rounded-xl border bg-card p-5">
                                        <div className="flex items-start justify-between gap-3">
                                            <h3 className="text-lg font-semibold">{service.name}</h3>
                                            <Badge variant={service.availability === 'open' ? 'default' : 'outline'}>
                                                {availabilityLabel[service.availability]}
                                            </Badge>
                                        </div>

                                        <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                                            <MapPin className="size-4" /> {service.location}
                                        </p>
                                        <p className="flex items-center gap-1 text-sm text-muted-foreground">
                                            <Clock className="size-4" /> {service.opens_at} to {service.closes_at}
                                        </p>
                                        {service.description && <p className="mt-2 text-sm">{service.description}</p>}

                                        <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-muted p-3 text-center">
                                            <div>
                                                <p className="text-xs text-muted-foreground">Now serving</p>
                                                <p className="text-lg font-semibold">{service.now_serving ? `#${service.now_serving}` : '-'}</p>
                                            </div>
                                            <div>
                                                <p className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
                                                    <Users className="size-3" /> Waiting
                                                </p>
                                                <p className="text-lg font-semibold">{service.waiting_count}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-muted-foreground">Per student</p>
                                                <p className="text-lg font-semibold">{minutes(service.average_minutes)}</p>
                                            </div>
                                        </div>

                                        <div className="mt-auto pt-4">
                                            {alreadyInLine ? (
                                                <p className="text-sm text-muted-foreground">You are already in this line.</p>
                                            ) : service.availability === 'open' ? (
                                                <>
                                                    <p className="mb-2 text-sm">
                                                        If you join now: about <span className="font-semibold">{minutes(service.estimated_wait_for_new)}</span>
                                                    </p>
                                                    <Input
                                                        placeholder="Purpose (optional), e.g. Transcript"
                                                        maxLength={150}
                                                        value={purposes[service.id] ?? ''}
                                                        onChange={(event) => setPurposes((previous) => ({ ...previous, [service.id]: event.target.value }))}
                                                    />
                                                </>
                                            ) : (
                                                <p className="text-sm text-muted-foreground">
                                                    {service.availability === 'paused' ? 'Tokens are paused by the office.' : 'Tokens are available during opening hours.'}
                                                </p>
                                            )}

                                            <Button className="mt-3 w-full" disabled={!canTake || busyId === service.id} onClick={() => takeToken(service)}>
                                                <Ticket /> Get token
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>
            </div>
        </>
    );
}

QueueIndex.layout = {
    breadcrumbs: [{ title: 'Smart Campus Queue', href: '/queue' }],
};
