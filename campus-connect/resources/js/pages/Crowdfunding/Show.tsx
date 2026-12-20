import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    Calendar,
    CheckCircle2,
    Download,
    Flag,
    HandHeart,
    Heart,
    Loader2,
    Megaphone,
    RefreshCw,
    Smartphone,
    Users,
    XCircle,
} from 'lucide-react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Campaign {
    id: number;
    title: string;
    description: string;
    category: string;
    beneficiary_info: string;
    target_amount: number;
    raised_amount: number;
    progress_percent: number;
    donors_count: number;
    deadline: string;
    days_left: number | null;
    is_expired: boolean;
    cover_image_url: string | null;
    status: string;
    admin_feedback?: string | null;
    organizer_name: string;
    organizer_type: string;
    organizer_department: string;
    created_at: string;
}

interface UpdateItem {
    id: number;
    title: string;
    body: string;
    author: string;
    created_at: string;
}

interface DonorItem {
    id: number;
    donor_name: string;
    department: string;
    amount: number;
    note?: string | null;
    payment_method?: string;
    verified_at: string;
}

interface SimulationResult {
    status: 'successful' | 'failed';
    message: string;
    donation?: {
        id: number;
        donor_name: string;
        donor_phone: string;
        amount: number;
        transaction_id: string;
        receipt_reference: string | null;
        payment_method: string;
        donor_note?: string | null;
        status: string;
        receipt_url: string | null;
        timestamp: string;
    };
}

function generateTxnId(): string {
    const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `TXN-${rand}`;
}

export default function CrowdfundingShow({
    campaign,
    updates,
    recentDonors,
    canManage,
    canDonate,
    demoRecipientNumber,
    userPhone,
}: {
    campaign: Campaign;
    updates: UpdateItem[];
    recentDonors: DonorItem[];
    canManage: boolean;
    canDonate: boolean;
    demoRecipientNumber: string;
    userPhone?: string;
}) {
    const [showReport, setShowReport] = useState(false);

    // Step 1-3 states on the donation card
    const [amount, setAmount] = useState('500');
    const [donorNote, setDonorNote] = useState('');
    const [paymentMethod, setPaymentMethod] = useState<'bkash'>('bkash');
    const [cardError, setCardError] = useState<string | null>(null);

    // bKash Demo Modal states
    const [modalOpen, setModalOpen] = useState(false);
    const [donorPhone, setDonorPhone] = useState(userPhone || '01712345678');
    const [transactionId, setTransactionId] = useState(generateTxnId);
    const [modalErrors, setModalErrors] = useState<Record<string, string>>({});
    const [processing, setProcessing] = useState(false);
    const [result, setResult] = useState<SimulationResult | null>(null);

    const updateForm = useForm({
        title: '',
        body: '',
    });

    const reportForm = useForm({
        type: 'crowdfunding_campaign',
        id: campaign.id,
        reason: '',
    });

    const openBkashModal = (e: React.FormEvent) => {
        e.preventDefault();
        setCardError(null);

        const numericAmt = Number(amount);
        if (!Number.isFinite(numericAmt) || numericAmt < 10) {
            setCardError('Please enter a valid donation amount of at least ৳10.');
            return;
        }

        setModalErrors({});
        setResult(null);
        setTransactionId(generateTxnId());
        setModalOpen(true);
    };

    const submitSimulatedBkash = async (simulateOutcome: 'success' | 'failed') => {
        const clientErrors: Record<string, string> = {};
        const cleanPhone = donorPhone.trim();
        const cleanTxn = transactionId.trim();

        if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
            clientErrors.donor_phone = 'Enter a valid 11-digit Bangladeshi mobile number (e.g. 01712345678).';
        }
        if (!/^[A-Za-z0-9_-]{6,40}$/.test(cleanTxn)) {
            clientErrors.transaction_id = 'Transaction ID must be 6–40 letters, numbers, hyphens, or underscores.';
        }

        if (Object.keys(clientErrors).length > 0) {
            setModalErrors(clientErrors);
            return;
        }

        setProcessing(true);
        setModalErrors({});

        const xsrfMatch = document.cookie.match(/XSRF-TOKEN=([^;]+)/);
        const xsrfToken = xsrfMatch ? decodeURIComponent(xsrfMatch[1]) : '';

        try {
            const response = await fetch(`/crowdfunding/${campaign.id}/donate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-XSRF-TOKEN': xsrfToken,
                },
                body: JSON.stringify({
                    amount: Number(amount),
                    donor_note: donorNote.trim() || null,
                    payment_method: paymentMethod,
                    donor_phone: cleanPhone,
                    transaction_id: cleanTxn,
                    simulate_outcome: simulateOutcome,
                }),
            });

            const data = await response.json();

            if (response.status === 422 && data.errors) {
                const flatErrors: Record<string, string> = {};
                for (const [k, v] of Object.entries(data.errors)) {
                    flatErrors[k] = Array.isArray(v) ? String(v[0]) : String(v);
                }
                setModalErrors(flatErrors);
                setProcessing(false);
                return;
            }

            if (data.status === 'successful') {
                setResult({
                    status: 'successful',
                    message: data.message,
                    donation: data.donation,
                });
                setDonorNote('');
                router.reload({ only: ['campaign', 'recentDonors'] });
            } else {
                setResult({
                    status: 'failed',
                    message: data.message || 'bKash payment failed.',
                    donation: data.donation,
                });
            }
        } catch {
            setModalErrors({
                general: 'Network error while simulating payment. Please try again.',
            });
        } finally {
            setProcessing(false);
        }
    };

    const submitUpdate = (e: React.FormEvent) => {
        e.preventDefault();
        updateForm.post(`/crowdfunding/${campaign.id}/updates`, {
            onSuccess: () => updateForm.reset(),
        });
    };

    const submitReport = (e: React.FormEvent) => {
        e.preventDefault();
        reportForm.post('/content-reports', {
            onSuccess: () => {
                reportForm.reset('reason');
                setShowReport(false);
            },
        });
    };

    return (
        <>
            <Head title={campaign.title} />

            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                        href="/crowdfunding"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[var(--brand)] dark:text-slate-300"
                    >
                        <ArrowLeft className="size-4" />
                        Back to Campaigns
                    </Link>

                    <button
                        type="button"
                        onClick={() => setShowReport(!showReport)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-600"
                    >
                        <Flag className="size-3.5" />
                        Report Campaign
                    </button>
                </div>

                {showReport && (
                    <form
                        onSubmit={submitReport}
                        className="rounded-xl border border-red-200 bg-red-50/60 p-4 dark:border-red-900 dark:bg-red-950/30"
                    >
                        <Label htmlFor="reason">Reason for reporting this campaign</Label>
                        <div className="mt-2 flex gap-2">
                            <Input
                                id="reason"
                                value={reportForm.data.reason}
                                onChange={(e) => reportForm.setData('reason', e.target.value)}
                                placeholder="Describe why this campaign seems suspicious or inappropriate..."
                                required
                            />
                            <Button type="submit" variant="destructive" disabled={reportForm.processing}>
                                Submit Report
                            </Button>
                        </div>
                        <InputError message={(reportForm.errors as Record<string, string>).report || reportForm.errors.reason} />
                    </form>
                )}

                <div className="grid gap-6 lg:grid-cols-12">
                    {/* Left: Details & Updates */}
                    <div className="space-y-6 lg:col-span-8">
                        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                            {campaign.cover_image_url ? (
                                <img
                                    src={campaign.cover_image_url}
                                    alt={campaign.title}
                                    className="max-h-80 w-full object-cover"
                                />
                            ) : (
                                <div className="flex h-48 items-center justify-center bg-gradient-to-br from-rose-100 to-pink-50 dark:from-rose-950/40 dark:to-slate-800">
                                    <HandHeart className="size-16 text-rose-500/70" />
                                </div>
                            )}

                            <div className="p-6">
                                <div className="mb-3 flex flex-wrap items-center gap-2">
                                    <Badge variant="secondary">{campaign.category}</Badge>
                                    <Badge variant={campaign.status === 'approved' ? 'default' : 'outline'}>
                                        {campaign.status.toUpperCase()}
                                    </Badge>
                                    <span className="text-xs text-slate-500">
                                        {campaign.organizer_type}: <strong>{campaign.organizer_name}</strong> ({campaign.organizer_department})
                                    </span>
                                </div>

                                <h1 className="text-2xl font-bold">{campaign.title}</h1>
                                <p className="mt-4 text-sm leading-relaxed whitespace-pre-line text-slate-700 dark:text-slate-300">
                                    {campaign.description}
                                </p>

                                <div className="mt-5 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                                    <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                                        Beneficiary Information
                                    </p>
                                    <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">
                                        {campaign.beneficiary_info}
                                    </p>
                                </div>

                                {campaign.admin_feedback && (
                                    <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                                        <strong>Admin Note:</strong> {campaign.admin_feedback}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Progress Updates */}
                        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                            <div className="mb-4 flex items-center gap-2">
                                <Megaphone className="size-5 text-[var(--brand)]" />
                                <h2 className="text-lg font-bold">Campaign Updates ({updates.length})</h2>
                            </div>

                            {canManage && (
                                <form onSubmit={submitUpdate} className="mb-6 space-y-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50">
                                    <p className="text-xs font-bold uppercase text-slate-500">Post Progress Update</p>
                                    <Input
                                        placeholder="Update headline..."
                                        value={updateForm.data.title}
                                        onChange={(e) => updateForm.setData('title', e.target.value)}
                                        required
                                    />
                                    <textarea
                                        rows={3}
                                        placeholder="Share progress with your donors..."
                                        value={updateForm.data.body}
                                        onChange={(e) => updateForm.setData('body', e.target.value)}
                                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                        required
                                    />
                                    <InputError message={updateForm.errors.title || updateForm.errors.body} />
                                    <Button type="submit" size="sm" disabled={updateForm.processing}>
                                        Publish Update
                                    </Button>
                                </form>
                            )}

                            {updates.length === 0 ? (
                                <p className="text-sm text-slate-500">No updates published yet.</p>
                            ) : (
                                <div className="space-y-4">
                                    {updates.map((u) => (
                                        <div key={u.id} className="border-l-2 border-[var(--brand)] pl-4">
                                            <p className="text-sm font-bold">{u.title}</p>
                                            <p className="text-[11px] text-slate-500">
                                                Posted by {u.author} • {u.created_at}
                                            </p>
                                            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                                                {u.body}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right: Donation Card & Donors */}
                    <div className="space-y-6 lg:col-span-4">
                        <div className="sticky top-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                            <p className="text-3xl font-extrabold text-[#E2136E]">
                                ৳{campaign.raised_amount.toLocaleString()}
                            </p>
                            <p className="text-xs text-slate-500">
                                raised of ৳{campaign.target_amount.toLocaleString()} goal
                            </p>

                            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                <div
                                    className="h-full rounded-full bg-[#E2136E] transition-all"
                                    style={{ width: `${campaign.progress_percent}%` }}
                                />
                            </div>

                            <div className="mt-3 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                                <span className="inline-flex items-center gap-1 font-semibold">
                                    <Users className="size-3.5" />
                                    {campaign.donors_count} donors
                                </span>
                                <span className="inline-flex items-center gap-1">
                                    <Calendar className="size-3.5" />
                                    {campaign.is_expired
                                        ? 'Deadline passed'
                                        : `${Math.max(0, campaign.days_left ?? 0)} days left (${campaign.deadline})`}
                                </span>
                            </div>

                            <hr className="my-5 border-slate-200 dark:border-slate-800" />

                            {canDonate ? (
                                <form onSubmit={openBkashModal} className="space-y-3.5">
                                    <div className="flex items-center justify-between">
                                        <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                                            Make a Donation
                                        </p>
                                        <span className="rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-bold text-[#E2136E] dark:bg-pink-950/60">
                                            BKASH
                                        </span>
                                    </div>

                                    {/* Step 1: Select Amount */}
                                    <div className="flex flex-wrap gap-2">
                                        {['100', '500', '1000', '2000'].map((amt) => (
                                            <button
                                                key={amt}
                                                type="button"
                                                onClick={() => {
                                                    setAmount(amt);
                                                    setCardError(null);
                                                }}
                                                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                                                    amount === amt
                                                        ? 'border-[#E2136E] bg-pink-50 text-[#E2136E] dark:bg-pink-950/50 dark:text-pink-300'
                                                        : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700'
                                                }`}
                                            >
                                                ৳{amt}
                                            </button>
                                        ))}
                                    </div>

                                    <div>
                                        <Label htmlFor="amount">Donation Amount (BDT, min ৳10)</Label>
                                        <Input
                                            id="amount"
                                            type="number"
                                            min={10}
                                            value={amount}
                                            onChange={(e) => {
                                                setAmount(e.target.value);
                                                setCardError(null);
                                            }}
                                            required
                                        />
                                        <InputError message={cardError ?? undefined} />
                                    </div>

                                    {/* Step 2: Optional Support Message */}
                                    <div>
                                        <Label htmlFor="donor_note">Support Message (optional)</Label>
                                        <Input
                                            id="donor_note"
                                            value={donorNote}
                                            onChange={(e) => setDonorNote(e.target.value)}
                                            placeholder="Wishing you the best!"
                                            maxLength={250}
                                        />
                                    </div>

                                    {/* Step 3: Select bKash */}
                                    <div>
                                        <Label className="mb-1.5 block text-xs">Payment Method</Label>
                                        <button
                                            type="button"
                                            onClick={() => setPaymentMethod('bkash')}
                                            className={`flex w-full items-center justify-between rounded-xl border-2 px-3.5 py-2.5 text-left transition ${
                                                paymentMethod === 'bkash'
                                                    ? 'border-[#E2136E] bg-pink-50/70 dark:bg-pink-950/30'
                                                    : 'border-slate-200 dark:border-slate-700'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2.5">
                                                <div className="flex size-8 items-center justify-center rounded-lg bg-[#E2136E] text-white">
                                                    <Smartphone className="size-4" />
                                                </div>
                                                <div>
                                                    <p className="text-sm font-bold text-[#E2136E]">bKash</p>
                                                    <p className="text-[11px] text-slate-500">
                                                        Instant mobile wallet checkout
                                                    </p>
                                                </div>
                                            </div>
                                            <CheckCircle2 className="size-4 text-[#E2136E]" />
                                        </button>
                                    </div>

                                    <Button
                                        type="submit"
                                        className="w-full bg-[#E2136E] text-white hover:bg-[#c81060]"
                                    >
                                        <Heart className="mr-1.5 size-4" />
                                        Donate ৳{Number(amount || 0).toLocaleString()} with bKash
                                    </Button>
                                </form>
                            ) : (
                                <div className="rounded-xl bg-slate-100 p-4 text-center text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                    {campaign.is_expired
                                        ? 'This campaign deadline has passed. New donations are disabled.'
                                        : 'This campaign is not currently accepting donations.'}
                                </div>
                            )}

                            {/* Recent Donors */}
                            <div className="mt-6">
                                <h3 className="mb-3 text-xs font-bold tracking-wider text-slate-500 uppercase">
                                    Recent Donors
                                </h3>
                                {recentDonors.length === 0 ? (
                                    <p className="text-xs text-slate-500">Be the first to donate!</p>
                                ) : (
                                    <ul className="space-y-2.5">
                                        {recentDonors.map((d) => (
                                            <li key={d.id} className="rounded-lg bg-slate-50 p-2.5 text-xs dark:bg-slate-800/50">
                                                <div className="flex items-center justify-between font-semibold">
                                                    <span>{d.donor_name}</span>
                                                    <span className="text-[#E2136E]">৳{d.amount.toLocaleString()}</span>
                                                </div>
                                                {d.note && (
                                                    <p className="mt-1 text-[11px] text-slate-500 italic">&ldquo;{d.note}&rdquo;</p>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Simulated bKash Checkout Modal */}
            <Dialog open={modalOpen} onOpenChange={setModalOpen}>
                <DialogContent className="max-w-md overflow-hidden border-pink-200 p-0 dark:border-pink-900">
                    {/* Demo bKash Pink Header */}
                    <div className="bg-[#E2136E] px-6 py-5 text-white">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="flex size-8 items-center justify-center rounded-lg bg-white font-extrabold text-[#E2136E]">
                                    b
                                </div>
                                <div>
                                    <p className="text-base font-extrabold tracking-tight">bKash Checkout</p>
                                    <p className="text-[11px] text-pink-100">CampusConnect Charity Hub</p>
                                </div>
                            </div>
                            <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase">
                                VERIFIED MERCHANT
                            </span>
                        </div>
                    </div>

                    <div className="p-6">
                        {result === null ? (
                            <>
                                <DialogHeader className="mb-4 text-left">
                                    <DialogTitle className="text-base">Confirm bKash Donation</DialogTitle>
                                    <DialogDescription className="text-xs">
                                        Complete your donation to support this campaign.
                                    </DialogDescription>
                                </DialogHeader>

                                {/* Amount & Recipient Summary */}
                                <div className="mb-4 space-y-2 rounded-xl border border-pink-100 bg-pink-50/70 p-3.5 text-xs dark:border-pink-900/50 dark:bg-pink-950/20">
                                    <div className="flex justify-between gap-2">
                                        <span className="text-slate-500">Campaign</span>
                                        <span className="max-w-[65%] truncate text-right font-semibold">{campaign.title}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Recipient Number</span>
                                        <span className="font-mono font-bold text-[#E2136E]">{demoRecipientNumber}</span>
                                    </div>
                                    <div className="flex justify-between border-t border-pink-200/70 pt-2 text-sm font-extrabold dark:border-pink-900/50">
                                        <span>Donation Amount</span>
                                        <span className="text-[#E2136E]">৳{Number(amount || 0).toLocaleString()}</span>
                                    </div>
                                </div>

                                {modalErrors.general && (
                                    <p className="mb-3 rounded-lg bg-red-50 p-2 text-xs text-red-700">{modalErrors.general}</p>
                                )}

                                <div className="space-y-3">
                                    <div>
                                        <Label htmlFor="bkash_phone" className="text-xs">
                                            Your Mobile Number (11 digits)
                                        </Label>
                                        <Input
                                            id="bkash_phone"
                                            value={donorPhone}
                                            onChange={(e) => setDonorPhone(e.target.value)}
                                            placeholder="01712345678"
                                            className="mt-1 font-mono"
                                            disabled={processing}
                                        />
                                        <InputError message={modalErrors.donor_phone} />
                                    </div>

                                    <div>
                                        <div className="flex items-center justify-between">
                                            <Label htmlFor="bkash_txn" className="text-xs">
                                                Transaction ID
                                            </Label>
                                            <button
                                                type="button"
                                                onClick={() => setTransactionId(generateTxnId())}
                                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#E2136E] hover:underline"
                                                disabled={processing}
                                            >
                                                <RefreshCw className="size-3" />
                                                New ID
                                            </button>
                                        </div>
                                        <Input
                                            id="bkash_txn"
                                            value={transactionId}
                                            onChange={(e) => setTransactionId(e.target.value)}
                                            placeholder="TXN-123456"
                                            className="mt-1 font-mono uppercase"
                                            disabled={processing}
                                        />
                                        <InputError message={modalErrors.transaction_id} />
                                    </div>
                                </div>

                                <div className="mt-5 flex flex-col gap-2">
                                    <Button
                                        type="button"
                                        disabled={processing}
                                        onClick={() => submitSimulatedBkash('success')}
                                        className="w-full bg-[#E2136E] text-white hover:bg-[#c81060]"
                                    >
                                        {processing ? (
                                            <>
                                                <Loader2 className="mr-2 size-4 animate-spin" />
                                                Processing Payment...
                                            </>
                                        ) : (
                                            <>
                                                <CheckCircle2 className="mr-2 size-4" />
                                                Confirm Payment (৳{Number(amount || 0).toLocaleString()})
                                            </>
                                        )}
                                    </Button>

                                    <Button
                                        type="button"
                                        variant="outline"
                                        disabled={processing}
                                        onClick={() => setModalOpen(false)}
                                        className="w-full text-xs"
                                    >
                                        Cancel
                                    </Button>
                                </div>
                            </>
                        ) : result.status === 'successful' ? (
                            <div className="space-y-4 text-center">
                                <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                                    <CheckCircle2 className="size-8" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                                        Payment Successful!
                                    </h3>
                                    <p className="mt-1 text-xs text-slate-500">{result.message}</p>
                                </div>

                                {result.donation && (
                                    <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-left text-xs dark:bg-slate-800/60">
                                        <div className="flex justify-between">
                                            <span className="text-slate-500">Receipt Reference</span>
                                            <span className="font-mono font-bold text-[#E2136E]">{result.donation.receipt_reference}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-slate-500">Transaction ID</span>
                                            <span className="font-mono">{result.donation.transaction_id}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-slate-500">Amount</span>
                                            <span className="font-bold">৳{result.donation.amount.toLocaleString()}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-slate-500">Payment Method</span>
                                            <span>{result.donation.payment_method}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-slate-500">Date</span>
                                            <span>{result.donation.timestamp}</span>
                                        </div>
                                    </div>
                                )}

                                <div className="flex flex-col gap-2 sm:flex-row">
                                    {result.donation?.receipt_url && (
                                        <Button asChild className="flex-1 bg-[#E2136E] text-white hover:bg-[#c81060]">
                                            <a href={result.donation.receipt_url}>
                                                <Download className="mr-1.5 size-4" />
                                                Download PDF Receipt
                                            </a>
                                        </Button>
                                    )}
                                    <Button variant="outline" asChild className="flex-1">
                                        <Link href="/crowdfunding/history">Donation History</Link>
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-4 text-center">
                                <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-400">
                                    <XCircle className="size-8" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-red-600">Payment Failed</h3>
                                    <p className="mt-1 text-xs text-slate-500">{result.message}</p>
                                </div>
                                {result.donation && (
                                    <div className="rounded-xl bg-red-50/70 p-3 text-xs text-red-800 dark:bg-red-950/30 dark:text-red-200">
                                        Transaction ID <span className="font-mono font-bold">{result.donation.transaction_id}</span> was recorded with status <strong>FAILED</strong> and was not added to the campaign total.
                                    </div>
                                )}
                                <div className="flex gap-2">
                                    <Button
                                        type="button"
                                        onClick={() => {
                                            setResult(null);
                                            setTransactionId(generateTxnId());
                                        }}
                                        className="flex-1 bg-[#E2136E] text-white hover:bg-[#c81060]"
                                    >
                                        Try Again
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setModalOpen(false)}
                                        className="flex-1"
                                    >
                                        Close
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}

CrowdfundingShow.layout = {
    breadcrumbs: [
        { title: 'Crowdfunding Hub', href: '/crowdfunding' },
        { title: 'Campaign Details', href: '#' },
    ],
};
