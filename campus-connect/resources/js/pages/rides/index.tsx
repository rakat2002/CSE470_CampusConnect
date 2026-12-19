import { Head, Link, router, useForm } from '@inertiajs/react';
import { Calendar, Car, Clock, Plus, Search, Users } from 'lucide-react';
import { useState } from 'react';
import { PageBanner, StatusBadge } from '@/components/member4-ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface RideCard {
    id: number;
    driver_id: number;
    driver_name: string | null;
    driver_department: string | null;
    origin: string;
    destination: string;
    ride_date: string;
    ride_time: string;
    available_seats: number;
    cost_per_seat: number;
    status: string;
}

interface Props {
    rides: {
        data: RideCard[];
        links: { url: string | null; label: string; active: boolean }[];
    };
    filters: {
        route?: string;
        date?: string;
        time?: string;
        min_seats?: string;
        max_cost?: string;
    };
}

export default function RidesIndex({ rides, filters }: Props) {
    const [showForm, setShowForm] = useState(false);
    const [route, setRoute] = useState(filters.route ?? '');
    const [date, setDate] = useState(filters.date ?? '');
    const [time, setTime] = useState(filters.time ?? '');
    const [minSeats, setMinSeats] = useState(filters.min_seats ?? '');
    const [maxCost, setMaxCost] = useState(filters.max_cost ?? '');

    const form = useForm({
        origin: '',
        destination: '',
        ride_date: '',
        ride_time: '08:00',
        available_seats: 3,
        cost_per_seat: 100,
        notes: '',
        repeat_until: '',
    });

    function applyFilters(e?: React.FormEvent) {
        e?.preventDefault();
        router.get(
            '/rides',
            {
                route: route || undefined,
                date: date || undefined,
                time: time || undefined,
                min_seats: minSeats || undefined,
                max_cost: maxCost || undefined,
            },
            { preserveState: true, replace: true },
        );
    }

    function clearFilters() {
        setRoute('');
        setDate('');
        setTime('');
        setMinSeats('');
        setMaxCost('');
        router.get('/rides', {}, { preserveState: true, replace: true });
    }

    function submitOffer(e: React.FormEvent) {
        e.preventDefault();
        form.post('/rides', {
            onSuccess: () => {
                form.reset();
                setShowForm(false);
            },
        });
    }

    return (
        <>
            <Head title="Carpool & Ride Sharing" />

            <div className="flex flex-col gap-6 p-6">
                <PageBanner
                    title="Carpool & Ride Sharing"
                    subtitle="Share rides to and from campus with fellow students and split the cost offline."
                >
                    <Button variant="secondary" onClick={() => setShowForm((v) => !v)}>
                        <Plus /> {showForm ? 'Close Form' : 'Offer a Ride'}
                    </Button>
                    <Button asChild className="bg-gold text-gold-foreground hover:bg-gold/90">
                        <Link href="/rides/my-rides">
                            <Car /> My Rides & Requests
                        </Link>
                    </Button>
                </PageBanner>

                {showForm && (
                    <form onSubmit={submitOffer} className="grid gap-4 rounded-xl border bg-card p-6 md:grid-cols-3">
                        <h2 className="text-lg font-semibold md:col-span-3">Offer a Ride</h2>
                        <div>
                            <Label htmlFor="origin">Pickup / Origin *</Label>
                            <Input id="origin" value={form.data.origin} onChange={(e) => form.setData('origin', e.target.value)} placeholder="e.g. Uttara Sector 7" />
                            {form.errors.origin && <p className="text-xs text-destructive">{form.errors.origin}</p>}
                        </div>
                        <div>
                            <Label htmlFor="destination">Destination *</Label>
                            <Input id="destination" value={form.data.destination} onChange={(e) => form.setData('destination', e.target.value)} placeholder="e.g. BRAC University Merul Badda" />
                            {form.errors.destination && <p className="text-xs text-destructive">{form.errors.destination}</p>}
                        </div>
                        <div>
                            <Label htmlFor="ride_date">Ride Date *</Label>
                            <Input id="ride_date" type="date" value={form.data.ride_date} onChange={(e) => form.setData('ride_date', e.target.value)} />
                            {form.errors.ride_date && <p className="text-xs text-destructive">{form.errors.ride_date}</p>}
                        </div>
                        <div>
                            <Label htmlFor="ride_time">Departure Time *</Label>
                            <Input id="ride_time" type="time" value={form.data.ride_time} onChange={(e) => form.setData('ride_time', e.target.value)} />
                            {form.errors.ride_time && <p className="text-xs text-destructive">{form.errors.ride_time}</p>}
                        </div>
                        <div>
                            <Label htmlFor="available_seats">Available Seats *</Label>
                            <Input id="available_seats" type="number" min={1} max={10} value={form.data.available_seats} onChange={(e) => form.setData('available_seats', Number(e.target.value))} />
                            {form.errors.available_seats && <p className="text-xs text-destructive">{form.errors.available_seats}</p>}
                        </div>
                        <div>
                            <Label htmlFor="cost_per_seat">Cost per Seat (BDT, offline) *</Label>
                            <Input id="cost_per_seat" type="number" min={0} value={form.data.cost_per_seat} onChange={(e) => form.setData('cost_per_seat', Number(e.target.value))} />
                            {form.errors.cost_per_seat && <p className="text-xs text-destructive">{form.errors.cost_per_seat}</p>}
                        </div>
                        <div>
                            <Label htmlFor="repeat_until">Repeat Daily Until (optional)</Label>
                            <Input id="repeat_until" type="date" value={form.data.repeat_until} onChange={(e) => form.setData('repeat_until', e.target.value)} />
                            {form.errors.repeat_until && <p className="text-xs text-destructive">{form.errors.repeat_until}</p>}
                        </div>
                        <div className="md:col-span-2">
                            <Label htmlFor="notes">Notes (pickup point, car/bike, etc.)</Label>
                            <Input id="notes" value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} placeholder="Optional details..." />
                        </div>
                        <div className="flex items-center gap-3 md:col-span-3">
                            <Button type="submit" disabled={form.processing}>Publish Ride</Button>
                            <span className="text-xs text-muted-foreground">Cost sharing only — paid offline, in person.</span>
                        </div>
                    </form>
                )}

                <form onSubmit={applyFilters} className="grid gap-3 rounded-xl border bg-card p-4 md:grid-cols-6">
                    <div className="md:col-span-2">
                        <Input value={route} onChange={(e) => setRoute(e.target.value)} placeholder="Search origin or destination..." />
                    </div>
                    <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                    <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
                    <Input type="number" min={1} value={minSeats} onChange={(e) => setMinSeats(e.target.value)} placeholder="Min seats" />
                    <Input type="number" min={0} value={maxCost} onChange={(e) => setMaxCost(e.target.value)} placeholder="Max BDT" />
                    <div className="flex justify-end gap-2 md:col-span-6">
                        <Button type="button" variant="outline" onClick={clearFilters}>Clear</Button>
                        <Button type="submit"><Search /> Search</Button>
                    </div>
                </form>

                {rides.data.length === 0 ? (
                    <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
                        No upcoming rides found. Try clearing filters or offer a ride yourself!
                    </div>
                ) : (
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {rides.data.map((ride) => (
                            <div key={ride.id} className="flex flex-col justify-between gap-4 rounded-xl border bg-card p-5 shadow-sm">
                                <div className="space-y-2">
                                    <div className="flex items-start justify-between gap-2">
                                        <h2 className="text-base font-semibold">
                                            {ride.origin} → {ride.destination}
                                        </h2>
                                        <StatusBadge status={ride.status} />
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        Driver: {ride.driver_name} ({ride.driver_department})
                                    </p>
                                    <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-sm">
                                        <span className="flex items-center gap-1"><Calendar className="size-4 text-brand" /> {ride.ride_date}</span>
                                        <span className="flex items-center gap-1"><Clock className="size-4 text-brand" /> {ride.ride_time}</span>
                                        <span className="flex items-center gap-1"><Users className="size-4 text-brand" /> {ride.available_seats} seat(s) left</span>
                                    </div>
                                    <p className="text-sm font-semibold text-brand">
                                        {ride.cost_per_seat === 0 ? 'Free' : `৳${ride.cost_per_seat} / seat`}
                                        <span className="ml-1 text-xs font-normal text-muted-foreground">(offline)</span>
                                    </p>
                                </div>
                                <Button asChild variant="outline" className="w-full">
                                    <Link href={`/rides/${ride.id}`}>View Details</Link>
                                </Button>
                            </div>
                        ))}
                    </div>
                )}

                {rides.links.length > 3 && (
                    <div className="flex flex-wrap justify-center gap-1">
                        {rides.links.map((link, i) => (
                            <Button key={i} asChild={Boolean(link.url)} variant={link.active ? 'default' : 'outline'} size="sm" disabled={!link.url}>
                                {link.url ? <Link href={link.url} dangerouslySetInnerHTML={{ __html: link.label }} /> : <span dangerouslySetInnerHTML={{ __html: link.label }} />}
                            </Button>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}
