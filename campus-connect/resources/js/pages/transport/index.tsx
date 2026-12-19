import { Head, router, useForm } from '@inertiajs/react';
import { AlertTriangle, Bookmark, Bus, Clock, Flag, Plus, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { PageBanner, reportItem, StatusBadge } from '@/components/member4-ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Stop {
    id: number;
    stop_name: string;
    stop_order: number;
    arrival_time: string;
}

interface Notice {
    id: number;
    notice_type: 'delay' | 'cancellation' | 'route_change';
    message: string;
    created_at: string;
}

interface TransportRouteItem {
    id: number;
    route_name: string;
    day_type: string;
    direction: string;
    is_saved: boolean;
    stops: Stop[];
    notices: Notice[];
}

interface NextBusRow {
    stop_id: number;
    stop_name: string;
    arrival_time: string;
    route_id: number;
    route_name: string | null;
    day_type: string | null;
    direction: string | null;
}

interface Props {
    routes: TransportRouteItem[];
    globalNotices: Notice[];
    nextBuses: NextBusRow[];
    dayTypes: string[];
    directions: string[];
    allStops: string[];
    filters: {
        search?: string;
        day_type?: string;
        direction?: string;
        saved?: string;
        stop?: string;
        after_time?: string;
    };
    isAdmin: boolean;
}

const noticeLabel: Record<string, string> = {
    delay: 'Delay',
    cancellation: 'Cancellation',
    route_change: 'Route Change',
};

export default function TransportIndex({
    routes,
    globalNotices,
    nextBuses,
    dayTypes,
    directions,
    allStops,
    filters,
    isAdmin,
}: Props) {
    const [tab, setTab] = useState<'routes' | 'saved' | 'admin'>(filters.saved === '1' ? 'saved' : 'routes');
    const [search, setSearch] = useState(filters.search ?? '');
    const [dayType, setDayType] = useState(filters.day_type ?? '');
    const [direction, setDirection] = useState(filters.direction ?? '');
    const [stop, setStop] = useState(filters.stop ?? '');
    const [afterTime, setAfterTime] = useState(filters.after_time ?? '07:00');

    const routeForm = useForm({ route_name: '', day_type: 'Weekday', direction: 'To Campus' });
    const stopForm = useForm({ transport_route_id: routes[0]?.id ?? 0, stop_name: '', stop_order: 1, arrival_time: '08:00' });
    const noticeForm = useForm({ transport_route_id: '', notice_type: 'delay', message: '' });

    function applyFilters(e?: React.FormEvent, savedOnly = tab === 'saved') {
        e?.preventDefault();
        router.get(
            '/transport',
            {
                search: search || undefined,
                day_type: dayType || undefined,
                direction: direction || undefined,
                saved: savedOnly ? '1' : undefined,
                stop: stop || undefined,
                after_time: stop ? afterTime || undefined : undefined,
            },
            { preserveState: true, replace: true },
        );
    }

    function switchTab(next: 'routes' | 'saved' | 'admin') {
        setTab(next);
        if (next === 'saved') {
            applyFilters(undefined, true);
        } else if (next === 'routes' && filters.saved === '1') {
            applyFilters(undefined, false);
        }
    }

    function findNextBus(e: React.FormEvent) {
        e.preventDefault();
        applyFilters(undefined, false);
    }

    function toggleSave(routeId: number) {
        router.post(`/transport/${routeId}/favorite`, {}, { preserveScroll: true });
    }

    function createRoute(e: React.FormEvent) {
        e.preventDefault();
        routeForm.post('/admin/transport/routes', {
            preserveScroll: true,
            onSuccess: () => routeForm.reset('route_name'),
        });
    }

    function addStop(e: React.FormEvent) {
        e.preventDefault();
        if (!stopForm.data.transport_route_id) return;
        stopForm.post(`/admin/transport/routes/${stopForm.data.transport_route_id}/stops`, {
            preserveScroll: true,
            onSuccess: () => stopForm.reset('stop_name'),
        });
    }

    function postNotice(e: React.FormEvent) {
        e.preventDefault();
        noticeForm.post('/admin/transport/notices', {
            preserveScroll: true,
            onSuccess: () => noticeForm.reset('message'),
        });
    }

    return (
        <>
            <Head title="Transport Schedule" />

            <div className="flex flex-col gap-6 p-6">
                <PageBanner
                    title="University Transport Schedule"
                    subtitle="Check official bus routes, ordered stops, find the next bus, and receive service notices on saved routes."
                />

                {globalNotices.length > 0 && (
                    <div className="space-y-2">
                        {globalNotices.map((n) => (
                            <div key={n.id} className="flex items-start justify-between gap-3 rounded-lg border border-gold bg-gold/15 p-3 text-sm">
                                <div className="flex items-start gap-2">
                                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-brand" />
                                    <div>
                                        <span className="font-semibold">{noticeLabel[n.notice_type] ?? n.notice_type}:</span> {n.message}
                                    </div>
                                </div>
                                {isAdmin && (
                                    <Button size="sm" variant="ghost" onClick={() => router.delete(`/admin/transport/notices/${n.id}`, { preserveScroll: true })}>
                                        <Trash2 className="size-4 text-destructive" />
                                    </Button>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                {/* Next Bus Finder */}
                <form onSubmit={findNextBus} className="rounded-xl border bg-card p-5 shadow-sm">
                    <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
                        <Clock className="size-4 text-brand" /> Find Next Bus at a Stop
                    </h2>
                    <div className="grid gap-3 md:grid-cols-4">
                        <div className="md:col-span-2">
                            <Input
                                list="stop-suggestions"
                                value={stop}
                                onChange={(e) => setStop(e.target.value)}
                                placeholder="Choose or type stop name (e.g. Uttara, Farmgate)..."
                            />
                            <datalist id="stop-suggestions">
                                {allStops.map((s) => (
                                    <option key={s} value={s} />
                                ))}
                            </datalist>
                        </div>
                        <Input type="time" value={afterTime} onChange={(e) => setAfterTime(e.target.value)} />
                        <Button type="submit">
                            <Bus /> Find Next Bus
                        </Button>
                    </div>

                    {filters.stop && (
                        <div className="mt-4">
                            {nextBuses.length === 0 ? (
                                <p className="text-sm text-muted-foreground">No buses found at "{filters.stop}" after {filters.after_time || 'now'}.</p>
                            ) : (
                                <div className="grid gap-2 md:grid-cols-2">
                                    {nextBuses.map((nb) => (
                                        <div key={nb.stop_id} className="flex items-center justify-between rounded-lg border bg-brand-soft p-3 text-sm">
                                            <div>
                                                <p className="font-semibold">{nb.route_name}</p>
                                                <p className="text-xs text-muted-foreground">
                                                    {nb.stop_name} · {nb.day_type} · {nb.direction}
                                                </p>
                                            </div>
                                            <span className="rounded-full bg-brand px-3 py-1 text-xs font-bold text-brand-foreground">
                                                {nb.arrival_time}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </form>

                {/* Tabs */}
                <div className="flex gap-2 border-b">
                    <button
                        type="button"
                        onClick={() => switchTab('routes')}
                        className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${tab === 'routes' ? 'border-brand text-brand' : 'border-transparent text-muted-foreground'}`}
                    >
                        All Routes ({routes.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => switchTab('saved')}
                        className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${tab === 'saved' ? 'border-brand text-brand' : 'border-transparent text-muted-foreground'}`}
                    >
                        Saved Routes
                    </button>
                    {isAdmin && (
                        <button
                            type="button"
                            onClick={() => switchTab('admin')}
                            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${tab === 'admin' ? 'border-brand text-brand' : 'border-transparent text-muted-foreground'}`}
                        >
                            Manage Routes & Notices (Admin)
                        </button>
                    )}
                </div>

                {tab !== 'admin' && (
                    <>
                        <form onSubmit={(e) => applyFilters(e, tab === 'saved')} className="grid gap-3 rounded-xl border bg-card p-4 md:grid-cols-5">
                            <div className="md:col-span-2">
                                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search route or stop..." />
                            </div>
                            <select value={dayType} onChange={(e) => setDayType(e.target.value)} className="h-9 rounded-md border bg-background px-3 text-sm">
                                <option value="">All day types</option>
                                {dayTypes.map((d) => <option key={d} value={d}>{d}</option>)}
                            </select>
                            <select value={direction} onChange={(e) => setDirection(e.target.value)} className="h-9 rounded-md border bg-background px-3 text-sm">
                                <option value="">All directions</option>
                                {directions.map((d) => <option key={d} value={d}>{d}</option>)}
                            </select>
                            <Button type="submit"><Search /> Filter</Button>
                        </form>

                        {routes.length === 0 ? (
                            <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
                                {tab === 'saved' ? 'You have not saved any favorite routes yet.' : 'No bus routes found.'}
                            </div>
                        ) : (
                            <div className="grid gap-4 md:grid-cols-2">
                                {routes.map((route) => (
                                    <div key={route.id} className="space-y-3 rounded-xl border bg-card p-5 shadow-sm">
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <h2 className="text-lg font-semibold">{route.route_name}</h2>
                                                <p className="text-xs text-muted-foreground">{route.day_type} · {route.direction}</p>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <Button size="sm" variant={route.is_saved ? 'default' : 'outline'} onClick={() => toggleSave(route.id)}>
                                                    <Bookmark className={route.is_saved ? 'fill-current' : ''} />
                                                    {route.is_saved ? 'Saved' : 'Save'}
                                                </Button>
                                                <Button size="sm" variant="ghost" onClick={() => reportItem('transport_route', route.id)} title="Report wrong info">
                                                    <Flag className="size-4" />
                                                </Button>
                                            </div>
                                        </div>

                                        {route.notices.length > 0 && (
                                            <div className="space-y-1">
                                                {route.notices.map((n) => (
                                                    <div key={n.id} className="flex items-start justify-between gap-2 rounded-md border border-gold bg-gold/15 p-2 text-xs">
                                                        <div>
                                                            <StatusBadge status="pending" label={noticeLabel[n.notice_type] ?? n.notice_type} />
                                                            <span className="ml-2">{n.message}</span>
                                                        </div>
                                                        {isAdmin && (
                                                            <button type="button" onClick={() => router.delete(`/admin/transport/notices/${n.id}`, { preserveScroll: true })}>
                                                                <Trash2 className="size-3.5 text-destructive" />
                                                            </button>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        <ul className="divide-y rounded-lg border">
                                            {route.stops.length === 0 ? (
                                                <li className="p-3 text-xs text-muted-foreground">No stops added yet.</li>
                                            ) : (
                                                route.stops.map((s) => (
                                                    <li key={s.id} className="flex items-center justify-between px-3 py-2 text-sm">
                                                        <span>
                                                            <span className="mr-2 font-mono text-xs text-muted-foreground">#{s.stop_order}</span>
                                                            {s.stop_name}
                                                        </span>
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-mono text-xs font-semibold text-brand">{s.arrival_time}</span>
                                                            {isAdmin && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => router.delete(`/admin/transport/stops/${s.id}`, { preserveScroll: true })}
                                                                    aria-label="Remove stop"
                                                                >
                                                                    <Trash2 className="size-3.5 text-destructive" />
                                                                </button>
                                                            )}
                                                        </div>
                                                    </li>
                                                ))
                                            )}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                        )}
                    </>
                )}

                {tab === 'admin' && isAdmin && (
                    <div className="grid gap-6 lg:grid-cols-2">
                        <form onSubmit={createRoute} className="space-y-3 rounded-xl border bg-card p-5">
                            <h3 className="font-semibold">Add New Bus Route</h3>
                            <div>
                                <Label htmlFor="route_name">Route Name *</Label>
                                <Input id="route_name" value={routeForm.data.route_name} onChange={(e) => routeForm.setData('route_name', e.target.value)} placeholder="e.g. Route 3 - Mirpur" />
                                {routeForm.errors.route_name && <p className="text-xs text-destructive">{routeForm.errors.route_name}</p>}
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <Label htmlFor="day_type">Day Type</Label>
                                    <Input id="day_type" value={routeForm.data.day_type} onChange={(e) => routeForm.setData('day_type', e.target.value)} />
                                </div>
                                <div>
                                    <Label htmlFor="direction">Direction</Label>
                                    <Input id="direction" value={routeForm.data.direction} onChange={(e) => routeForm.setData('direction', e.target.value)} />
                                </div>
                            </div>
                            <Button type="submit" disabled={routeForm.processing}><Plus /> Create Route</Button>
                        </form>

                        <form onSubmit={addStop} className="space-y-3 rounded-xl border bg-card p-5">
                            <h3 className="font-semibold">Add Ordered Stop</h3>
                            <div>
                                <Label htmlFor="stop_route">Route *</Label>
                                <select
                                    id="stop_route"
                                    value={stopForm.data.transport_route_id}
                                    onChange={(e) => stopForm.setData('transport_route_id', Number(e.target.value))}
                                    className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm"
                                >
                                    {routes.map((r) => <option key={r.id} value={r.id}>{r.route_name} ({r.direction})</option>)}
                                </select>
                            </div>
                            <div className="grid grid-cols-3 gap-3">
                                <Input value={stopForm.data.stop_name} onChange={(e) => stopForm.setData('stop_name', e.target.value)} placeholder="Stop name" />
                                <Input type="number" min={1} value={stopForm.data.stop_order} onChange={(e) => stopForm.setData('stop_order', Number(e.target.value))} placeholder="Order" />
                                <Input type="time" value={stopForm.data.arrival_time} onChange={(e) => stopForm.setData('arrival_time', e.target.value)} />
                            </div>
                            <Button type="submit" disabled={stopForm.processing}><Plus /> Add Stop</Button>
                        </form>

                        <form onSubmit={postNotice} className="space-y-3 rounded-xl border bg-card p-5 lg:col-span-2">
                            <h3 className="font-semibold">Post Service Notice (notifies students who saved the route)</h3>
                            <div className="grid gap-3 md:grid-cols-3">
                                <select
                                    value={noticeForm.data.transport_route_id}
                                    onChange={(e) => noticeForm.setData('transport_route_id', e.target.value)}
                                    className="h-9 rounded-md border bg-background px-3 text-sm"
                                >
                                    <option value="">All Routes (General Notice)</option>
                                    {routes.map((r) => <option key={r.id} value={r.id}>{r.route_name}</option>)}
                                </select>
                                <select
                                    value={noticeForm.data.notice_type}
                                    onChange={(e) => noticeForm.setData('notice_type', e.target.value)}
                                    className="h-9 rounded-md border bg-background px-3 text-sm"
                                >
                                    <option value="delay">Delay</option>
                                    <option value="cancellation">Cancellation</option>
                                    <option value="route_change">Temporary Route Change</option>
                                </select>
                                <Input
                                    value={noticeForm.data.message}
                                    onChange={(e) => noticeForm.setData('message', e.target.value)}
                                    placeholder="e.g. Delayed by 20 mins due to rain."
                                />
                            </div>
                            {noticeForm.errors.message && <p className="text-xs text-destructive">{noticeForm.errors.message}</p>}
                            <Button type="submit" disabled={noticeForm.processing}>Publish Notice</Button>
                        </form>
                    </div>
                )}
            </div>
        </>
    );
}
