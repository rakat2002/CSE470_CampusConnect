import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Mail, Phone } from 'lucide-react';
import { useState } from 'react';
import { PageBanner, StatusBadge } from '@/components/member4-ui';
import { Button } from '@/components/ui/button';

interface OfferedRide {
    id: number;
    origin: string;
    destination: string;
    ride_date: string;
    ride_time: string;
    available_seats: number;
    cost_per_seat: number;
    status: string;
    seat_requests: {
        id: number;
        seats_requested: number;
        message: string | null;
        status: string;
        passenger: { name: string | null; department: string | null; phone: string | null };
    }[];
}

interface RequestedRide {
    id: number;
    ride_id: number;
    seats_requested: number;
    message: string | null;
    status: string;
    ride: {
        origin: string;
        destination: string;
        ride_date: string;
        ride_time: string;
        cost_per_seat: number;
        status: string;
        driver_name: string | null;
        driver_phone: string | null;
        driver_email: string | null;
    } | null;
}

export default function MyRidesPage({ offered, requested }: { offered: OfferedRide[]; requested: RequestedRide[] }) {
    const [tab, setTab] = useState<'offered' | 'requested'>('offered');

    function rideAction(id: number, action: 'complete' | 'cancel') {
        const msg = action === 'cancel' ? 'Cancel this ride and notify passengers?' : 'Mark this ride as completed?';
        if (!window.confirm(msg)) return;
        router.patch(`/rides/${id}/${action}`, {}, { preserveScroll: true });
    }

    function reqAction(id: number, action: 'accept' | 'reject' | 'cancel') {
        if (!window.confirm(`${action[0].toUpperCase() + action.slice(1)} this request?`)) return;
        router.patch(`/seat-requests/${id}/${action}`, {}, { preserveScroll: true });
    }

    return (
        <>
            <Head title="My Rides & History" />

            <div className="flex flex-col gap-6 p-6">
                <Link href="/rides" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
                    <ArrowLeft className="size-4" /> Back to Carpool
                </Link>

                <PageBanner title="My Rides & History" subtitle="Manage rides you offered, accept or reject passengers, and view your seat requests." />

                <div className="flex gap-2 border-b">
                    <button
                        type="button"
                        onClick={() => setTab('offered')}
                        className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${tab === 'offered' ? 'border-brand text-brand' : 'border-transparent text-muted-foreground'}`}
                    >
                        My Offered Rides ({offered.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab('requested')}
                        className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${tab === 'requested' ? 'border-brand text-brand' : 'border-transparent text-muted-foreground'}`}
                    >
                        My Seat Requests & History ({requested.length})
                    </button>
                </div>

                {tab === 'offered' && (
                    <div className="space-y-4">
                        {offered.length === 0 ? (
                            <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">You have not offered any rides yet.</p>
                        ) : (
                            offered.map((ride) => (
                                <div key={ride.id} className="space-y-3 rounded-xl border bg-card p-5">
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div>
                                            <Link href={`/rides/${ride.id}`} className="font-semibold hover:underline">
                                                {ride.origin} → {ride.destination}
                                            </Link>
                                            <p className="text-xs text-muted-foreground">
                                                {ride.ride_date} at {ride.ride_time} · {ride.available_seats} seat(s) left · ৳{ride.cost_per_seat}/seat
                                            </p>
                                        </div>
                                        <StatusBadge status={ride.status} />
                                    </div>

                                    {ride.seat_requests.length > 0 && (
                                        <div className="space-y-2 border-t pt-3">
                                            {ride.seat_requests.map((sr) => (
                                                <div key={sr.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/40 p-2 text-sm">
                                                    <div>
                                                        <span className="font-medium">{sr.passenger.name}</span> ({sr.seats_requested} seat{sr.seats_requested > 1 ? 's' : ''})
                                                        {sr.status === 'accepted' && sr.passenger.phone && (
                                                            <span className="ml-2 text-xs text-brand">· {sr.passenger.phone}</span>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <StatusBadge status={sr.status} />
                                                        {sr.status === 'pending' && ride.status === 'open' && (
                                                            <>
                                                                <Button size="sm" onClick={() => reqAction(sr.id, 'accept')}>Accept</Button>
                                                                <Button size="sm" variant="destructive" onClick={() => reqAction(sr.id, 'reject')}>Reject</Button>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {(ride.status === 'open' || ride.status === 'full') && (
                                        <div className="flex gap-2">
                                            <Button size="sm" onClick={() => rideAction(ride.id, 'complete')}>Mark Completed</Button>
                                            <Button size="sm" variant="destructive" onClick={() => rideAction(ride.id, 'cancel')}>Cancel Ride</Button>
                                        </div>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                )}

                {tab === 'requested' && (
                    <div className="space-y-4">
                        {requested.length === 0 ? (
                            <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">You have not requested any seats yet.</p>
                        ) : (
                            requested.map((req) => (
                                <div key={req.id} className="space-y-2 rounded-xl border bg-card p-5">
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div>
                                            <Link href={`/rides/${req.ride_id}`} className="font-semibold hover:underline">
                                                {req.ride ? `${req.ride.origin} → ${req.ride.destination}` : 'Ride removed'}
                                            </Link>
                                            {req.ride && (
                                                <p className="text-xs text-muted-foreground">
                                                    {req.ride.ride_date} at {req.ride.ride_time} · Driver: {req.ride.driver_name} · {req.seats_requested} seat(s)
                                                </p>
                                            )}
                                        </div>
                                        <StatusBadge status={req.status} />
                                    </div>

                                    {req.status === 'accepted' && req.ride && (
                                        <div className="flex flex-wrap gap-4 rounded-md bg-brand-soft p-3 text-sm">
                                            {req.ride.driver_phone && <span className="flex items-center gap-1"><Phone className="size-4 text-brand" /> {req.ride.driver_phone}</span>}
                                            {req.ride.driver_email && <span className="flex items-center gap-1"><Mail className="size-4 text-brand" /> {req.ride.driver_email}</span>}
                                        </div>
                                    )}

                                    {(req.status === 'pending' || req.status === 'accepted') && (
                                        <Button size="sm" variant="outline" onClick={() => reqAction(req.id, 'cancel')}>
                                            Cancel Seat Request
                                        </Button>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>
        </>
    );
}
