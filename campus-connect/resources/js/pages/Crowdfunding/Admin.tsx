import { Head, Link, router, useForm } from '@inertiajs/react';
import { Building2, Check, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface CampaignRow {
    id: number;
    title: string;
    category: string;
    organizer_name: string;
    creator_name: string;
    target_amount: number;
    raised_amount: number;
    donors_count: number;
    deadline: string;
    status: string;
    admin_feedback?: string | null;
}

interface TransactionRow {
    id: number;
    transaction_id: string;
    receipt_reference?: string | null;
    campaign_title: string;
    donor_name: string;
    donor_phone?: string;
    student_id: string;
    payment_method: string;
    donor_note?: string | null;
    amount: number;
    status: string;
    date: string;
}

interface ClubRow {
    id: number;
    name: string;
    code: string;
    description?: string;
    representative_id?: number | null;
    representative?: { id: number; name: string; student_id: string } | null;
}

interface UserOption {
    id: number;
    name: string;
    student_id: string;
    department: string;
    role: string;
}

export default function CrowdfundingAdmin({
    campaigns,
    transactions,
    clubs,
    users,
    totals,
}: {
    campaigns: CampaignRow[];
    transactions: TransactionRow[];
    clubs: ClubRow[];
    users: UserOption[];
    totals: {
        overall_raised: number;
        total_donations: number;
        verified_count: number;
        failed_count: number;
        pending_count: number;
        pending_campaigns: number;
        approved_campaigns: number;
    };
}) {
    const [tab, setTab] = useState<'campaigns' | 'transactions' | 'clubs'>('campaigns');
    const [rejectReason, setRejectReason] = useState<Record<number, string>>({});

    const clubForm = useForm({
        name: '',
        code: '',
        description: '',
        representative_id: '',
    });

    const approve = (id: number) => router.patch(`/admin/crowdfunding/${id}/approve`);
    const suspend = (id: number) => router.patch(`/admin/crowdfunding/${id}/suspend`);
    const reject = (id: number) => {
        const reason = rejectReason[id] || 'Does not meet campaign guidelines.';
        router.patch(`/admin/crowdfunding/${id}/reject`, { admin_feedback: reason });
    };

    const submitClub = (e: React.FormEvent) => {
        e.preventDefault();
        clubForm.post('/admin/clubs', { onSuccess: () => clubForm.reset() });
    };

    const assignRep = (clubId: number, repId: string) => {
        router.patch(`/admin/clubs/${clubId}/representative`, {
            representative_id: repId || null,
        });
    };

    return (
        <>
            <Head title="Crowdfunding & Clubs Admin" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <ShieldCheck className="size-6 text-[var(--brand)]" />
                        <h1 className="text-2xl font-bold">Crowdfunding & Clubs Admin</h1>
                    </div>
                    <Button variant="outline" asChild>
                        <Link href="/crowdfunding">View Public Hub</Link>
                    </Button>
                </div>

                {/* Totals */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                        <p className="text-xs text-slate-500">Total Amount Donated</p>
                        <p className="mt-1 text-2xl font-bold text-[#E2136E]">৳{totals.overall_raised.toLocaleString()}</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                        <p className="text-xs text-slate-500">Total Donations</p>
                        <p className="mt-1 text-2xl font-bold">{totals.total_donations}</p>
                        <p className="text-[11px] text-slate-500">
                            {totals.verified_count} successful • {totals.failed_count} failed • {totals.pending_count} pending
                        </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                        <p className="text-xs text-slate-500">Pending Campaigns</p>
                        <p className="mt-1 text-2xl font-bold text-amber-600">{totals.pending_campaigns}</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                        <p className="text-xs text-slate-500">Approved Campaigns</p>
                        <p className="mt-1 text-2xl font-bold text-emerald-600">{totals.approved_campaigns}</p>
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
                    {(['campaigns', 'transactions', 'clubs'] as const).map((t) => (
                        <button
                            key={t}
                            type="button"
                            onClick={() => setTab(t)}
                            className={`rounded-lg px-4 py-1.5 text-sm font-semibold capitalize ${tab === t ? 'bg-[var(--brand)] text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}
                        >
                            {t === 'clubs' ? 'Clubs & Reps' : t === 'transactions' ? `Donation History (${transactions.length})` : t}
                        </button>
                    ))}
                </div>

                {tab === 'campaigns' && (
                    <div className="space-y-3">
                        {campaigns.map((c) => (
                            <div
                                key={c.id}
                                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                            >
                                <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-bold uppercase dark:bg-slate-800">
                                                {c.status}
                                            </span>
                                            <span className="text-xs text-slate-500">{c.category}</span>
                                        </div>
                                        <Link href={`/crowdfunding/${c.id}`} className="mt-1 block font-bold hover:text-[var(--brand)]">
                                            {c.title}
                                        </Link>
                                        <p className="text-xs text-slate-500">
                                            Organizer: {c.organizer_name} (submitted by {c.creator_name}) • ৳{c.raised_amount.toLocaleString()} / ৳{c.target_amount.toLocaleString()} • {c.donors_count} donors • Deadline: {c.deadline}
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        {c.status === 'pending' && (
                                            <>
                                                <Input
                                                    className="h-8 w-48 text-xs"
                                                    placeholder="Rejection reason..."
                                                    value={rejectReason[c.id] ?? ''}
                                                    onChange={(e) => setRejectReason({ ...rejectReason, [c.id]: e.target.value })}
                                                />
                                                <Button size="sm" onClick={() => approve(c.id)} className="bg-emerald-600 text-white hover:bg-emerald-700">
                                                    <Check className="mr-1 size-3.5" /> Approve
                                                </Button>
                                                <Button size="sm" variant="destructive" onClick={() => reject(c.id)}>
                                                    <X className="mr-1 size-3.5" /> Reject
                                                </Button>
                                            </>
                                        )}
                                        {c.status === 'approved' && (
                                            <Button size="sm" variant="outline" onClick={() => suspend(c.id)}>
                                                Suspend
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {tab === 'transactions' && (
                    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/50">
                                <tr>
                                    <th className="px-4 py-3">Transaction / Receipt</th>
                                    <th className="px-4 py-3">Campaign</th>
                                    <th className="px-4 py-3">Donor &amp; Phone</th>
                                    <th className="px-4 py-3">Method</th>
                                    <th className="px-4 py-3">Amount</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">Date</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {transactions.map((t) => (
                                    <tr key={t.id}>
                                        <td className="px-4 py-3 font-mono text-xs">
                                            <p>{t.transaction_id}</p>
                                            {t.receipt_reference && (
                                                <p className="text-[11px] text-slate-400">{t.receipt_reference}</p>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-xs font-medium">
                                            <p>{t.campaign_title}</p>
                                            {t.donor_note && (
                                                <p className="text-[11px] text-slate-400 italic">&ldquo;{t.donor_note}&rdquo;</p>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-xs">
                                            <p>{t.donor_name} {t.student_id ? `(${t.student_id})` : ''}</p>
                                            <p className="font-mono text-[11px] text-slate-400">{t.donor_phone}</p>
                                        </td>
                                        <td className="px-4 py-3 text-xs font-semibold text-[#E2136E]">{t.payment_method}</td>
                                        <td className="px-4 py-3 text-xs font-bold">৳{t.amount.toLocaleString()}</td>
                                        <td className="px-4 py-3">
                                            <span
                                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                                    t.status === 'successful' || t.status === 'verified'
                                                        ? 'bg-emerald-100 text-emerald-700'
                                                        : t.status === 'failed'
                                                          ? 'bg-red-100 text-red-700'
                                                          : 'bg-amber-100 text-amber-800'
                                                }`}
                                            >
                                                {t.status}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-xs text-slate-500">{t.date}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {tab === 'clubs' && (
                    <div className="grid gap-6 lg:grid-cols-12">
                        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
                            <div className="mb-4 flex items-center gap-2">
                                <Building2 className="size-5 text-[var(--brand)]" />
                                <h2 className="font-bold">Create Official Club</h2>
                            </div>
                            <form onSubmit={submitClub} className="space-y-3">
                                <div>
                                    <Label htmlFor="club-name">Club Name</Label>
                                    <Input
                                        id="club-name"
                                        value={clubForm.data.name}
                                        onChange={(e) => clubForm.setData('name', e.target.value)}
                                        required
                                    />
                                    <InputError message={clubForm.errors.name} />
                                </div>
                                <div>
                                    <Label htmlFor="club-code">Club Code</Label>
                                    <Input
                                        id="club-code"
                                        placeholder="e.g., CC-ROBO"
                                        value={clubForm.data.code}
                                        onChange={(e) => clubForm.setData('code', e.target.value)}
                                        required
                                    />
                                    <InputError message={clubForm.errors.code} />
                                </div>
                                <div>
                                    <Label htmlFor="club-desc">Description</Label>
                                    <textarea
                                        id="club-desc"
                                        rows={2}
                                        value={clubForm.data.description}
                                        onChange={(e) => clubForm.setData('description', e.target.value)}
                                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="club-rep">Assign Representative</Label>
                                    <select
                                        id="club-rep"
                                        value={clubForm.data.representative_id}
                                        onChange={(e) => clubForm.setData('representative_id', e.target.value)}
                                        className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                                    >
                                        <option value="">None yet</option>
                                        {users.map((u) => (
                                            <option key={u.id} value={u.id}>
                                                {u.name} ({u.student_id})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <Button type="submit" disabled={clubForm.processing} className="w-full">
                                    Create Club
                                </Button>
                            </form>
                        </div>

                        <div className="space-y-3 lg:col-span-8">
                            {clubs.map((club) => (
                                <div key={club.id} className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
                                    <div>
                                        <p className="font-bold">
                                            {club.name} <span className="text-xs font-normal text-slate-500">({club.code})</span>
                                        </p>
                                        <p className="text-xs text-slate-500">{club.description}</p>
                                    </div>
                                    <select
                                        value={club.representative_id ?? ''}
                                        onChange={(e) => assignRep(club.id, e.target.value)}
                                        className="h-9 rounded-md border border-input bg-background px-3 text-xs"
                                    >
                                        <option value="">Unassigned</option>
                                        {users.map((u) => (
                                            <option key={u.id} value={u.id}>
                                                {u.name} ({u.student_id})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

CrowdfundingAdmin.layout = {
    breadcrumbs: [
        { title: 'Admin', href: '/admin' },
        { title: 'Crowdfunding & Clubs', href: '/admin/crowdfunding' },
    ],
};
