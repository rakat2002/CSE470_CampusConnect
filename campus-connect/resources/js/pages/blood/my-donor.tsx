import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Donor = {
    blood_group: string;
    area: string;
    phone: string;
    is_available: boolean;
    last_donation_date: string | null;
    approval_status: 'pending' | 'approved' | 'rejected';
    rejection_reason: string | null;
};

type Props = {
    donor: Donor | null;
    bloodGroups: string[];
    gapDays: number;
};

const selectClass =
    'h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs';

export default function MyDonor({ donor, bloodGroups, gapDays }: Props) {
    const { data, setData, post, processing, errors, recentlySuccessful } =
        useForm({
            blood_group: donor?.blood_group ?? '',
            area: donor?.area ?? '',
            phone: donor?.phone ?? '',
            is_available: donor?.is_available ?? true,
            last_donation_date: donor?.last_donation_date ?? '',
        });

    function submit(e: FormEvent) {
        e.preventDefault();
        post('/blood/my-donor', { preserveScroll: true });
    }

    // Check if the donor is still inside the donation gap period
    let gapMessage = '';
    if (data.last_donation_date) {
        const nextDate = new Date(data.last_donation_date);
        nextDate.setDate(nextDate.getDate() + gapDays);
        if (nextDate > new Date()) {
            gapMessage = `You are hidden from donor search until ${nextDate.toDateString()} (${gapDays}-day donation gap).`;
        }
    }

    return (
        <>
            <Head title="My Donor Profile" />
            <div className="mx-auto max-w-2xl space-y-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            {donor
                                ? 'My Donor Profile'
                                : 'Register as a Blood Donor'}
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Your phone number is never shown in donor search.
                        </p>
                    </div>
                    <Button asChild variant="outline">
                        <Link href="/blood/donors">Find Donors</Link>
                    </Button>
                </div>

                {donor?.approval_status === 'pending' && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
                        Waiting for Admin approval. You will appear in donor
                        search after approval.
                    </div>
                )}
                {donor?.approval_status === 'approved' && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                        Approved — you are a verified blood donor.
                    </div>
                )}
                {donor?.approval_status === 'rejected' && (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                        Rejected: {donor.rejection_reason}. Update your details
                        to resubmit.
                    </div>
                )}

                <form
                    onSubmit={submit}
                    className="grid gap-5 rounded-2xl border bg-card p-6 shadow-sm"
                >
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-1.5">
                            <Label htmlFor="blood_group">Blood Group</Label>
                            <select
                                id="blood_group"
                                className={selectClass}
                                value={data.blood_group}
                                onChange={(e) =>
                                    setData('blood_group', e.target.value)
                                }
                            >
                                <option value="">Select...</option>
                                {bloodGroups.map((g) => (
                                    <option key={g} value={g}>
                                        {g}
                                    </option>
                                ))}
                            </select>
                            <InputError message={errors.blood_group} />
                        </div>

                        <div className="grid gap-1.5">
                            <Label htmlFor="is_available">Availability</Label>
                            <select
                                id="is_available"
                                className={selectClass}
                                value={data.is_available ? '1' : '0'}
                                onChange={(e) =>
                                    setData(
                                        'is_available',
                                        e.target.value === '1',
                                    )
                                }
                            >
                                <option value="1">Available</option>
                                <option value="0">Unavailable</option>
                            </select>
                            <InputError message={errors.is_available} />
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-1.5">
                            <Label htmlFor="area">Area</Label>
                            <Input
                                id="area"
                                value={data.area}
                                onChange={(e) => setData('area', e.target.value)}
                                placeholder="e.g. Mohakhali"
                                className="bg-background"
                            />
                            <InputError message={errors.area} />
                        </div>

                        <div className="grid gap-1.5">
                            <Label htmlFor="phone">Phone Number</Label>
                            <Input
                                id="phone"
                                value={data.phone}
                                onChange={(e) =>
                                    setData('phone', e.target.value)
                                }
                                placeholder="01XXXXXXXXX"
                                className="bg-background"
                            />
                            <InputError message={errors.phone} />
                        </div>
                    </div>

                    <div className="grid gap-1.5">
                        <Label htmlFor="last_donation_date">
                            Last Donation Date (optional)
                        </Label>
                        <Input
                            id="last_donation_date"
                            type="date"
                            value={data.last_donation_date ?? ''}
                            onChange={(e) =>
                                setData('last_donation_date', e.target.value)
                            }
                            className="bg-background"
                        />
                        <InputError message={errors.last_donation_date} />
                    </div>

                    {gapMessage && (
                        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
                            {gapMessage}
                        </p>
                    )}

                    <div className="flex items-center gap-3 border-t pt-4">
                        <Button type="submit" disabled={processing}>
                            {donor ? 'Update Profile' : 'Register as Donor'}
                        </Button>
                        {recentlySuccessful && (
                            <span className="text-sm font-medium text-emerald-600">
                                Saved successfully
                            </span>
                        )}
                    </div>
                </form>
            </div>
        </>
    );
}

MyDonor.layout = {
    breadcrumbs: [{ title: 'My Donor Profile', href: '/blood/my-donor' }],
};
