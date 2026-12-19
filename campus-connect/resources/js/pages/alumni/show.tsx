import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, Briefcase, Flag, Mail, MapPin, Phone } from 'lucide-react';
import { formatShortDate, PageBanner, reportItem, StatusBadge } from '@/components/member4-ui';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

interface Profile {
    id: number;
    user_id: number;
    name: string;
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
    verification_status: string;
    rejection_reason: string | null;
    email: string | null;
    phone: string | null;
}

interface Props {
    profile: Profile;
    isOwner: boolean;
    isAdmin: boolean;
    canSeeContact: boolean;
    myRequest: {
        id: number;
        status: string;
        message: string;
        response_note: string | null;
        created_at: string;
    } | null;
}

export default function AlumniShow({ profile, isOwner, canSeeContact, myRequest }: Props) {
    const { errors } = usePage().props as unknown as { errors: Record<string, string> };
    const form = useForm({ message: '' });

    function submit(e: React.FormEvent) {
        e.preventDefault();
        form.post(`/alumni/${profile.id}/mentorship-requests`, {
            preserveScroll: true,
            onSuccess: () => form.reset(),
        });
    }

    const hasActiveRequest = myRequest && (myRequest.status === 'pending' || myRequest.status === 'accepted');

    return (
        <>
            <Head title={`${profile.name} — Alumni`} />

            <div className="flex flex-col gap-6 p-6">
                <Link href="/alumni" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
                    <ArrowLeft className="size-4" /> Back to Alumni Directory
                </Link>

                <PageBanner
                    title={profile.name}
                    subtitle={`${profile.department} · Class of ${profile.graduation_year}${profile.batch ? ` (${profile.batch})` : ''}`}
                >
                    <StatusBadge status={profile.verification_status} />
                    <StatusBadge
                        status={profile.mentorship_available ? 'available' : 'closed'}
                        label={profile.mentorship_available ? 'Mentorship Open' : 'Not Mentoring'}
                    />
                </PageBanner>

                {(errors.alumni || errors.report) && (
                    <div className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
                        {errors.alumni ?? errors.report}
                    </div>
                )}

                {profile.verification_status === 'rejected' && profile.rejection_reason && (
                    <div className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
                        Verification rejected: {profile.rejection_reason}
                    </div>
                )}

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="space-y-4 rounded-xl border bg-card p-6 lg:col-span-2">
                        <h2 className="text-lg font-semibold">Career Profile</h2>

                        {(profile.job_title || profile.company) && (
                            <p className="flex items-center gap-2 text-sm">
                                <Briefcase className="size-4 text-brand" />
                                {[profile.job_title, profile.company].filter(Boolean).join(' at ')}
                            </p>
                        )}
                        {profile.industry && <p className="text-sm"><span className="font-medium">Industry:</span> {profile.industry}</p>}
                        {profile.location && (
                            <p className="flex items-center gap-2 text-sm">
                                <MapPin className="size-4 text-brand" /> {profile.location}
                            </p>
                        )}
                        {profile.skills && <p className="text-sm"><span className="font-medium">Skills:</span> {profile.skills}</p>}
                        {profile.bio && (
                            <div className="pt-2">
                                <h3 className="text-sm font-medium">About</h3>
                                <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{profile.bio}</p>
                            </div>
                        )}

                        <div className="border-t pt-4">
                            <h3 className="text-sm font-semibold">Contact Details</h3>
                            {canSeeContact ? (
                                <div className="mt-2 space-y-1 text-sm">
                                    {profile.email && (
                                        <p className="flex items-center gap-2"><Mail className="size-4 text-brand" /> {profile.email}</p>
                                    )}
                                    {profile.phone ? (
                                        <p className="flex items-center gap-2"><Phone className="size-4 text-brand" /> {profile.phone}</p>
                                    ) : (
                                        <p className="text-muted-foreground">No phone number saved.</p>
                                    )}
                                </div>
                            ) : (
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Email and phone number are shared only after your mentorship request is accepted.
                                </p>
                            )}
                        </div>

                        {!isOwner && (
                            <div className="border-t pt-4">
                                <Button type="button" variant="outline" size="sm" onClick={() => reportItem('alumni_profile', profile.id)}>
                                    <Flag /> Report Fake Profile
                                </Button>
                            </div>
                        )}
                    </div>

                    <div className="space-y-4 rounded-xl border bg-card p-6">
                        <h2 className="text-lg font-semibold">Mentorship Request</h2>

                        {isOwner ? (
                            <div className="space-y-3 text-sm text-muted-foreground">
                                <p>This is your profile. Edit your details or respond to incoming mentorship requests from your profile page.</p>
                                <Button asChild className="w-full">
                                    <Link href="/alumni/profile">Manage Profile & Requests</Link>
                                </Button>
                            </div>
                        ) : (
                            <>
                                {myRequest && (
                                    <div className="space-y-2 rounded-lg border bg-muted/40 p-3 text-sm">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="font-medium">Your latest request</span>
                                            <StatusBadge status={myRequest.status} />
                                        </div>
                                        <p className="text-xs text-muted-foreground">Sent {formatShortDate(myRequest.created_at)}</p>
                                        <p>{myRequest.message}</p>
                                        {myRequest.response_note && (
                                            <p className="border-t pt-2 text-xs text-muted-foreground">
                                                <span className="font-medium text-foreground">Reply:</span> {myRequest.response_note}
                                            </p>
                                        )}
                                    </div>
                                )}

                                {!hasActiveRequest && profile.mentorship_available && profile.verification_status === 'verified' && (
                                    <form onSubmit={submit} className="space-y-3">
                                        <div>
                                            <Label htmlFor="message">Introduce yourself and what guidance you need</Label>
                                            <textarea
                                                id="message"
                                                value={form.data.message}
                                                onChange={(e) => form.setData('message', e.target.value)}
                                                rows={4}
                                                className="mt-1 w-full rounded-md border bg-background p-2 text-sm"
                                                placeholder="Hi! I'm a CSE junior interested in backend engineering..."
                                            />
                                            {form.errors.message && <p className="mt-1 text-xs text-destructive">{form.errors.message}</p>}
                                        </div>
                                        <Button type="submit" disabled={form.processing} className="w-full">
                                            Send Mentorship Request
                                        </Button>
                                    </form>
                                )}

                                {!profile.mentorship_available && !hasActiveRequest && (
                                    <p className="text-sm text-muted-foreground">
                                        This alumnus is currently not accepting new mentorship requests.
                                    </p>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
