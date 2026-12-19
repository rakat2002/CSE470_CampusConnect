import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, Calendar, Flag, Heart, Mail, MapPin, Phone } from 'lucide-react';
import { formatShortDate, PageBanner, reportItem, StatusBadge } from '@/components/member4-ui';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

interface HousingDetail {
    id: number;
    user_id: number;
    type: 'listing' | 'roommate';
    title: string;
    description: string | null;
    location: string;
    housing_type: string;
    gender_preference: string;
    available_from: string;
    amount: number;
    status: string;
    poster_name: string | null;
    poster_department: string | null;
    poster_phone: string | null;
    poster_email: string | null;
}

interface InquiryRow {
    id: number;
    message: string | null;
    status: string;
    created_at: string;
    seeker: { name: string | null; department: string | null; phone: string | null; email: string | null };
}

interface Props {
    post: HousingDetail;
    isOwner: boolean;
    canSeeContact: boolean;
    isFavorite: boolean;
    myInquiry: { id: number; status: string; message: string | null } | null;
    inquiries: InquiryRow[];
}

export default function HousingShow({ post, isOwner, canSeeContact, isFavorite, myInquiry, inquiries }: Props) {
    const { errors } = usePage().props as unknown as { errors: Record<string, string> };
    const form = useForm({ message: '' });

    function sendInquiry(e: React.FormEvent) {
        e.preventDefault();
        form.post(`/housing/${post.id}/inquiries`, {
            preserveScroll: true,
            onSuccess: () => form.reset(),
        });
    }

    function setStatus(status: 'open' | 'filled' | 'closed') {
        if (!window.confirm(`Change post status to "${status}"?`)) return;
        router.patch(`/housing/${post.id}/status`, { status }, { preserveScroll: true });
    }

    function respond(id: number, action: 'accept' | 'reject') {
        if (!window.confirm(`${action[0].toUpperCase() + action.slice(1)} this inquiry?`)) return;
        router.patch(`/housing-inquiries/${id}/${action}`, {}, { preserveScroll: true });
    }

    function toggleFavorite() {
        router.post(`/housing/${post.id}/favorite`, {}, { preserveScroll: true });
    }

    const hasActive = myInquiry && (myInquiry.status === 'pending' || myInquiry.status === 'accepted');

    return (
        <>
            <Head title={post.title} />

            <div className="flex flex-col gap-6 p-6">
                <Link href="/housing" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
                    <ArrowLeft className="size-4" /> Back to Housing
                </Link>

                <PageBanner title={post.title} subtitle={`Posted by ${post.poster_name} (${post.poster_department})`}>
                    <StatusBadge status={post.status} />
                    <Button variant="secondary" size="sm" onClick={toggleFavorite}>
                        <Heart className={isFavorite ? 'fill-destructive text-destructive' : ''} />
                        {isFavorite ? 'Saved' : 'Save'}
                    </Button>
                </PageBanner>

                {(errors.housing || errors.report) && (
                    <div className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
                        {errors.housing ?? errors.report}
                    </div>
                )}

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="space-y-4 rounded-xl border bg-card p-6 lg:col-span-2">
                        <div className="flex flex-wrap gap-3 text-sm">
                            <span className="rounded-full bg-brand-soft px-3 py-0.5 text-xs font-semibold text-brand">
                                {post.type === 'listing' ? 'Housing Listing' : 'Roommate Request'}
                            </span>
                            <span className="flex items-center gap-1"><MapPin className="size-4 text-brand" /> {post.location}</span>
                            <span className="flex items-center gap-1"><Calendar className="size-4 text-brand" /> Available {post.available_from}</span>
                        </div>
                        <p className="text-lg font-semibold text-brand">
                            ৳{post.amount} / month {post.type === 'roommate' ? '(budget)' : '(rent)'}
                        </p>
                        <p className="text-sm text-muted-foreground">
                            Type: <span className="font-medium text-foreground capitalize">{post.housing_type}</span> ·
                            Gender Preference: <span className="font-medium text-foreground capitalize">{post.gender_preference}</span>
                        </p>
                        {post.description && (
                            <p className="whitespace-pre-line text-sm text-muted-foreground">{post.description}</p>
                        )}

                        <div className="border-t pt-4">
                            <h3 className="text-sm font-semibold">Contact Details</h3>
                            {canSeeContact ? (
                                <div className="mt-2 space-y-1 text-sm">
                                    {post.poster_phone && <p className="flex items-center gap-2"><Phone className="size-4 text-brand" /> {post.poster_phone}</p>}
                                    {post.poster_email && <p className="flex items-center gap-2"><Mail className="size-4 text-brand" /> {post.poster_email}</p>}
                                </div>
                            ) : (
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Contact details are shared only after your inquiry is accepted.
                                </p>
                            )}
                        </div>

                        {isOwner && (
                            <div className="flex flex-wrap gap-2 border-t pt-4">
                                {post.status !== 'open' && <Button size="sm" onClick={() => setStatus('open')}>Reopen</Button>}
                                {post.status !== 'filled' && <Button size="sm" variant="secondary" onClick={() => setStatus('filled')}>Mark Filled</Button>}
                                {post.status !== 'closed' && <Button size="sm" variant="outline" onClick={() => setStatus('closed')}>Close Post</Button>}
                            </div>
                        )}

                        {!isOwner && (
                            <div className="border-t pt-4">
                                <Button type="button" variant="outline" size="sm" onClick={() => reportItem('housing_post', post.id)}>
                                    <Flag /> Report Misleading Post
                                </Button>
                            </div>
                        )}
                    </div>

                    <div className="space-y-4 rounded-xl border bg-card p-6">
                        {isOwner ? (
                            <>
                                <h2 className="text-lg font-semibold">Inquiries ({inquiries.length})</h2>
                                {inquiries.length === 0 ? (
                                    <p className="text-sm text-muted-foreground">No inquiries yet.</p>
                                ) : (
                                    <div className="space-y-3">
                                        {inquiries.map((inq) => (
                                            <div key={inq.id} className="space-y-2 rounded-lg border p-3 text-sm">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="font-semibold">{inq.seeker.name}</span>
                                                    <StatusBadge status={inq.status} />
                                                </div>
                                                <p className="text-xs text-muted-foreground">{inq.seeker.department} · {formatShortDate(inq.created_at)}</p>
                                                {inq.message && <p className="text-xs">{inq.message}</p>}
                                                {inq.status === 'accepted' && (
                                                    <p className="text-xs font-medium text-brand">
                                                        {[inq.seeker.phone, inq.seeker.email].filter(Boolean).join(' · ')}
                                                    </p>
                                                )}
                                                {inq.status === 'pending' && (
                                                    <div className="flex gap-2">
                                                        <Button size="sm" onClick={() => respond(inq.id, 'accept')}>Accept</Button>
                                                        <Button size="sm" variant="destructive" onClick={() => respond(inq.id, 'reject')}>Reject</Button>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </>
                        ) : (
                            <>
                                <h2 className="text-lg font-semibold">Send Inquiry</h2>
                                {myInquiry && (
                                    <div className="space-y-1 rounded-lg border bg-muted/40 p-3 text-sm">
                                        <div className="flex items-center justify-between">
                                            <span className="font-medium">Your inquiry</span>
                                            <StatusBadge status={myInquiry.status} />
                                        </div>
                                        {myInquiry.message && <p className="text-xs text-muted-foreground">{myInquiry.message}</p>}
                                    </div>
                                )}

                                {!hasActive && post.status === 'open' && (
                                    <form onSubmit={sendInquiry} className="space-y-3">
                                        <div>
                                            <Label htmlFor="message">Short Message (optional)</Label>
                                            <textarea
                                                id="message"
                                                rows={3}
                                                value={form.data.message}
                                                onChange={(e) => form.setData('message', e.target.value)}
                                                className="mt-1 w-full rounded-md border bg-background p-2 text-sm"
                                                placeholder="Introduce yourself and ask any questions..."
                                            />
                                        </div>
                                        <Button type="submit" disabled={form.processing} className="w-full">Send Inquiry</Button>
                                    </form>
                                )}

                                {!hasActive && post.status !== 'open' && (
                                    <p className="text-sm text-muted-foreground">This post is {post.status}.</p>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
