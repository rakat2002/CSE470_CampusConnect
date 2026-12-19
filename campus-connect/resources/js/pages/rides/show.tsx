import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, Calendar, Clock, Flag, Mail, Phone, Users } from 'lucide-react';
import { PageBanner, reportItem, StatusBadge } from '@/components/member4-ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface RideDetail {
    id: number;
    driver_id: number;
    driver_name: string | null;
    driver_department: string | null;
    driver_phone: string | null;
    driver_email: string | null;
    origin: string;
    destination: string;
    ride_date: string;
    ride_time: string;
    available_seats: number;
    cost_per_seat: number;
    notes: string | null;
    status: string;
}

interface SeatReqRow {
    id: number;
    seats_requested: number;
    message: string | null;
    status: string;
    created_at: string;
    passenger: { name: string | null; department: string | null; phone: string | null; email: string | null };
}

interface Props {
    ride: RideDetail;
    isDriver: boolean;
    canSeeDriverPhone: boolean;
    myRequest: { id: number; seats_requested: number; message: string | null; status: string } | null;
    requests: SeatReqRow[];
}

export default function RideShow({ ride, isDriver, canSeeDriverPhone, myRequest, requests }: Props) {
    const { errors } = usePage().props as unknown as { errors: Record<string, string> };
    const form = useForm({ seats_requested: 1, message: '' });

    function sendRequest(e: React.FormEvent) {
        e.preventDefault();
        form.post(`/rides/${ride.id}/seat-requests`, {
            preserveScroll: true,
            onSuccess: () => form.reset(),
        });
    }

    function rideAction(action: 'complete' | 'cancel') {
        const msg = action === 'cancel' ? 'Cancel this ride? All passengers will be notified.' : 'Mark this ride as completed?';
        if (!window.confirm(msg)) return;
        router.patch(`/rides/${ride.id}/${action}`, {}, { preserveScroll: true });
    }

    function reqAction(id: number, action: 'accept' | 'reject' | 'cancel') {
        if (!window.confirm(`${action[0].toUpperCase() + action.slice(1)} this seat request?`)) return;
        router.patch(`/seat-requests/${id}/${action}`, {}, { preserveScroll: true });
    }

    const hasActive = myRequest && (myRequest.status === 'pending' || myRequest.status === 'accepted');

    return (
        <>
            <Head title={`${ride.origin} → ${ride.destination}`} />

            <div className="flex flex-col gap-6 p-6">
                <Link href="/rides" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
                    <ArrowLeft className="size-4" /> Back to Carpool
                </Link>

                <PageBanner title={`${ride.origin} → ${ride.destination}`} subtitle={`Offered by ${ride.driver_name} (${ride.driver_department})`}>
                    <StatusBadge status={ride.status} />
                </PageBanner>

                {(errors.ride || errors.report) && (
                    <div className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
                        {errors.ride ?? errors.report}
                    </div>
                )}

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="space-y-4 rounded-xl border bg-card p-6 lg:col-span-2">
                        <div className="flex flex-wrap gap-6 text-sm">
                            <span className="flex items-center gap-2"><Calendar className="size-4 text-brand" /> {ride.ride_date}</span>
                            <span className="flex items-center gap-2"><Clock className="size-4 text-brand" /> {ride.ride_time}</span>
                            <span className="flex items-center gap-2"><Users className="size-4 text-brand" /> {ride.available_seats} seat(s) left</span>
                        </div>
                        <p className="text-lg font-semibold text-brand">
                            {ride.cost_per_seat === 0 ? 'Free ride' : `৳${ride.cost_per_seat} per seat`}
                            <span className="ml-2 text-xs font-normal text-muted-foreground">Cost sharing only — paid offline.</span>
                        </p>
                        {ride.notes && (
                            <div>
                                <h3 className="text-sm font-semibold">Notes</h3>
                                <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{ride.notes}</p>
                            </div>
                        )}

                        <div className="border-t pt-4">
                            <h3 className="text-sm font-semibold">Driver Contact</h3>
                            {canSeeDriverPhone ? (
                                <div className="mt-2 space-y-1 text-sm">
                                    {ride.driver_phone && <p className="flex items-center gap-2"><Phone className="size-4 text-brand" /> {ride.driver_phone}</p>}
                                    {ride.driver_email && <p className="flex items-center gap-2"><Mail className="size-4 text-brand" /> {ride.driver_email}</p>}
                                    {!ride.driver_phone && !ride.driver_email && <p className="text-muted-foreground">No contact saved.</p>}
                                </div>
                            ) : (
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Phone and email are revealed only after the driver accepts your seat request.
                                </p>
                            )}
                        </div>

                        {isDriver && (ride.status === 'open' || ride.status === 'full') && (
                            <div className="flex flex-wrap gap-2 border-t pt-4">
                                <Button size="sm" onClick={() => rideAction('complete')}>Mark Completed</Button>
                                <Button size="sm" variant="destructive" onClick={() => rideAction('cancel')}>Cancel Ride</Button>
                            </div>
                        )}

                        {!isDriver && (
                            <div className="border-t pt-4">
                                <Button type="button" variant="outline" size="sm" onClick={() => reportItem('ride', ride.id)}>
                                    <Flag /> Report Unsafe Ride
                                </Button>
                            </div>
                        )}
                    </div>

                    <div className="space-y-4 rounded-xl border bg-card p-6">
                        {isDriver ? (
                            <>
                                <h2 className="text-lg font-semibold">Seat Requests ({requests.length})</h2>
                                {requests.length === 0 ? (
                                    <p className="text-sm text-muted-foreground">No seat requests yet.</p>
                                ) : (
                                    <div className="space-y-3">
                                        {requests.map((r) => (
                                            <div key={r.id} className="space-y-2 rounded-lg border p-3 text-sm">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="font-semibold">{r.passenger.name} ({r.seats_requested} seat{r.seats_requested > 1 ? 's' : ''})</span>
                                                    <StatusBadge status={r.status} />
                                                </div>
                                                {r.message && <p className="text-xs text-muted-foreground">{r.message}</p>}
                                                {r.status === 'accepted' && (
                                                    <p className="text-xs font-medium text-brand">
                                                        {[r.passenger.phone, r.passenger.email].filter(Boolean).join(' · ') || 'No phone saved'}
                                                    </p>
                                                )}
                                                {r.status === 'pending' && ride.status === 'open' && (
                                                    <div className="flex gap-2">
                                                        <Button size="sm" onClick={() => reqAction(r.id, 'accept')}>Accept</Button>
                                                        <Button size="sm" variant="destructive" onClick={() => reqAction(r.id, 'reject')}>Reject</Button>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </>
                        ) : (
                            <>
                                <h2 className="text-lg font-semibold">Request a Seat</h2>
                                {myRequest && (
                                    <div className="space-y-2 rounded-lg border bg-muted/40 p-3 text-sm">
                                        <div className="flex items-center justify-between gap-2">
                                            <span>{myRequest.seats_requested} seat(s) requested</span>
                                            <StatusBadge status={myRequest.status} />
                                        </div>
                                        {myRequest.message && <p className="text-xs text-muted-foreground">{myRequest.message}</p>}
                                        {hasActive && (
                                            <Button size="sm" variant="outline" onClick={() => reqAction(myRequest.id, 'cancel')}>
                                                Cancel My Seat
                                            </Button>
                                        )}
                                    </div>
                                )}

                                {!hasActive && ride.status === 'open' && (
                                    <form onSubmit={sendRequest} className="space-y-3">
                                        <div>
                                            <Label htmlFor="seats_requested">Seats Needed</Label>
                                            <Input
                                                id="seats_requested"
                                                type="number"
                                                min={1}
                                                max={Math.max(1, ride.available_seats)}
                                                value={form.data.seats_requested}
                                                onChange={(e) => form.setData('seats_requested', Number(e.target.value))}
                                            />
                                            {form.errors.seats_requested && <p className="text-xs text-destructive">{form.errors.seats_requested}</p>}
                                        </div>
                                        <div>
                                            <Label htmlFor="message">Pickup Note (optional)</Label>
                                            <textarea
                                                id="message"
                                                rows={3}
                                                value={form.data.message}
                                                onChange={(e) => form.setData('message', e.target.value)}
                                                className="mt-1 w-full rounded-md border bg-background p-2 text-sm"
                                                placeholder="Where should we meet?"
                                            />
                                        </div>
                                        <Button type="submit" disabled={form.processing} className="w-full">Send Seat Request</Button>
                                    </form>
                                )}

                                {!hasActive && ride.status !== 'open' && (
                                    <p className="text-sm text-muted-foreground">This ride is {ride.status} and not accepting new requests.</p>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
