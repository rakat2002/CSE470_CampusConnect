import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { formatShortDate, PageBanner, StatusBadge } from '@/components/member4-ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface ProfileRow {
    id: number;
    name: string | null;
    email: string | null;
    student_id: string | null;
    department: string;
    graduation_year: number;
    batch: string | null;
    company: string | null;
    job_title: string | null;
    industry: string | null;
    location: string | null;
    verification_status: string;
    rejection_reason: string | null;
    is_hidden: boolean;
    created_at: string;
}

export default function AdminAlumniPage({ profiles }: { profiles: ProfileRow[] }) {
    const [reasons, setReasons] = useState<Record<number, string>>({});

    function verify(id: number) {
        if (!window.confirm('Verify this alumni profile?')) return;
        router.patch(`/admin/alumni/${id}/verify`, {}, { preserveScroll: true });
    }

    function reject(id: number) {
        const reason = (reasons[id] ?? '').trim();
        if (reason.length < 5) {
            window.alert('Please enter a rejection reason (at least 5 characters).');
            return;
        }
        router.patch(`/admin/alumni/${id}/reject`, { rejection_reason: reason }, { preserveScroll: true });
    }

    return (
        <>
            <Head title="Verify Alumni Profiles" />

            <div className="flex flex-col gap-6 p-6">
                <Link href="/alumni" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
                    <ArrowLeft className="size-4" /> Back to Alumni Directory
                </Link>

                <PageBanner
                    title="Alumni Verification (Admin)"
                    subtitle="Approve or reject alumni profiles before they appear in the public directory."
                />

                {profiles.length === 0 ? (
                    <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">No alumni profiles submitted yet.</p>
                ) : (
                    <div className="space-y-4">
                        {profiles.map((p) => (
                            <div key={p.id} className="space-y-3 rounded-xl border bg-card p-5">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div>
                                        <h2 className="font-semibold">{p.name}</h2>
                                        <p className="text-xs text-muted-foreground">
                                            {p.email} · ID {p.student_id} · {p.department} ({p.graduation_year}{p.batch ? `, ${p.batch}` : ''}) · Submitted {formatShortDate(p.created_at)}
                                        </p>
                                    </div>
                                    <div className="flex gap-2">
                                        {p.is_hidden && <StatusBadge status="hidden" />}
                                        <StatusBadge status={p.verification_status} />
                                    </div>
                                </div>

                                <p className="text-sm text-muted-foreground">
                                    {[p.job_title, p.company, p.industry, p.location].filter(Boolean).join(' · ') || 'No career details added'}
                                </p>

                                {p.rejection_reason && (
                                    <p className="text-xs text-destructive">Rejection reason: {p.rejection_reason}</p>
                                )}

                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                    {p.verification_status !== 'verified' && (
                                        <Button size="sm" onClick={() => verify(p.id)}>Verify</Button>
                                    )}
                                    <Input
                                        value={reasons[p.id] ?? ''}
                                        onChange={(e) => setReasons({ ...reasons, [p.id]: e.target.value })}
                                        placeholder="Rejection reason..."
                                        className="max-w-xs"
                                    />
                                    <Button size="sm" variant="destructive" onClick={() => reject(p.id)}>Reject</Button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}
