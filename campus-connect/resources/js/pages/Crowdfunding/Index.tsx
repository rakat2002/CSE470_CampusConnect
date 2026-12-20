import { Head, Link, router } from '@inertiajs/react';
import {
    AlertTriangle,
    Calendar,
    HandHeart,
    History,
    Plus,
    Search,
    ShieldCheck,
    Users,
} from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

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
}

interface Props {
    campaigns: Campaign[];
    myCampaigns: Campaign[];
    categories: string[];
    filters: { search: string; category: string; status: string };
    stats: { active_campaigns: number; total_raised: number; total_donors: number };
    isClubRep: boolean;
    isAdmin: boolean;
}

const statusColors: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
    approved: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
    rejected: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
    suspended: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300',
};

export default function CrowdfundingIndex({
    campaigns,
    myCampaigns,
    categories,
    filters,
    stats,
    isClubRep,
    isAdmin,
}: Props) {
    const [search, setSearch] = useState(filters.search);
    const [tab, setTab] = useState<'browse' | 'mine'>('browse');

    const applyFilters = (overrides: Partial<typeof filters>) => {
        router.get(
            '/crowdfunding',
            {
                search: overrides.search ?? search,
                category: overrides.category ?? filters.category,
                status: overrides.status ?? filters.status,
            },
            { preserveState: true, replace: true },
        );
    };

    return (
        <>
            <Head title="Crowdfunding & Charity Hub" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <div className="flex items-center gap-2">
                            <HandHeart className="size-6 text-rose-500" />
                            <h1 className="text-2xl font-bold tracking-tight">
                                Campus Crowdfunding & Charity Hub
                            </h1>
                            {isClubRep && (
                                <Badge variant="secondary">Club Rep</Badge>
                            )}
                        </div>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            Support verified student emergencies, charity drives, and club initiatives.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" asChild>
                            <Link href="/crowdfunding/history">
                                <History className="mr-1.5 size-4" />
                                My Donations
                            </Link>
                        </Button>
                        {isAdmin && (
                            <Button variant="outline" asChild>
                                <Link href="/admin/crowdfunding">
                                    <ShieldCheck className="mr-1.5 size-4" />
                                    Admin Console
                                </Link>
                            </Button>
                        )}
                        <Button asChild className="bg-rose-600 text-white hover:bg-rose-700">
                            <Link href="/crowdfunding/create">
                                <Plus className="mr-1.5 size-4" />
                                Start Campaign
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Stats */}
                <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                        <p className="text-xs font-medium text-slate-500">Active Approved Campaigns</p>
                        <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                            {stats.active_campaigns}
                        </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                        <p className="text-xs font-medium text-slate-500">Total Verified Donations</p>
                        <p className="mt-1 text-2xl font-bold text-rose-600 dark:text-rose-400">
                            ৳{stats.total_raised.toLocaleString()}
                        </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                        <p className="text-xs font-medium text-slate-500">Unique Campus Donors</p>
                        <p className="mt-1 text-2xl font-bold text-[var(--brand)]">
                            {stats.total_donors}
                        </p>
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex items-center gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
                    <button
                        type="button"
                        onClick={() => setTab('browse')}
                        className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${tab === 'browse' ? 'bg-[var(--brand)] text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}
                    >
                        Browse Campaigns ({campaigns.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab('mine')}
                        className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${tab === 'mine' ? 'bg-[var(--brand)] text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}
                    >
                        My Campaigns ({myCampaigns.length})
                    </button>
                </div>

                {tab === 'browse' ? (
                    <>
                        {/* Search & Filters */}
                        <div className="flex flex-col gap-3 md:flex-row md:items-center">
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    applyFilters({ search });
                                }}
                                className="relative flex-1"
                            >
                                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search campaigns by title, cause, or beneficiary..."
                                    className="pl-9"
                                />
                            </form>

                            <select
                                value={filters.category}
                                onChange={(e) => applyFilters({ category: e.target.value })}
                                className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                            >
                                <option value="All">All Categories</option>
                                {categories.map((cat) => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </select>

                            <select
                                value={filters.status}
                                onChange={(e) => applyFilters({ status: e.target.value })}
                                className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                            >
                                <option value="active">Active</option>
                                <option value="funded">Goal Reached</option>
                                <option value="ended">Ended</option>
                                <option value="all">All Approved</option>
                            </select>
                        </div>

                        {/* Campaign Grid */}
                        {campaigns.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center text-sm text-slate-500 dark:border-slate-700">
                                No matching fundraising campaigns found.
                            </div>
                        ) : (
                            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                                {campaigns.map((c) => (
                                    <Link
                                        key={c.id}
                                        href={`/crowdfunding/${c.id}`}
                                        className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-rose-400/60 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                                    >
                                        {c.cover_image_url ? (
                                            <img
                                                src={c.cover_image_url}
                                                alt={c.title}
                                                className="h-44 w-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-36 items-center justify-center bg-gradient-to-br from-rose-100 to-amber-50 dark:from-rose-950/40 dark:to-slate-800">
                                                <HandHeart className="size-10 text-rose-500/70" />
                                            </div>
                                        )}

                                        <div className="flex flex-1 flex-col p-5">
                                            <div className="mb-2 flex items-center justify-between gap-2">
                                                <Badge variant="secondary">{c.category}</Badge>
                                                <span className="text-[11px] font-medium text-slate-500">
                                                    {c.organizer_type}: {c.organizer_name}
                                                </span>
                                            </div>

                                            <h3 className="line-clamp-2 text-base font-bold group-hover:text-rose-600 dark:group-hover:text-rose-400">
                                                {c.title}
                                            </h3>
                                            <p className="mt-1.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                                                {c.description}
                                            </p>

                                            <div className="mt-auto pt-4">
                                                <div className="mb-1 flex items-center justify-between text-xs font-semibold">
                                                    <span className="text-rose-600 dark:text-rose-400">
                                                        ৳{c.raised_amount.toLocaleString()} raised
                                                    </span>
                                                    <span>{c.progress_percent}%</span>
                                                </div>
                                                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                                    <div
                                                        className="h-full rounded-full bg-rose-500 transition-all"
                                                        style={{ width: `${c.progress_percent}%` }}
                                                    />
                                                </div>
                                                <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
                                                    <span className="inline-flex items-center gap-1">
                                                        <Users className="size-3.5" />
                                                        {c.donors_count} donors • Target ৳{c.target_amount.toLocaleString()}
                                                    </span>
                                                    <span className="inline-flex items-center gap-1">
                                                        <Calendar className="size-3.5" />
                                                        {c.is_expired
                                                            ? 'Ended'
                                                            : `${Math.max(0, c.days_left ?? 0)}d left`}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </>
                ) : (
                    <div className="space-y-3">
                        {myCampaigns.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center text-sm text-slate-500 dark:border-slate-700">
                                You haven&apos;t created any campaigns yet.
                            </div>
                        ) : (
                            myCampaigns.map((c) => (
                                <Link
                                    key={c.id}
                                    href={`/crowdfunding/${c.id}`}
                                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-[var(--brand)]/50 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
                                >
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${statusColors[c.status] ?? 'bg-slate-100'}`}>
                                                {c.status}
                                            </span>
                                            <span className="text-xs text-slate-500">{c.category}</span>
                                        </div>
                                        <h3 className="mt-1 font-bold">{c.title}</h3>
                                        {c.admin_feedback && (
                                            <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                                                Admin note: {c.admin_feedback}
                                            </p>
                                        )}
                                    </div>
                                    <div className="text-right text-xs">
                                        <p className="font-bold text-rose-600">
                                            ৳{c.raised_amount.toLocaleString()} / ৳{c.target_amount.toLocaleString()}
                                        </p>
                                        <p className="text-slate-500">Deadline: {c.deadline}</p>
                                    </div>
                                </Link>
                            ))
                        )}
                    </div>
                )}
            </div>
        </>
    );
}

CrowdfundingIndex.layout = {
    breadcrumbs: [
        { title: 'Crowdfunding Hub', href: '/crowdfunding' },
    ],
};
