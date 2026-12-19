import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Mail, Phone } from 'lucide-react';
import { useState } from 'react';
import { PageBanner, StatusBadge } from '@/components/member4-ui';
import { Button } from '@/components/ui/button';

interface MyPost {
    id: number;
    type: 'listing' | 'roommate';
    title: string;
    location: string;
    housing_type: string;
    amount: number;
    status: string;
    inquiries: {
        id: number;
        message: string | null;
        status: string;
        seeker: { name: string | null; phone: string | null; email: string | null };
    }[];
}

interface SentInquiry {
    id: number;
    housing_post_id: number;
    message: string | null;
    status: string;
    post: {
        title: string;
        location: string;
        type: string;
        status: string;
        poster_name: string | null;
        poster_phone: string | null;
        poster_email: string | null;
    } | null;
}

interface FavPost {
    id: number;
    type: 'listing' | 'roommate';
    title: string;
    location: string;
    amount: number;
    status: string;
}

export default function HousingMyPostsPage({ posts, sentInquiries, favorites }: { posts: MyPost[]; sentInquiries: SentInquiry[]; favorites: FavPost[] }) {
    const [tab, setTab] = useState<'posts' | 'inquiries' | 'favorites'>('posts');

    function setStatus(id: number, status: 'open' | 'filled' | 'closed') {
        if (!window.confirm(`Change status to "${status}"?`)) return;
        router.patch(`/housing/${id}/status`, { status }, { preserveScroll: true });
    }

    function respond(id: number, action: 'accept' | 'reject') {
        if (!window.confirm(`${action[0].toUpperCase() + action.slice(1)} this inquiry?`)) return;
        router.patch(`/housing-inquiries/${id}/${action}`, {}, { preserveScroll: true });
    }

    return (
        <>
            <Head title="My Housing Posts & Inquiries" />

            <div className="flex flex-col gap-6 p-6">
                <Link href="/housing" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
                    <ArrowLeft className="size-4" /> Back to Housing
                </Link>

                <PageBanner title="My Housing Posts & Inquiries" subtitle="Manage your listings, roommate requests, inquiry history, and saved favorites." />

                <div className="flex gap-2 border-b">
                    <button type="button" onClick={() => setTab('posts')} className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${tab === 'posts' ? 'border-brand text-brand' : 'border-transparent text-muted-foreground'}`}>
                        My Posts ({posts.length})
                    </button>
                    <button type="button" onClick={() => setTab('inquiries')} className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${tab === 'inquiries' ? 'border-brand text-brand' : 'border-transparent text-muted-foreground'}`}>
                        Sent Inquiries ({sentInquiries.length})
                    </button>
                    <button type="button" onClick={() => setTab('favorites')} className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${tab === 'favorites' ? 'border-brand text-brand' : 'border-transparent text-muted-foreground'}`}>
                        Favorites ({favorites.length})
                    </button>
                </div>

                {tab === 'posts' && (
                    <div className="space-y-4">
                        {posts.length === 0 ? (
                            <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">You have not created any housing posts yet.</p>
                        ) : (
                            posts.map((post) => (
                                <div key={post.id} className="space-y-3 rounded-xl border bg-card p-5">
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div>
                                            <Link href={`/housing/${post.id}`} className="font-semibold hover:underline">{post.title}</Link>
                                            <p className="text-xs text-muted-foreground">{post.type === 'listing' ? 'Listing' : 'Roommate'} · {post.location} · ৳{post.amount}/mo</p>
                                        </div>
                                        <StatusBadge status={post.status} />
                                    </div>

                                    {post.inquiries.length > 0 && (
                                        <div className="space-y-2 border-t pt-3">
                                            {post.inquiries.map((inq) => (
                                                <div key={inq.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/40 p-2 text-sm">
                                                    <div>
                                                        <span className="font-medium">{inq.seeker.name}</span>
                                                        {inq.status === 'accepted' && inq.seeker.phone && (
                                                            <span className="ml-2 text-xs text-brand">· {inq.seeker.phone}</span>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <StatusBadge status={inq.status} />
                                                        {inq.status === 'pending' && (
                                                            <>
                                                                <Button size="sm" onClick={() => respond(inq.id, 'accept')}>Accept</Button>
                                                                <Button size="sm" variant="destructive" onClick={() => respond(inq.id, 'reject')}>Reject</Button>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    <div className="flex flex-wrap gap-2">
                                        {post.status !== 'open' && <Button size="sm" onClick={() => setStatus(post.id, 'open')}>Reopen</Button>}
                                        {post.status !== 'filled' && <Button size="sm" variant="secondary" onClick={() => setStatus(post.id, 'filled')}>Mark Filled</Button>}
                                        {post.status !== 'closed' && <Button size="sm" variant="outline" onClick={() => setStatus(post.id, 'closed')}>Close</Button>}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}

                {tab === 'inquiries' && (
                    <div className="space-y-3">
                        {sentInquiries.length === 0 ? (
                            <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">No inquiries sent yet.</p>
                        ) : (
                            sentInquiries.map((inq) => (
                                <div key={inq.id} className="space-y-2 rounded-xl border bg-card p-5">
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div>
                                            <Link href={`/housing/${inq.housing_post_id}`} className="font-semibold hover:underline">
                                                {inq.post?.title ?? 'Post removed'}
                                            </Link>
                                            {inq.post && <p className="text-xs text-muted-foreground">{inq.post.location} · Posted by {inq.post.poster_name}</p>}
                                        </div>
                                        <StatusBadge status={inq.status} />
                                    </div>
                                    {inq.message && <p className="text-sm">{inq.message}</p>}
                                    {inq.status === 'accepted' && inq.post && (
                                        <div className="flex flex-wrap gap-4 rounded-md bg-brand-soft p-3 text-sm">
                                            {inq.post.poster_phone && <span className="flex items-center gap-1"><Phone className="size-4 text-brand" /> {inq.post.poster_phone}</span>}
                                            {inq.post.poster_email && <span className="flex items-center gap-1"><Mail className="size-4 text-brand" /> {inq.post.poster_email}</span>}
                                        </div>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                )}

                {tab === 'favorites' && (
                    <div className="grid gap-3 md:grid-cols-2">
                        {favorites.length === 0 ? (
                            <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground md:col-span-2">No saved favorites yet.</p>
                        ) : (
                            favorites.map((fav) => (
                                <div key={fav.id} className="flex items-center justify-between gap-3 rounded-xl border bg-card p-4">
                                    <div>
                                        <Link href={`/housing/${fav.id}`} className="font-semibold hover:underline">{fav.title}</Link>
                                        <p className="text-xs text-muted-foreground">{fav.location} · ৳{fav.amount}/mo</p>
                                    </div>
                                    <StatusBadge status={fav.status} />
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>
        </>
    );
}
