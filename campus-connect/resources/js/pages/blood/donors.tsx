import { Head, Link, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type DonorRow = {
    id: number;
    name: string;
    department: string;
    blood_group: string;
    area: string;
    last_donation_date: string | null;
};

type Props = {
    donors: DonorRow[];
    filters: { blood_group?: string; area?: string };
    bloodGroups: string[];
};

export default function Donors({ donors, filters, bloodGroups }: Props) {
    const [bloodGroup, setBloodGroup] = useState(filters.blood_group ?? '');
    const [area, setArea] = useState(filters.area ?? '');

    function search(e: FormEvent) {
        e.preventDefault();
        router.get(
            '/blood/donors',
            { blood_group: bloodGroup, area },
            { preserveState: true },
        );
    }

    function clear() {
        setBloodGroup('');
        setArea('');
        router.get('/blood/donors');
    }

    return (
        <>
            <Head title="Find Blood Donors" />
            <div className="space-y-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            Find Blood Donors
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Only approved, available donors outside the donation
                            gap are shown. Phone numbers stay private.
                        </p>
                    </div>
                    <Button asChild>
                        <Link href="/blood/my-donor">My Donor Profile</Link>
                    </Button>
                </div>

                {/* Search Card */}
                <form
                    onSubmit={search}
                    className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4 shadow-sm"
                >
                    <div className="space-y-1">
                        <label
                            htmlFor="blood-group-filter"
                            className="block text-xs font-medium text-muted-foreground"
                        >
                            Blood Group
                        </label>
                        <select
                            id="blood-group-filter"
                            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                            value={bloodGroup}
                            onChange={(e) => setBloodGroup(e.target.value)}
                        >
                            <option value="">All blood groups</option>
                            {bloodGroups.map((g) => (
                                <option key={g} value={g}>
                                    {g}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-1">
                        <label
                            htmlFor="area-filter"
                            className="block text-xs font-medium text-muted-foreground"
                        >
                            Area
                        </label>
                        <Input
                            id="area-filter"
                            className="w-56 bg-background"
                            placeholder="e.g. Mohakhali"
                            value={area}
                            onChange={(e) => setArea(e.target.value)}
                        />
                    </div>

                    <Button type="submit">Search</Button>
                    <Button type="button" variant="outline" onClick={clear}>
                        Clear
                    </Button>
                </form>

                {/* Results Table */}
                {donors.length === 0 ? (
                    <div className="rounded-xl border border-dashed bg-card p-10 text-center text-sm text-muted-foreground">
                        No eligible donors found for your search.
                    </div>
                ) : (
                    <div className="overflow-x-auto rounded-2xl border bg-card shadow-sm">
                        <table className="w-full text-sm">
                            <thead className="bg-secondary/70 text-left text-xs uppercase tracking-wide text-secondary-foreground">
                                <tr>
                                    <th className="p-4">Name</th>
                                    <th className="p-4">Department</th>
                                    <th className="p-4">Blood Group</th>
                                    <th className="p-4">Area</th>
                                    <th className="p-4">Last Donation</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {donors.map((d) => (
                                    <tr key={d.id} className="hover:bg-muted/40">
                                        <td className="p-4 font-medium">{d.name}</td>
                                        <td className="p-4 text-muted-foreground">
                                            {d.department}
                                        </td>
                                        <td className="p-4">
                                            <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-700 dark:bg-red-950/60 dark:text-red-300">
                                                {d.blood_group}
                                            </span>
                                        </td>
                                        <td className="p-4">{d.area}</td>
                                        <td className="p-4 text-muted-foreground">
                                            {d.last_donation_date ?? 'Never / not given'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </>
    );
}

Donors.layout = {
    breadcrumbs: [{ title: 'Find Donors', href: '/blood/donors' }],
};
