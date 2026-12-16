import { Head, Link, router, usePage } from '@inertiajs/react';
import { Flag, Mail, Plus, Search, UserPlus, Users } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import CollabPostForm from '@/components/collab-post-form';
import {
    ActivityBadge,
    CollabError,
    CollabHeader,
    formatDate,
    postMeta,
    PostStatusBadge,
    reportPost,
    RequestBadge,
    SkillChips,
    TeamProgress,
} from '@/components/collab-ui';
import type { CollabCounts, CollabView, Member, PostCard, RequestStatus } from '@/components/collab-ui';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

// A post in the "Find teammates" tab
interface BrowsePost extends PostCard {
    is_mine: boolean;
    is_invited: boolean;
    my_request: { id: number; status: RequestStatus } | null;
    can_request: boolean;
}

// A post in the "My posts & teams" tab
interface MyPost extends PostCard {
    is_mine: boolean;
    owner_email: string | null;
    requests: { id: number; status: RequestStatus; message: string | null; name: string | null; student_id: string | null; department: string | null; created_at: string }[];
    invitations: { id: number; status: RequestStatus; name: string | null; student_id: string | null }[];
}

interface MyRequest {
    id: number;
    status: RequestStatus;
    message: string | null;
    post_title: string;
    post_status: string;
    activity_type: string;
    owner_name: string | null;
    created_at: string;
}

interface Invitation {
    id: number;
    created_at: string;
    post: PostCard;
}

interface FormOptions {
    activityTypes: string[];
    departments: string[];
    sectionRequiredFor: string[];
    maxTeammates: number;
}

interface Props extends FormOptions {
    view: CollabView;
    posts: (BrowsePost | MyPost)[];
    myRequests: MyRequest[];
    invitations: Invitation[];
    filters: { search?: string; activity?: string; department?: string; sort?: string };
    counts: CollabCounts;
    isAdmin: boolean;
}

const selectClass = 'h-9 rounded-md border border-input bg-background px-3 text-sm shadow-xs';

export default function CollaborationIndex(props: Props) {
    const { view, counts, isAdmin } = props;

    return (
        <>
            <Head title="Student Collaboration Hub" />

            <div className="flex flex-col gap-6 p-6">
                <CollabHeader active={view} counts={counts} isAdmin={isAdmin} />
                <CollabError />


                {view === 'browse' && <BrowseTab {...props} posts={props.posts as BrowsePost[]} />}
                {view === 'mine' && <MineTab {...props} posts={props.posts as MyPost[]} />}
                {view === 'invitations' && <InvitationsTab invitations={props.invitations} />}
            </div>
        </>
    );
}

// ===== Tab 1: Find teammates =====

function BrowseTab({ posts, filters, ...options }: FormOptions & { posts: BrowsePost[]; filters: Props['filters'] }) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [showForm, setShowForm] = useState(false);
    const [selectedId, setSelectedId] = useState<number | null>(null);

    // Read the post from the latest props, so its status updates after an action
    const selected = posts.find((post) => post.id === selectedId) ?? null;

    function applyFilters(changes: Partial<Props['filters']>) {
        const next = { ...filters, search, ...changes };
        const query = Object.fromEntries(Object.entries(next).filter(([, value]) => value));

        router.get('/collaboration', query, { preserveState: true, preserveScroll: true, replace: true });
    }

    function submitSearch(event: FormEvent) {
        event.preventDefault();
        applyFilters({});
    }

    return (
        <>
            {/* ===== Filters ===== */}
            <div className="flex flex-wrap items-end gap-3 border-b pb-5">
                <div className="grid gap-1">
                    <Label htmlFor="activity">Activity</Label>
                    <select id="activity" className={selectClass} value={filters.activity ?? ''} onChange={(e) => applyFilters({ activity: e.target.value })}>
                        <option value="">All activities</option>
                        {options.activityTypes.map((type) => (
                            <option key={type} value={type}>
                                {type}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="grid gap-1">
                    <Label htmlFor="department">Department</Label>
                    <select id="department" className={selectClass} value={filters.department ?? ''} onChange={(e) => applyFilters({ department: e.target.value })}>
                        <option value="">All departments</option>
                        {options.departments.map((department) => (
                            <option key={department} value={department}>
                                {department}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="grid gap-1">
                    <Label htmlFor="sort">Sort by</Label>
                    <select id="sort" className={selectClass} value={filters.sort ?? 'newest'} onChange={(e) => applyFilters({ sort: e.target.value === 'newest' ? '' : e.target.value })}>
                        <option value="newest">Newest first</option>
                        <option value="oldest">Oldest first</option>
                    </select>
                </div>
                <form onSubmit={submitSearch} className="flex gap-2">
                    <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Title, skill or course code..." className="w-60" />
                    <Button type="submit" variant="outline">
                        <Search /> Search
                    </Button>
                </form>

                <div className="ml-auto flex items-center gap-4">
                    <span className="text-sm text-muted-foreground">Showing {posts.length} open posts</span>
                    {!showForm && (
                        <Button onClick={() => setShowForm(true)} className="bg-brand text-brand-foreground hover:bg-brand/90">
                            <Plus /> Create post
                        </Button>
                    )}
                </div>
            </div>

            {showForm && (
                <section className="rounded-xl border bg-card p-5 shadow-sm">
                    <h2 className="mb-4 text-lg font-semibold">Create a collaboration post</h2>
                    <CollabPostForm {...options} onDone={() => setShowForm(false)} />
                </section>
            )}

            {/* ===== Post cards ===== */}
            {posts.length === 0 ? (
                <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">No open posts match your search.</p>
            ) : (
                <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                    {posts.map((post) => (
                        <article key={post.id} className="flex flex-col gap-3 rounded-xl border bg-card p-5 shadow-sm transition-shadow hover:shadow-md">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <ActivityBadge activity={post.activity_type} />
                                {post.is_mine ? (
                                    <span className="rounded-full bg-gold px-2.5 py-0.5 text-xs font-semibold text-gold-foreground">Your post</span>
                                ) : post.is_invited ? (
                                    <span className="rounded-full bg-gold px-2.5 py-0.5 text-xs font-semibold text-gold-foreground">Invited</span>
                                ) : (
                                    post.my_request && <RequestBadge status={post.my_request.status} />
                                )}
                            </div>

                            <div>
                                <h2 className="text-lg leading-snug font-semibold">{post.title}</h2>
                                <p className="text-sm text-muted-foreground">{postMeta(post)}</p>
                            </div>

                            <p className="line-clamp-3 text-sm">{post.description}</p>
                            <SkillChips skills={post.required_skills} />

                            <div className="mt-auto grid gap-3 border-t pt-3">
                                <TeamProgress accepted={post.accepted_count} needed={post.teammates_needed} />
                                <p className="text-xs text-muted-foreground">
                                    Posted by {post.owner_name ?? 'Unknown'} · {formatDate(post.created_at)}
                                </p>
                                {post.is_mine ? (
                                    <Button variant="outline" className="border-brand/40 text-brand hover:bg-brand-soft" asChild>
                                        <Link href="/collaboration?view=mine">Manage my post</Link>
                                    </Button>
                                ) : (
                                    <Button variant="outline" className="border-brand/40 text-brand hover:bg-brand-soft" onClick={() => setSelectedId(post.id)}>
                                        Details &amp; join
                                    </Button>
                                )}
                            </div>
                        </article>
                    ))}
                </div>
            )}

            {/* ===== Post details and join request ===== */}
            <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelectedId(null)}>
                {selected && (
                    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle>{selected.title}</DialogTitle>
                            <DialogDescription>
                                {selected.activity_type} · {postMeta(selected)}
                            </DialogDescription>
                        </DialogHeader>

                        <CollabError />

                        <p className="text-sm whitespace-pre-line">{selected.description}</p>
                        <SkillChips skills={selected.required_skills} />
                        <TeamProgress accepted={selected.accepted_count} needed={selected.teammates_needed} />
                        <MemberList members={selected.members} ownerName={selected.owner_name} ownerDepartment={selected.owner_department} />

                        <JoinArea post={selected} />

                        <button type="button" onClick={() => reportPost(selected.id)} className="flex items-center gap-1 self-start text-xs text-muted-foreground hover:text-destructive">
                            <Flag className="size-3" /> Report this post
                        </button>
                    </DialogContent>
                )}
            </Dialog>
        </>
    );
}

// What the student can do on someone else's post
function JoinArea({ post }: { post: BrowsePost }) {
    const [message, setMessage] = useState('');
    const { errors } = usePage().props as unknown as { errors: Record<string, string> };

    function send() {
        router.post(`/collaboration/${post.id}/requests`, { message }, { preserveScroll: true, onSuccess: () => setMessage('') });
    }

    function cancel(requestId: number) {
        if (!window.confirm('Cancel your request to join this team?')) return;

        router.patch(`/collaboration-requests/${requestId}/cancel`, {}, { preserveScroll: true });
    }

    if (post.is_invited) {
        return (
            <p className="rounded-md border border-dashed p-3 text-sm">
                You are invited to this team.{' '}
                <Link href="/collaboration?view=invitations" className="font-medium text-brand underline">
                    Answer the invitation
                </Link>
            </p>
        );
    }

    if (post.my_request) {
        return (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-muted p-3 text-sm">
                <span className="flex items-center gap-2">
                    Your request: <RequestBadge status={post.my_request.status} />
                </span>
                {post.my_request.status === 'pending' && (
                    <Button size="sm" variant="outline" onClick={() => cancel(post.my_request!.id)}>
                        Cancel request
                    </Button>
                )}
            </div>
        );
    }

    if (!post.can_request) return null;

    return (
        <div className="grid gap-2 border-t pt-4">
            <Label htmlFor="join-message">Message to the post owner (optional)</Label>
            <textarea
                id="join-message"
                rows={3}
                maxLength={500}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Introduce yourself and the skills you bring"
                className="rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs"
            />
            {errors.message && <p className="text-sm text-destructive">{errors.message}</p>}
            <Button onClick={send} className="bg-brand text-brand-foreground hover:bg-brand/90">
                Send join request
            </Button>
        </div>
    );
}

// ===== Tab 2: My posts & teams =====

function MineTab({ posts, myRequests, ...options }: FormOptions & { posts: MyPost[]; myRequests: MyRequest[] }) {
    const owned = posts.filter((post) => post.is_mine);
    const joined = posts.filter((post) => !post.is_mine);
    const [editingId, setEditingId] = useState<number | null>(null);
    const editing = owned.find((post) => post.id === editingId) ?? null;

    function cancelRequest(requestId: number) {
        if (!window.confirm('Cancel your request to join this team?')) return;

        router.patch(`/collaboration-requests/${requestId}/cancel`, {}, { preserveScroll: true });
    }

    return (
        <>
            <section className="grid gap-4">
                <h2 className="text-lg font-semibold">My posts</h2>
                {owned.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                        You have not created a post yet.{' '}
                        <Link href="/collaboration" className="font-medium text-brand underline">
                            Create one in Find teammates
                        </Link>
                    </p>
                ) : (
                    owned.map((post) => <OwnedPostCard key={post.id} post={post} onEdit={() => setEditingId(post.id)} />)
                )}
            </section>

            <section className="grid gap-4">
                <h2 className="text-lg font-semibold">Teams I joined</h2>
                {joined.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">You have not joined a team yet.</p>
                ) : (
                    joined.map((post) => (
                        <article key={post.id} className="grid gap-3 rounded-xl border bg-card p-5 shadow-sm">
                            <PostHeading post={post} />
                            <TeamProgress accepted={post.accepted_count} needed={post.teammates_needed} />
                            <MemberList members={post.members} ownerName={post.owner_name} ownerDepartment={post.owner_department} ownerEmail={post.owner_email} />
                        </article>
                    ))
                )}
            </section>

            {myRequests.length > 0 && (
                <section className="grid gap-3">
                    <h2 className="text-lg font-semibold">My join requests</h2>
                    {myRequests.map((request) => (
                        <div key={request.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 shadow-sm">
                            <div>
                                <p className="font-medium">{request.post_title}</p>
                                <p className="text-sm text-muted-foreground">
                                    {request.activity_type} · by {request.owner_name ?? 'Unknown'} · sent {formatDate(request.created_at)}
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <RequestBadge status={request.status} />
                                {request.status === 'pending' && (
                                    <Button size="sm" variant="outline" onClick={() => cancelRequest(request.id)}>
                                        Cancel
                                    </Button>
                                )}
                            </div>
                        </div>
                    ))}
                </section>
            )}

            <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditingId(null)}>
                {editing && (
                    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                        <DialogHeader>
                            <DialogTitle>Edit post</DialogTitle>
                            <DialogDescription>Changes are visible to everyone right away.</DialogDescription>
                        </DialogHeader>
                        <CollabPostForm {...options} post={editing} onDone={() => setEditingId(null)} />
                    </DialogContent>
                )}
            </Dialog>
        </>
    );
}

function OwnedPostCard({ post, onEdit }: { post: MyPost; onEdit: () => void }) {
    const [studentId, setStudentId] = useState('');
    const [showInvite, setShowInvite] = useState(false);
    const canChange = post.status === 'open' || post.status === 'full';
    const pending = post.requests.filter((request) => request.status === 'pending');
    const rejected = post.requests.filter((request) => request.status === 'rejected');
    const isFull = post.accepted_count >= post.teammates_needed;

    function answer(requestId: number, status: 'accepted' | 'rejected') {
        router.patch(`/collaboration-requests/${requestId}`, { status }, { preserveScroll: true });
    }

    function close() {
        if (!window.confirm(`Close "${post.title}"? Nobody can join after this, and pending requests are rejected.`)) return;

        router.patch(`/collaboration/${post.id}/close`, {}, { preserveScroll: true });
    }

    function invite(event: FormEvent) {
        event.preventDefault();
        router.post(`/collaboration/${post.id}/invitations`, { student_id: studentId }, { preserveScroll: true, onSuccess: () => setStudentId('') });
    }

    return (
        <article className={`grid gap-4 rounded-xl border bg-card p-5 shadow-sm ${post.status === 'removed' ? 'border-destructive' : ''}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
                <PostHeading post={post} />
                {canChange && (
                    <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={onEdit}>
                            Edit
                        </Button>
                        <Button size="sm" variant="outline" className="text-destructive" onClick={close}>
                            Close post
                        </Button>
                    </div>
                )}
            </div>

            {post.status === 'removed' && <p className="text-sm text-destructive">An admin removed this post after a student report. Nobody can see or join it.</p>}
            {post.status === 'full' && <p className="text-sm text-muted-foreground">Your team is full. To take more members, edit the post and raise the number of teammates.</p>}

            <TeamProgress accepted={post.accepted_count} needed={post.teammates_needed} />
            <MemberList members={post.members} />

            {/* ===== Join requests ===== */}
            {canChange && (
                <div className="grid gap-2 border-t pt-4">
                    <h3 className="font-semibold">Join requests {pending.length > 0 && `(${pending.length})`}</h3>
                    {pending.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No requests waiting.</p>
                    ) : (
                        pending.map((request) => (
                            <div key={request.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg bg-muted p-3">
                                <div className="text-sm">
                                    <p className="font-medium">
                                        {request.name} <span className="font-normal text-muted-foreground">· {request.student_id} · {request.department}</span>
                                    </p>
                                    <p className="mt-1">{request.message || 'No message.'}</p>
                                </div>
                                <div className="flex gap-2">
                                    <Button
                                        size="sm"
                                        disabled={isFull}
                                        title={isFull ? 'Your team is full' : undefined}
                                        onClick={() => answer(request.id, 'accepted')}
                                        className="bg-brand text-brand-foreground hover:bg-brand/90"
                                    >
                                        Accept
                                    </Button>
                                    <Button size="sm" variant="outline" onClick={() => answer(request.id, 'rejected')}>
                                        Reject
                                    </Button>
                                </div>
                            </div>
                        ))
                    )}
                    {rejected.length > 0 && <p className="text-xs text-destructive">Rejected: {rejected.map((request) => request.name).join(', ')}</p>}
                </div>
            )}

            {/* ===== Invitations ===== */}
            {post.status === 'open' && (
                <div className="grid gap-2 border-t pt-4">
                    {/* Optional: for a classmate you already know, so they do not have to search for the post */}
                    {!showInvite && post.invitations.length === 0 ? (
                        <button type="button" onClick={() => setShowInvite(true)} className="flex items-center gap-1 self-start text-sm text-brand hover:underline">
                            <UserPlus className="size-4" /> Already know someone? Invite them by Student ID
                        </button>
                    ) : (
                        <h3 className="font-semibold">Invite someone you know</h3>
                    )}
                    {(showInvite || post.invitations.length > 0) && (
                    <form onSubmit={invite} className="flex flex-wrap gap-2">
                        <Input value={studentId} onChange={(e) => setStudentId(e.target.value)} placeholder="Student ID, e.g. 21101234" className="w-60" />
                        <Button type="submit" variant="outline" className="border-brand/40 text-brand hover:bg-brand-soft">
                            <UserPlus /> Send invitation
                        </Button>
                    </form>
                    )}
                    {post.invitations.length > 0 && (
                        <ul className="grid gap-1 text-sm">
                            {post.invitations.map((invitation) => (
                                <li key={invitation.id} className="flex items-center gap-2">
                                    {invitation.name} <span className="text-muted-foreground">({invitation.student_id})</span>
                                    <RequestBadge status={invitation.status} />
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </article>
    );
}

// ===== Tab 3: Invitations =====

function InvitationsTab({ invitations }: { invitations: Invitation[] }) {
    function respond(invitationId: number, action: 'accept' | 'decline') {
        router.patch(`/collaboration-invitations/${invitationId}/${action}`, {}, { preserveScroll: true });
    }

    if (invitations.length === 0) {
        return <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">You have no invitations right now.</p>;
    }

    return (
        <div className="grid gap-4 lg:grid-cols-2">
            {invitations.map(({ id, post }) => (
                <article key={id} className="grid gap-3 rounded-xl border bg-card p-5 shadow-sm">
                    <p className="text-sm text-muted-foreground">
                        <span className="font-medium text-foreground">{post.owner_name}</span> invited you to join
                    </p>
                    <PostHeading post={post} />
                    <p className="line-clamp-3 text-sm">{post.description}</p>
                    <SkillChips skills={post.required_skills} />
                    <TeamProgress accepted={post.accepted_count} needed={post.teammates_needed} />
                    <div className="flex gap-2 border-t pt-3">
                        <Button onClick={() => respond(id, 'accept')} className="bg-brand text-brand-foreground hover:bg-brand/90">
                            Accept and join
                        </Button>
                        <Button variant="outline" onClick={() => respond(id, 'decline')}>
                            Decline
                        </Button>
                    </div>
                </article>
            ))}
        </div>
    );
}

// ===== Small shared pieces =====

function PostHeading({ post }: { post: PostCard }) {
    return (
        <div className="grid gap-1">
            <div className="flex flex-wrap items-center gap-2">
                <ActivityBadge activity={post.activity_type} />
                <PostStatusBadge status={post.status} />
            </div>
            <h3 className="text-lg leading-snug font-semibold">{post.title}</h3>
            <p className="text-sm text-muted-foreground">
                {postMeta(post)} · posted {formatDate(post.created_at)}
            </p>
        </div>
    );
}

// The owner and the members. Emails are shown only to the owner and team members.
function MemberList({ members, ownerName, ownerDepartment, ownerEmail }: { members: Member[]; ownerName?: string | null; ownerDepartment?: string | null; ownerEmail?: string | null }) {
    return (
        <div className="grid gap-2">
            <h4 className="flex items-center gap-2 text-sm font-semibold">
                <Users className="size-4 text-brand" /> Team
            </h4>
            <ul className="grid gap-1 text-sm">
                {ownerName && (
                    <li className="flex flex-wrap items-center gap-x-2">
                        <span className="font-medium">{ownerName}</span>
                        <span className="rounded-full bg-gold px-2 text-xs font-semibold text-gold-foreground">Owner</span>
                        {ownerDepartment && <span className="text-muted-foreground">{ownerDepartment}</span>}
                        {ownerEmail && <EmailLink email={ownerEmail} />}
                    </li>
                )}
                {members.map((member) => (
                    <li key={member.id} className="flex flex-wrap items-center gap-x-2">
                        <span className="font-medium">{member.name}</span>
                        {member.department && <span className="text-muted-foreground">{member.department}</span>}
                        {member.email && <EmailLink email={member.email} />}
                    </li>
                ))}
                {members.length === 0 && <li className="text-muted-foreground">No teammates have joined yet.</li>}
            </ul>
        </div>
    );
}

function EmailLink({ email }: { email: string }) {
    return (
        <a href={`mailto:${email}`} className="flex items-center gap-1 text-brand hover:underline">
            <Mail className="size-3.5" /> {email}
        </a>
    );
}
