
import { Head, Link } from '@inertiajs/react';
import {
    CalendarDays,
    HeartPulse,
    Search,
    ShoppingBag,
    Users,
    ChartNoAxesCombined,
} from 'lucide-react';
import { dashboard } from '@/routes';

// Simple list of quick-access feature cards for the dashboard
const features = [
    {
        title: 'Marketplace',
        href: '/marketplace',
        icon: ShoppingBag,
        description: 'Buy and sell campus items safely with fellow students.',
    },
    {
        title: 'Lost & Found',
        href: '/lost-found',
        icon: Search,
        description: 'Report lost items, browse found belongings, and submit claims.',
    },
    {
        title: 'Study Buddy',
        href: '/study-buddy',
        icon: Users,
        description: 'Find study partners by course and chat with connected peers.',
    },
    {
        title: 'Blood Donation',
        href: '/blood/donors',
        icon: HeartPulse,
        description: 'Search eligible blood donors or register your donor profile.',
    },
    {
        title: 'Campus Events',
        href: '/events',
        icon: CalendarDays,
        description: 'Browse, submit, and register for free campus events.',
    },
    {
        title: 'Collaboration Hub',
        href: '/collaboration',
        icon: Users,
        description: 'Find teammates for projects, thesis, and competitions.',
    },
    {
        title: 'Academic Study Analytics',
        href: '/study-analytics',
        icon: ChartNoAxesCombined,
        description: 'Track your study progress, task completion, and academic workload.',
    },
];

export default function Dashboard() {
    return (
        <>
            <Head title="Dashboard - BRACU CampusConnect" />

            <div className="space-y-6 p-4 md:p-6">
                {/* Welcome Banner */}
                <div className="rounded-2xl bg-gradient-to-r from-[#003a75] via-[#0052a5] to-[#0b6bc8] p-6 text-white shadow-sm md:p-8">
                    <p className="text-xs font-medium uppercase tracking-wider text-blue-100">
                        BRAC University
                    </p>
                    <h1 className="mt-1 text-2xl font-bold md:text-3xl">
                        Welcome to CampusConnect
                    </h1>
                </div>

                {/* Feature Cards */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {features.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className="group flex flex-col justify-between rounded-2xl border bg-card p-6 shadow-sm transition hover:border-[#0052a5]/50 hover:shadow-md"
                            >
                                <div className="flex size-11 items-center justify-center rounded-xl bg-secondary text-[#0052a5] transition group-hover:bg-[#0052a5] group-hover:text-white dark:text-blue-300">
                                    <Icon className="size-5" />
                                </div>

                                <div className="mt-5">
                                    <h2 className="text-lg font-semibold group-hover:text-[#0052a5] dark:group-hover:text-blue-300">
                                        {item.title}
                                    </h2>
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        {item.description}
                                    </p>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
