import { Head, Link, router, useForm } from '@inertiajs/react';
import { Calendar, Heart, Home, MapPin, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { PageBanner, StatusBadge } from '@/components/member4-ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface HousingCard {
    id: number;
    type: 'listing' | 'roommate';
    title: string;
    location: string;
    housing_type: string;
    gender_preference: string;
    available_from: string;
    amount: number;
    status: string;
    poster_name: string | null;
    poster_department: string | null;
    is_favorite: boolean;
}

interface Props {
    posts: {
        data: HousingCard[];
        links: { url: string | null; label: string; active: boolean }[];
    };
    filters: {
        type?: string;
        location?: string;
        max_amount?: string;
        housing_type?: string;
        gender?: string;
        available_from?: string;
    };
    canPost: boolean;
}

export default function HousingIndex({ posts, filters, canPost }: Props) {
    const [showForm, setShowForm] = useState(false);
    const [type, setType] = useState(filters.type ?? '');
    const [location, setLocation] = useState(filters.location ?? '');
    const [maxAmount, setMaxAmount] = useState(filters.max_amount ?? '');
    const [housingType, setHousingType] = useState(filters.housing_type ?? '');
    const [gender, setGender] = useState(filters.gender ?? '');
    const [availableFrom, setAvailableFrom] = useState(filters.available_from ?? '');

    const form = useForm({
        type: 'listing' as 'listing' | 'roommate',
        title: '',
        description: '',
        location: '',
        housing_type: 'seat',
        gender_preference: 'any',
        available_from: '',
        amount: 6000,
    });

    function applyFilters(e?: React.FormEvent) {
        e?.preventDefault();
        router.get(
            '/housing',
            {
                type: type || undefined,
                location: location || undefined,
                max_amount: maxAmount || undefined,
                housing_type: housingType || undefined,
                gender: gender || undefined,
                available_from: availableFrom || undefined,
            },
            { preserveState: true, replace: true },
        );
    }

    function clearFilters() {
        setType('');
        setLocation('');
        setMaxAmount('');
        setHousingType('');
        setGender('');
        setAvailableFrom('');
        router.get('/housing', {}, { preserveState: true, replace: true });
    }

    function submitPost(e: React.FormEvent) {
        e.preventDefault();
        form.post('/housing', {
            onSuccess: () => {
                form.reset();
                setShowForm(false);
            },
        });
    }

    function toggleFavorite(id: number) {
        router.post(`/housing/${id}/favorite`, {}, { preserveScroll: true });
    }

    return (
        <>
            <Head title="Housing & Roommate Finder" />

            <div className="flex flex-col gap-6 p-6">
                <PageBanner
                    title="Housing & Roommate Finder"
                    subtitle="Find rooms, flats, seats, and compatible roommates near campus."
                >
                    {canPost && (
                        <Button variant="secondary" onClick={() => setShowForm((v) => !v)}>
                            <Plus /> {showForm ? 'Close Form' : 'New Post'}
                        </Button>
                    )}
                    <Button asChild className="bg-gold text-gold-foreground hover:bg-gold/90">
                        <Link href="/housing/my-posts">
                            <Home /> My Posts & Inquiries
                        </Link>
                    </Button>
                </PageBanner>

                {showForm && (
                    <form onSubmit={submitPost} className="grid gap-4 rounded-xl border bg-card p-6 md:grid-cols-3">
                        <div className="flex gap-2 md:col-span-3">
                            <Button
                                type="button"
                                size="sm"
                                variant={form.data.type === 'listing' ? 'default' : 'outline'}
                                onClick={() => form.setData('type', 'listing')}
                            >
                                Housing Listing (have a place)
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                variant={form.data.type === 'roommate' ? 'default' : 'outline'}
                                onClick={() => form.setData('type', 'roommate')}
                            >
                                Roommate Request (looking)
                            </Button>
                        </div>

                        <div className="md:col-span-2">
                            <Label htmlFor="title">Title *</Label>
                            <Input id="title" value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} placeholder="e.g. Single seat near Merul Badda gate" />
                            {form.errors.title && <p className="text-xs text-destructive">{form.errors.title}</p>}
                        </div>
                        <div>
                            <Label htmlFor="location">Location *</Label>
                            <Input id="location" value={form.data.location} onChange={(e) => form.setData('location', e.target.value)} placeholder="e.g. Aftabnagar" />
                            {form.errors.location && <p className="text-xs text-destructive">{form.errors.location}</p>}
                        </div>
                        <div>
                            <Label htmlFor="housing_type">Housing Type *</Label>
                            <select
                                id="housing_type"
                                value={form.data.housing_type}
                                onChange={(e) => form.setData('housing_type', e.target.value)}
                                className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm"
                            >
                                <option value="seat">Seat</option>
                                <option value="room">Room</option>
                                <option value="flat">Flat</option>
                            </select>
                        </div>
                        <div>
                            <Label htmlFor="gender_preference">Gender Preference *</Label>
                            <select
                                id="gender_preference"
                                value={form.data.gender_preference}
                                onChange={(e) => form.setData('gender_preference', e.target.value)}
                                className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm"
                            >
                                <option value="any">Any</option>
                                <option value="male">Male</option>
                                <option value="female">Female</option>
                            </select>
                        </div>
                        <div>
                            <Label htmlFor="available_from">Available From *</Label>
                            <Input id="available_from" type="date" value={form.data.available_from} onChange={(e) => form.setData('available_from', e.target.value)} />
                            {form.errors.available_from && <p className="text-xs text-destructive">{form.errors.available_from}</p>}
                        </div>
                        <div>
                            <Label htmlFor="amount">{form.data.type === 'listing' ? 'Monthly Rent (BDT) *' : 'Budget (BDT) *'}</Label>
                            <Input id="amount" type="number" min={0} value={form.data.amount} onChange={(e) => form.setData('amount', Number(e.target.value))} />
                            {form.errors.amount && <p className="text-xs text-destructive">{form.errors.amount}</p>}
                        </div>
                        <div className="md:col-span-2">
                            <Label htmlFor="description">Description</Label>
                            <textarea
                                id="description"
                                rows={2}
                                value={form.data.description}
                                onChange={(e) => form.setData('description', e.target.value)}
                                className="mt-1 w-full rounded-md border bg-background p-2 text-sm"
                                placeholder="Utilities, floor, habits, rules..."
                            />
                        </div>
                        <div className="md:col-span-3">
                            <Button type="submit" disabled={form.processing}>Publish Post</Button>
                        </div>
                    </form>
                )}

                <form onSubmit={applyFilters} className="grid gap-3 rounded-xl border bg-card p-4 md:grid-cols-6">
                    <select value={type} onChange={(e) => setType(e.target.value)} className="h-9 rounded-md border bg-background px-3 text-sm">
                        <option value="">All post types</option>
                        <option value="listing">Housing Listing</option>
                        <option value="roommate">Roommate Request</option>
                    </select>
                    <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location..." />
                    <Input type="number" min={0} value={maxAmount} onChange={(e) => setMaxAmount(e.target.value)} placeholder="Max rent/budget" />
                    <select value={housingType} onChange={(e) => setHousingType(e.target.value)} className="h-9 rounded-md border bg-background px-3 text-sm">
                        <option value="">Any type</option>
                        <option value="seat">Seat</option>
                        <option value="room">Room</option>
                        <option value="flat">Flat</option>
                    </select>
                    <select value={gender} onChange={(e) => setGender(e.target.value)} className="h-9 rounded-md border bg-background px-3 text-sm">
                        <option value="">Any gender</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="any">No preference</option>
                    </select>
                    <Input type="date" value={availableFrom} onChange={(e) => setAvailableFrom(e.target.value)} />
                    <div className="flex justify-end gap-2 md:col-span-6">
                        <Button type="button" variant="outline" onClick={clearFilters}>Clear</Button>
                        <Button type="submit"><Search /> Search</Button>
                    </div>
                </form>

                {posts.data.length === 0 ? (
                    <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
                        No open housing posts or roommate requests found.
                    </div>
                ) : (
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {posts.data.map((post) => (
                            <div key={post.id} className="flex flex-col justify-between gap-4 rounded-xl border bg-card p-5 shadow-sm">
                                <div className="space-y-2">
                                    <div className="flex items-start justify-between gap-2">
                                        <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">
                                            {post.type === 'listing' ? 'Listing' : 'Roommate'}
                                        </span>
                                        <div className="flex items-center gap-1">
                                            <button
                                                type="button"
                                                onClick={() => toggleFavorite(post.id)}
                                                className="rounded p-1 hover:bg-muted"
                                                aria-label="Toggle favorite"
                                            >
                                                <Heart className={`size-4 ${post.is_favorite ? 'fill-destructive text-destructive' : 'text-muted-foreground'}`} />
                                            </button>
                                            <StatusBadge status={post.status} />
                                        </div>
                                    </div>
                                    <h2 className="text-base font-semibold">{post.title}</h2>
                                    <p className="flex items-center gap-1 text-sm text-muted-foreground">
                                        <MapPin className="size-4 text-brand" /> {post.location}
                                    </p>
                                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                        <Calendar className="size-3.5" /> Available {post.available_from} · {post.housing_type} · {post.gender_preference}
                                    </p>
                                    <p className="text-sm font-semibold text-brand">
                                        ৳{post.amount}/mo {post.type === 'roommate' ? '(budget)' : '(rent)'}
                                    </p>
                                </div>
                                <Button asChild variant="outline" className="w-full">
                                    <Link href={`/housing/${post.id}`}>View Details</Link>
                                </Button>
                            </div>
                        ))}
                    </div>
                )}

                {posts.links.length > 3 && (
                    <div className="flex flex-wrap justify-center gap-1">
                        {posts.links.map((link, i) => (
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
