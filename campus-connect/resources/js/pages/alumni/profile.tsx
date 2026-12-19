import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, Mail, Phone } from 'lucide-react';
import { useState } from 'react';
import { formatShortDate, PageBanner, StatusBadge } from '@/components/member4-ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface AlumniProfileData {
    id: number;
    department: string;
    graduation_year: number;
    batch: string | null;
    company: string | null;
    job_title: string | null;
    industry: string | null;
    location: string | null;
    skills: string | null;
    bio: string | null;
    mentorship_available: boolean;
    show_company: boolean;
    show_location: boolean;
    show_batch: boolean;
    verification_status: string;
    rejection_reason: string | null;
}

interface IncomingRequest {
    id: number;
    status: string;
    message: string;
    response_note: string | null;
    created_at: string;
    student: { name: string | null; department: string | null; student_id: string | null; email: string | null; phone: string | null };
}

interface OutgoingRequest {
    id: number;
    alumni_profile_id: number;
    status: string;
    message: string;
    response_note: string | null;
    created_at: string;
    alumni: { name: string | null; department: string | null; email: string | null; phone: string | null };
}

interface Props {
    profile: AlumniProfileData | null;
    defaultDepartment: string;
    incoming: IncomingRequest[];
    outgoing: OutgoingRequest[];
}

export default function AlumniProfilePage({ profile, defaultDepartment, incoming, outgoing }: Props) {
    const [tab, setTab] = useState<'profile' | 'incoming' | 'outgoing'>('profile');
    const [notes, setNotes] = useState<Record<number, string>>({});

    const form = useForm({
        department: profile?.department ?? defaultDepartment ?? '',
        graduation_year: profile?.graduation_year ?? new Date().getFullYear(),
        batch: profile?.batch ?? '',
        company: profile?.company ?? '',
        job_title: profile?.job_title ?? '',
        industry: profile?.industry ?? '',
        location: profile?.location ?? '',
        skills: profile?.skills ?? '',
        bio: profile?.bio ?? '',
        mentorship_available: profile?.mentorship_available ?? true,
        show_company: profile?.show_company ?? true,
        show_location: profile?.show_location ?? true,
        show_batch: profile?.show_batch ?? true,
    });

    function save(e: React.FormEvent) {
        e.preventDefault();
        form.post('/alumni/profile', { preserveScroll: true });
    }

    function respond(id: number, action: 'accept' | 'reject') {
        const label = action === 'accept' ? 'Accept' : 'Reject';
        if (!window.confirm(`${label} this mentorship request?`)) return;
        router.patch(`/mentorship-requests/${id}/${action}`, { response_note: notes[id] ?? '' }, { preserveScroll: true });
    }

    return (
        <>
            <Head title="My Alumni Profile & Requests" />

            <div className="flex flex-col gap-6 p-6">
                <Link href="/alumni" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
                    <ArrowLeft className="size-4" /> Back to Alumni Directory
                </Link>

                <PageBanner
                    title="My Alumni Profile & Mentorship"
                    subtitle="Register or update your alumni career profile, manage privacy settings, and track mentorship requests."
                >
                    {profile && <StatusBadge status={profile.verification_status} />}
                </PageBanner>

                {profile?.verification_status === 'rejected' && profile.rejection_reason && (
                    <div className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
                        Your profile was rejected: {profile.rejection_reason}. Edit and save to resubmit for verification.
                    </div>
                )}

                <div className="flex gap-2 border-b">
                    <button
                        type="button"
                        onClick={() => setTab('profile')}
                        className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${tab === 'profile' ? 'border-brand text-brand' : 'border-transparent text-muted-foreground'}`}
                    >
                        My Alumni Profile
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab('incoming')}
                        className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${tab === 'incoming' ? 'border-brand text-brand' : 'border-transparent text-muted-foreground'}`}
                    >
                        Incoming Requests ({incoming.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab('outgoing')}
                        className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${tab === 'outgoing' ? 'border-brand text-brand' : 'border-transparent text-muted-foreground'}`}
                    >
                        Sent Requests ({outgoing.length})
                    </button>
                </div>

                {tab === 'profile' && (
                    <form onSubmit={save} className="grid gap-4 rounded-xl border bg-card p-6 md:grid-cols-2">
                        <div>
                            <Label htmlFor="department">Department *</Label>
                            <Input id="department" value={form.data.department} onChange={(e) => form.setData('department', e.target.value)} />
                            {form.errors.department && <p className="text-xs text-destructive">{form.errors.department}</p>}
                        </div>
                        <div>
                            <Label htmlFor="graduation_year">Graduation Year *</Label>
                            <Input
                                id="graduation_year"
                                type="number"
                                value={form.data.graduation_year}
                                onChange={(e) => form.setData('graduation_year', Number(e.target.value))}
                            />
                            {form.errors.graduation_year && <p className="text-xs text-destructive">{form.errors.graduation_year}</p>}
                        </div>
                        <div>
                            <Label htmlFor="batch">Batch (e.g. Spring 2022)</Label>
                            <Input id="batch" value={form.data.batch} onChange={(e) => form.setData('batch', e.target.value)} />
                        </div>
                        <div>
                            <Label htmlFor="company">Company</Label>
                            <Input id="company" value={form.data.company} onChange={(e) => form.setData('company', e.target.value)} />
                        </div>
                        <div>
                            <Label htmlFor="job_title">Job Title</Label>
                            <Input id="job_title" value={form.data.job_title} onChange={(e) => form.setData('job_title', e.target.value)} />
                        </div>
                        <div>
                            <Label htmlFor="industry">Industry</Label>
                            <Input id="industry" value={form.data.industry} onChange={(e) => form.setData('industry', e.target.value)} />
                        </div>
                        <div>
                            <Label htmlFor="location">Location</Label>
                            <Input id="location" value={form.data.location} onChange={(e) => form.setData('location', e.target.value)} />
                        </div>
                        <div>
                            <Label htmlFor="skills">Skills (comma separated)</Label>
                            <Input id="skills" value={form.data.skills} onChange={(e) => form.setData('skills', e.target.value)} />
                        </div>
                        <div className="md:col-span-2">
                            <Label htmlFor="bio">Bio</Label>
                            <textarea
                                id="bio"
                                rows={3}
                                value={form.data.bio}
                                onChange={(e) => form.setData('bio', e.target.value)}
                                className="mt-1 w-full rounded-md border bg-background p-2 text-sm"
                            />
                        </div>

                        <div className="space-y-2 rounded-lg border bg-muted/30 p-4 md:col-span-2">
                            <p className="text-sm font-semibold">Mentorship & Privacy Settings</p>
                            <label className="flex items-center gap-2 text-sm">
                                <input type="checkbox" checked={form.data.mentorship_available} onChange={(e) => form.setData('mentorship_available', e.target.checked)} />
                                Available for student mentorship requests
                            </label>
                            <label className="flex items-center gap-2 text-sm">
                                <input type="checkbox" checked={form.data.show_company} onChange={(e) => form.setData('show_company', e.target.checked)} />
                                Show my company in the public directory
                            </label>
                            <label className="flex items-center gap-2 text-sm">
                                <input type="checkbox" checked={form.data.show_location} onChange={(e) => form.setData('show_location', e.target.checked)} />
                                Show my location in the public directory
                            </label>
                            <label className="flex items-center gap-2 text-sm">
                                <input type="checkbox" checked={form.data.show_batch} onChange={(e) => form.setData('show_batch', e.target.checked)} />
                                Show my batch in the public directory
                            </label>
                        </div>

                        <div className="flex items-center gap-3 md:col-span-2">
                            <Button type="submit" disabled={form.processing}>
                                {profile ? 'Save Changes' : 'Submit for Admin Verification'}
                            </Button>
                            {form.recentlySuccessful && <span className="text-sm text-brand">Saved!</span>}
                        </div>
                    </form>
                )}

                {tab === 'incoming' && (
                    <div className="space-y-3">
                        {incoming.length === 0 ? (
                            <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">No mentorship requests received yet.</p>
                        ) : (
                            incoming.map((req) => (
                                <div key={req.id} className="space-y-3 rounded-xl border bg-card p-5">
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div>
                                            <h3 className="font-semibold">{req.student.name}</h3>
                                            <p className="text-xs text-muted-foreground">
                                                {req.student.department} · ID {req.student.student_id} · {formatShortDate(req.created_at)}
                                            </p>
                                        </div>
                                        <StatusBadge status={req.status} />
                                    </div>
                                    <p className="text-sm">{req.message}</p>

                                    {req.status === 'accepted' && (
                                        <div className="flex flex-wrap gap-4 rounded-md bg-brand-soft p-3 text-sm">
                                            {req.student.email && <span className="flex items-center gap-1"><Mail className="size-4 text-brand" /> {req.student.email}</span>}
                                            {req.student.phone && <span className="flex items-center gap-1"><Phone className="size-4 text-brand" /> {req.student.phone}</span>}
                                        </div>
                                    )}

                                    {req.status === 'pending' && (
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Input
                                                value={notes[req.id] ?? ''}
                                                onChange={(e) => setNotes({ ...notes, [req.id]: e.target.value })}
                                                placeholder="Optional note..."
                                                className="max-w-xs"
                                            />
                                            <Button size="sm" onClick={() => respond(req.id, 'accept')}>Accept</Button>
                                            <Button size="sm" variant="destructive" onClick={() => respond(req.id, 'reject')}>Reject</Button>
                                        </div>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                )}

                {tab === 'outgoing' && (
                    <div className="space-y-3">
                        {outgoing.length === 0 ? (
                            <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">You have not sent any mentorship requests yet.</p>
                        ) : (
                            outgoing.map((req) => (
                                <div key={req.id} className="space-y-2 rounded-xl border bg-card p-5">
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div>
                                            <Link href={`/alumni/${req.alumni_profile_id}`} className="font-semibold hover:underline">
                                                {req.alumni.name}
                                            </Link>
                                            <p className="text-xs text-muted-foreground">
                                                {req.alumni.department} · Sent {formatShortDate(req.created_at)}
                                            </p>
                                        </div>
                                        <StatusBadge status={req.status} />
                                    </div>
                                    <p className="text-sm">{req.message}</p>
                                    {req.response_note && <p className="text-xs text-muted-foreground">Reply: {req.response_note}</p>}
                                    {req.status === 'accepted' && (
                                        <div className="flex flex-wrap gap-4 rounded-md bg-brand-soft p-3 text-sm">
                                            {req.alumni.email && <span className="flex items-center gap-1"><Mail className="size-4 text-brand" /> {req.alumni.email}</span>}
                                            {req.alumni.phone && <span className="flex items-center gap-1"><Phone className="size-4 text-brand" /> {req.alumni.phone}</span>}
                                        </div>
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
