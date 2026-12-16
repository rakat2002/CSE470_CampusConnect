import { Head, router, usePoll } from '@inertiajs/react';
import { Clock, MapPin, Ticket, Users } from 'lucide-react';
import { useState } from 'react';
import { AvailabilityBadge, minutes, QueueError, QueueHeader, TokenBadge, tokenLabel } from '@/components/queue-ui';
import type { Availability, TokenStatus } from '@/components/queue-ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface Service {
    id: number;
    name: string;
    location: string;
    description: string | null;
    opens_at: string;
    closes_at: string;
    availability: Availability;
    waiting_count: number;
    now_serving: number | null;
    average_minutes: number;
    estimated_wait_for_new: number;
}

interface MyToken {
    id: number;
    number: number;
    status: TokenStatus;
    purpose: string | null;
    service_id: number;
    service_name: string;
    service_location: string;
    position: number | null;
    estimated_wait: number | null;
}

interface HistoryToken {
    id: number;
    date: string;
    number: number;
    status: TokenStatus;
    purpose: string | null;
    service_name: string;
}

interface Props {
    view: 'services' | 'history';
    services: Service[];
    myTokens: MyToken[];
    history: HistoryToken[];
    isAdmin: boolean;
}

export default function QueueIndex({ view, services, myTokens, history, isAdmin }: Props) {
    return (
        <>
            <Head title="Smart Campus Queue" />

            <div className="flex flex-col gap-6 p-6">
                <QueueHeader active={view} isAdmin={isAdmin} />
                <QueueError />

                {view === 'history' ? <HistoryTab history={history} /> : <ServicesTab services={services} myTokens={myTokens} />}
            </div>
        </>
    );
}

// ===== Tab 1: services and today's tokens =====

function ServicesTab({ services, myTokens }: { services: Service[]; myTokens: MyToken[] }) {
    const [purposes, setPurposes] = useState<Record<number, string>>({});
    const [busyId, setBusyId] = useState<number | null>(null);

    // Refresh positions and waiting times every 15 seconds
    usePoll(15000, { only: ['services', 'myTokens'] });

    const activeTokens = myTokens.filter((token) => token.status === 'waiting' || token.status === 'called');
    const finishedToday = myTokens.filter((token) => token.status !== 'waiting' && token.status !== 'called');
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
        if (!window.confirm(`Cancel token ${tokenLabel(token.number)} for ${token.service_name}?`)) return;

        router.patch(`/queue-tokens/${token.id}/cancel`, {}, { preserveScroll: true });
    }

    return (
        <>
            {/* ===== My tokens today ===== */}
            <section className="grid gap-3">
                <h2 className="text-lg font-semibold">My tokens today</h2>

                {activeTokens.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">You have no active token. Choose a service below to join its line.</p>
                ) : (
                    <div className="grid gap-4 md:grid-cols-2">
                        {activeTokens.map((token) => (
                            <article key={token.id} className={`rounded-xl border bg-card p-5 shadow-sm ${token.status === 'called' ? 'border-2 border-gold' : ''}`}>
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="text-sm text-muted-foreground">{token.service_name}</p>
                                        <p className="text-5xl font-bold tracking-tight text-brand">{tokenLabel(token.number)}</p>
                                    </div>
                                    <TokenBadge status={token.status} />
                                </div>

                                {token.status === 'called' ? (
                                    <p className="mt-3 font-semibold">It is your turn. Please go to {token.service_location} now.</p>
                                ) : (
                                    <div className="mt-3">
                                        <p className="text-sm">
                                            <span className="font-semibold">{token.position}</span> in line · estimated wait about <span className="font-semibold">{minutes(token.estimated_wait ?? 0)}</span>
                                        </p>
                                       
                                    </div>
                                )}

                                {token.purpose && <p className="mt-1 text-sm text-muted-foreground">Purpose: {token.purpose}</p>}

                                {token.status === 'waiting' && (
                                    <Button size="sm" variant="destructive" className="mt-4" onClick={() => cancel(token)}>
                                        Cancel token
                                    </Button>
                                )}
                            </article>
                        ))}
                    </div>
                )}

                {finishedToday.length > 0 && (
                    <div className="flex flex-wrap gap-2 text-sm">
                        {finishedToday.map((token) => (
                            <span key={token.id} className="flex items-center gap-2 rounded-md border px-3 py-1">
                                {tokenLabel(token.number)} {token.service_name} <TokenBadge status={token.status} />
                            </span>
                        ))}
                    </div>
                )}
            </section>

            {/* ===== Services ===== */}
            <section className="grid gap-3">
                <h2 className="text-lg font-semibold">Campus services</h2>

                {services.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">No services have been added yet.</p>
                ) : (
                    <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                        {services.map((service) => {
                            const alreadyInLine = hasActiveFor(service.id);
                            const canTake = service.availability === 'open' && !alreadyInLine;

                            return (
                                <article key={service.id} className="flex flex-col rounded-xl border bg-card p-5 shadow-sm">
                                    <div className="flex items-start justify-between gap-3">
                                        <h3 className="text-lg font-semibold">{service.name}</h3>
                                        <AvailabilityBadge availability={service.availability} />
                                    </div>

                                    <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                                        <MapPin className="size-4 text-brand" /> {service.location}
                                    </p>
                                    <p className="flex items-center gap-1 text-sm text-muted-foreground">
                                        <Clock className="size-4 text-brand" /> {service.opens_at} to {service.closes_at}
                                    </p>
                                    {service.description && <p className="mt-2 text-sm">{service.description}</p>}

                                    <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-brand-soft p-3 text-center">
                                        <div>
                                            <p className="text-xs text-muted-foreground">Now serving</p>
                                            <p className="text-lg font-semibold text-brand">{service.now_serving ? tokenLabel(service.now_serving) : '-'}</p>
                                        </div>
                                        <div>
                                            <p className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
                                                <Users className="size-3" /> Waiting
                                            </p>
                                            <p className="text-lg font-semibold text-brand">{service.waiting_count}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-muted-foreground">Per student</p>
                                            <p className="text-lg font-semibold text-brand">{minutes(service.average_minutes)}</p>
                                        </div>
                                    </div>

                                    <div className="mt-auto pt-4">
                                        {alreadyInLine ? (
                                            <p className="text-sm text-muted-foreground">You are already in this line.</p>
                                        ) : service.availability === 'open' ? (
                                            <>
                                                <p className="mb-2 text-sm">
                                                    If you join now: estimated wait about <span className="font-semibold">{minutes(service.estimated_wait_for_new)}</span>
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
                                                {service.availability === 'paused' ? 'Tokens are paused by the office for now.' : `Tokens are available from ${service.opens_at} to ${service.closes_at}.`}
                                            </p>
                                        )}

                                        <Button className="mt-3 w-full bg-brand text-brand-foreground hover:bg-brand/90" disabled={!canTake || busyId === service.id} onClick={() => takeToken(service)}>
                                            <Ticket /> Get token
                                        </Button>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>
        </>
    );
}

// ===== Tab 2: token history =====

function HistoryTab({ history }: { history: HistoryToken[] }) {
    if (history.length === 0) {
        return <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">No finished tokens yet. Your served, missed, cancelled and expired tokens will appear here.</p>;
    }

    return (
        <section className="overflow-x-auto rounded-xl border bg-card shadow-sm">
            <table className="w-full text-left text-sm">
                <thead className="border-b bg-brand-soft text-brand">
                    <tr>
                        <th className="px-4 py-3 font-semibold">Date</th>
                        <th className="px-4 py-3 font-semibold">Token</th>
                        <th className="px-4 py-3 font-semibold">Service</th>
                        <th className="px-4 py-3 font-semibold">Purpose</th>
                        <th className="px-4 py-3 font-semibold">Result</th>
                    </tr>
                </thead>
                <tbody>
                    {history.map((token) => (
                        <tr key={token.id} className="border-b last:border-0">
                            <td className="px-4 py-3">{new Date(token.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                            <td className="px-4 py-3 font-semibold">{tokenLabel(token.number)}</td>
                            <td className="px-4 py-3">{token.service_name}</td>
                            <td className="px-4 py-3 text-muted-foreground">{token.purpose ?? '-'}</td>
                            <td className="px-4 py-3">
                                <TokenBadge status={token.status} />
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </section>
    );
}

QueueIndex.layout = {
    breadcrumbs: [{ title: 'Smart Campus Queue', href: '/queue' }],
};
