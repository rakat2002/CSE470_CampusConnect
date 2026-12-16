import { Link, router, usePage } from '@inertiajs/react';

// Shared pieces for the Student Collaboration Hub pages (Member 2)

export type PostStatus = 'open' | 'full' | 'closed' | 'removed';
export type RequestStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled' | 'declined';
export type CollabView = 'browse' | 'mine' | 'invitations';

export interface Member {
    id: number;
    name: string | null;
    department: string | null;
    email: string | null;
}

// The public details of a post, as sent by CollaborationPostController::postCard()
export interface PostCard {
    id: number;
    title: string;
    description: string;
    activity_type: string;
    required_skills: string;
    department: string;
    course_code: string | null;
    section: string | null;
    teammates_needed: number;
    accepted_count: number;
    status: PostStatus;
    created_at: string;
    owner_name: string | null;
    owner_department: string | null;
    members: Member[];
}

export interface CollabCounts {
    invitations: number;
    pending_requests: number;
    reports: number;
}

// Every student gets three tabs. Admins are students too, and also get a Reports tab.
export function CollabHeader({ active, counts, isAdmin = false }: { active: CollabView; counts: CollabCounts; isAdmin?: boolean }) {
    const tabs: { key: CollabView | 'reports'; label: string; href: string; count: number }[] = [
        { key: 'browse', label: 'Find teammates', href: '/collaboration', count: 0 },
        { key: 'mine', label: 'My posts & teams', href: '/collaboration?view=mine', count: counts.pending_requests },
        { key: 'invitations', label: 'Invitations', href: '/collaboration?view=invitations', count: counts.invitations },
        ...(isAdmin ? [{ key: 'reports' as const, label: 'Reports (admin)', href: '/content-reports', count: counts.reports }] : []),
    ];

    return (
        <div>
            <div className="rounded-xl bg-brand px-6 py-6 text-brand-foreground">
                <h1 className="text-2xl font-bold tracking-tight">Student Collaboration Hub</h1>
                <div className="mt-2 h-1 w-16 rounded-full bg-gold" />
                <p className="mt-3 max-w-2xl text-sm opacity-90">
                    Find teammates for assignments, course projects, thesis work and competitions.
                </p>
            </div>

            <nav className="mt-4 flex gap-1 overflow-x-auto border-b">
                {tabs.map((tab) => (
                    <Link
                        key={tab.key}
                        href={tab.href}
                        className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
                            active === tab.key ? 'border-brand text-brand' : 'border-transparent text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        {tab.label}
                        {tab.count > 0 && <span className="rounded-full bg-gold px-2 text-xs font-semibold text-gold-foreground">{tab.count}</span>}
                    </Link>
                ))}
            </nav>
        </div>
    );
}

// Shows errors sent back with the "collab" key, and report errors
export function CollabError() {
    const { errors } = usePage().props as unknown as { errors: Record<string, string> };
    const message = errors.collab ?? errors.report;

    if (!message) return null;

    return <div className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive dark:text-destructive-foreground">{message}</div>;
}

const postStatusStyle: Record<PostStatus, { label: string; className: string }> = {
    open: { label: 'Open', className: 'bg-brand/15 text-brand' },
    full: { label: 'Full', className: 'bg-gold text-gold-foreground' },
    closed: { label: 'Closed', className: 'bg-muted text-muted-foreground' },
    removed: { label: 'Removed by admin', className: 'bg-destructive text-white' },
};

export function PostStatusBadge({ status }: { status: PostStatus }) {
    const style = postStatusStyle[status];

    return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.className}`}>{style.label}</span>;
}

const requestStatusStyle: Record<RequestStatus, { label: string; className: string }> = {
    pending: { label: 'Pending', className: 'border border-brand/40 text-brand' },
    accepted: { label: 'Accepted', className: 'bg-brand text-brand-foreground' },
    rejected: { label: 'Rejected', className: 'bg-destructive text-white' },
    cancelled: { label: 'Cancelled', className: 'bg-muted text-muted-foreground' },
    declined: { label: 'Declined', className: 'bg-muted text-muted-foreground' },
};

export function RequestBadge({ status }: { status: RequestStatus }) {
    const style = requestStatusStyle[status];

    return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.className}`}>{style.label}</span>;
}

export function ActivityBadge({ activity }: { activity: string }) {
    return <span className="inline-flex rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">{activity}</span>;
}

// "Laravel, React, UI" as small chips
export function SkillChips({ skills }: { skills: string }) {
    const list = skills
        .split(',')
        .map((skill) => skill.trim())
        .filter(Boolean);

    return (
        <div className="flex flex-wrap gap-1.5">
            {list.map((skill) => (
                <span key={skill} className="rounded-md border px-2 py-0.5 text-xs">
                    {skill}
                </span>
            ))}
        </div>
    );
}

// "2 of 3 teammates joined" with a progress bar
export function TeamProgress({ accepted, needed }: { accepted: number; needed: number }) {
    const percent = Math.min(100, Math.round((accepted / Math.max(needed, 1)) * 100));

    return (
        <div className="grid gap-1">
            <div className="flex justify-between text-sm">
                <span className="font-medium">
                    {accepted} of {needed} {needed === 1 ? 'teammate' : 'teammates'} joined
                </span>
                {accepted < needed && <span className="text-muted-foreground">{needed - accepted} left</span>}
            </div>
            <div className="h-1.5 rounded-full bg-muted">
                <div className={`h-1.5 rounded-full ${accepted >= needed ? 'bg-gold' : 'bg-brand'}`} style={{ width: `${percent}%` }} />
            </div>
        </div>
    );
}

// "CSE · CSE470 · Section 01"
export function postMeta(post: Pick<PostCard, 'department' | 'course_code' | 'section'>) {
    return [post.department, post.course_code, post.section && `Section ${post.section}`].filter(Boolean).join(' · ');
}

export function formatDate(date: string) {
    return new Date(date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function reportPost(id: number) {
    const reason = window.prompt('Why are you reporting this post? (at least 5 characters)');

    if (!reason || reason.trim().length < 5) return;

    router.post(
        '/content-reports',
        { type: 'collaboration_post', id, reason: reason.trim() },
        { preserveScroll: true, onSuccess: () => window.alert('Thank you. The admin will review your report.') },
    );
}
