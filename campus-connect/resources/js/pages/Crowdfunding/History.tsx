import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Download, History } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface DonationRow {
    id: number;
    campaign_id: number;
    campaign_title: string;
    campaign_category: string;
    donor_name: string;
    donor_phone?: string | null;
    amount: number;
    transaction_id: string;
    receipt_reference?: string | null;
    payment_method: string;
    donor_note?: string | null;
    status: string;
    payment_date: string;
    can_download_receipt: boolean;
}

const badgeStyles: Record<string, string> = {
    successful: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
    verified: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
    pending: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
    failed: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
};

export default function CrowdfundingHistory({
    donations,
    totalContributed,
}: {
    donations: DonationRow[];
    totalContributed: number;
}) {
    return (
        <>
            <Head title="My Donation History" />

            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <Link
                            href="/crowdfunding"
                            className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[var(--brand)] dark:text-slate-300"
                        >
                            <ArrowLeft className="size-4" />
                            Back to Crowdfunding Hub
                        </Link>
                        <div className="flex items-center gap-2">
                            <History className="size-6 text-[#E2136E]" />
                            <h1 className="text-2xl font-bold">My Donation History</h1>
                        </div>
                    </div>

                    <div className="rounded-xl border border-pink-200 bg-pink-50 px-5 py-3 text-right dark:border-pink-900 dark:bg-pink-950/30">
                        <p className="text-xs font-medium text-pink-700 dark:text-pink-300">
                            Total Successful Contributions
                        </p>
                        <p className="text-2xl font-extrabold text-[#E2136E]">
                            ৳{totalContributed.toLocaleString()}
                        </p>
                    </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                    {donations.length === 0 ? (
                        <div className="p-12 text-center text-sm text-slate-500">
                            You have not made any donations yet.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold tracking-wider text-slate-500 uppercase dark:border-slate-800 dark:bg-slate-800/50">
                                    <tr>
                                        <th className="px-4 py-3">Campaign</th>
                                        <th className="px-4 py-3">Method &amp; Phone</th>
                                        <th className="px-4 py-3">Transaction / Receipt</th>
                                        <th className="px-4 py-3">Amount</th>
                                        <th className="px-4 py-3">Date</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3 text-right">Receipt</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {donations.map((d) => (
                                        <tr key={d.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                                            <td className="px-4 py-3">
                                                <Link
                                                    href={`/crowdfunding/${d.campaign_id}`}
                                                    className="font-semibold hover:text-[var(--brand)] hover:underline"
                                                >
                                                    {d.campaign_title}
                                                </Link>
                                                <p className="text-xs text-slate-500">{d.campaign_category}</p>
                                                {d.donor_note && (
                                                    <p className="mt-0.5 text-[11px] text-slate-400 italic">&ldquo;{d.donor_note}&rdquo;</p>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-xs">
                                                <p className="font-semibold text-[#E2136E]">{d.payment_method}</p>
                                                {d.donor_phone && <p className="font-mono text-slate-500">{d.donor_phone}</p>}
                                            </td>
                                            <td className="px-4 py-3 font-mono text-xs">
                                                <p>{d.transaction_id}</p>
                                                {d.receipt_reference && (
                                                    <p className="text-[11px] text-slate-500">{d.receipt_reference}</p>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 font-bold">৳{d.amount.toLocaleString()}</td>
                                            <td className="px-4 py-3 text-xs text-slate-500">{d.payment_date}</td>
                                            <td className="px-4 py-3">
                                                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${badgeStyles[d.status] ?? 'bg-slate-100'}`}>
                                                    {d.status}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                {d.can_download_receipt ? (
                                                    <Button variant="outline" size="sm" asChild>
                                                        <a href={`/crowdfunding/donations/${d.id}/receipt`}>
                                                            <Download className="mr-1.5 size-3.5" />
                                                            PDF
                                                        </a>
                                                    </Button>
                                                ) : (
                                                    <span className="text-xs text-slate-400">—</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}

CrowdfundingHistory.layout = {
    breadcrumbs: [
        { title: 'Crowdfunding Hub', href: '/crowdfunding' },
        { title: 'Donation History', href: '/crowdfunding/history' },
    ],
};
