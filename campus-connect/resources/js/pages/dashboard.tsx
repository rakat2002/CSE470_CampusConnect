import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Bot,
    Briefcase,
    Bus,
    CalendarCheck2,
    CalendarDays,
    Car,
    ChartNoAxesCombined,
    ClipboardList,
    DoorOpen,
    FileText,
    GraduationCap,
    HandHeart,
    HeartPulse,
    Home,
    Images,
    MessageCircleQuestion,
    Newspaper,
    PackageOpen,
    Search,
    ShieldCheck,
    ShoppingBag,
    Star,
    Ticket,
    Users,
    UtensilsCrossed,
} from 'lucide-react';
import { dashboard } from '@/routes';

interface DashboardProps {
    kpis?: {
        active_campaigns: number;
        chatbot_remaining: number;
        chatbot_limit: number;
        pending_tasks: number;
    };
    latestEdition?: {
        id: number;
        edition_number: string | number;
        title: string;
        summary?: string;
        published_at?: string;
        articles: { id: number; title: string; category: string }[];
    } | null;
    activeCampaigns?: {
        id: number;
        title: string;
        category: string;
        organizer: string;
        raised_amount: number;
        target_amount: number;
        progress_percent: number;
        donors_count: number;
        deadline?: string;
    }[];
    routineSummary?: {
        id: number;
        name: string;
        semester: string;
        course_count: number;
        total_credits: number;
        is_preferred: boolean;
    } | null;
    upcomingDeadlines?: {
        id: number;
        title: string;
        event_type: string;
        event_date?: string;
        department?: string;
    }[];
}

const quickModules = [
    { title: 'Crowdfunding Hub', href: '/crowdfunding', desc: 'Support campus charity drives', icon: HandHeart, color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/50 dark:text-rose-400' },
    { title: 'Campus AI Chatbot', href: '/chatbot', desc: 'Ask university docs (EN/BN)', icon: Bot, color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50 dark:text-amber-400' },
    { title: 'Registration Assistant', href: '/registration-assistant', desc: 'Build clash-free routines', icon: CalendarCheck2, color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/50 dark:text-blue-400' },
    { title: 'Weekly Newsletter', href: '/newsletter', desc: 'Campus news & editions', icon: Newspaper, color: 'text-orange-600 bg-orange-50 dark:bg-orange-950/50 dark:text-orange-400' },
    { title: 'Memory Gallery', href: '/gallery', desc: 'Photos & YouTube albums', icon: Images, color: 'text-pink-600 bg-pink-50 dark:bg-pink-950/50 dark:text-pink-400' },
    { title: 'Campus Events', href: '/events', desc: 'Browse & register for events', icon: CalendarDays, color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 dark:text-indigo-400' },
    { title: 'Carpool & Rides', href: '/rides', desc: 'Share rides with peers', icon: Car, color: 'text-sky-600 bg-sky-50 dark:bg-sky-950/50 dark:text-sky-400' },
    { title: 'Housing & Roommates', href: '/housing', desc: 'Find rooms & roommates', icon: Home, color: 'text-teal-600 bg-teal-50 dark:bg-teal-950/50 dark:text-teal-400' },
    { title: 'Alumni Directory', href: '/alumni', desc: 'Connect with verified alumni', icon: Briefcase, color: 'text-purple-600 bg-purple-50 dark:bg-purple-950/50 dark:text-purple-400' },
    { title: 'Study Analytics', href: '/study-analytics', desc: 'Track progress & workload', icon: ChartNoAxesCombined, color: 'text-violet-600 bg-violet-50 dark:bg-violet-950/50 dark:text-violet-400' },
    { title: 'Collaboration Hub', href: '/collaboration', desc: 'Find project teammates', icon: Users, color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 dark:text-indigo-400' },
    { title: 'Study Buddy', href: '/study-buddy', desc: 'Study sessions & buddy chat', icon: Users, color: 'text-fuchsia-600 bg-fuchsia-50 dark:bg-fuchsia-950/50 dark:text-fuchsia-400' },
    { title: 'Study Resources', href: '/resources', desc: 'Notes, slides & PDFs', icon: FileText, color: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-950/50 dark:text-cyan-400' },
    { title: 'Q&A Help', href: '/questions', desc: 'Course questions & answers', icon: MessageCircleQuestion, color: 'text-sky-600 bg-sky-50 dark:bg-sky-950/50 dark:text-sky-400' },
    { title: 'Find Free Classroom', href: '/classrooms', desc: 'Check empty rooms now', icon: DoorOpen, color: 'text-teal-600 bg-teal-50 dark:bg-teal-950/50 dark:text-teal-400' },
    { title: 'Study Planner', href: '/study-planner', desc: 'Private notes & tasks', icon: ClipboardList, color: 'text-violet-600 bg-violet-50 dark:bg-violet-950/50 dark:text-violet-400' },
    { title: 'Campus Marketplace', href: '/marketplace', desc: 'Buy & sell campus items', icon: ShoppingBag, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-400' },
    { title: 'Blood Donation', href: '/blood/donors', desc: 'Emergency donor network', icon: HeartPulse, color: 'text-red-600 bg-red-50 dark:bg-red-950/50 dark:text-red-400' },
    { title: 'Borrowing Hub', href: '/borrow', desc: 'Short-term gear lending', icon: PackageOpen, color: 'text-purple-600 bg-purple-50 dark:bg-purple-950/50 dark:text-purple-400' },
    { title: 'Campus Food', href: '/food', desc: 'Homemade student meals', icon: UtensilsCrossed, color: 'text-amber-700 bg-amber-50 dark:bg-amber-950/50 dark:text-amber-400' },
    { title: 'Campus Queue', href: '/queue', desc: 'Digital office tokens', icon: Ticket, color: 'text-cyan-700 bg-cyan-50 dark:bg-cyan-950/50 dark:text-cyan-400' },
    { title: 'Lost & Found', href: '/lost-found', desc: 'Recover lost belongings', icon: Search, color: 'text-slate-700 bg-slate-100 dark:bg-slate-800 dark:text-slate-300' },
    { title: 'Faculty Directory', href: '/faculty', desc: 'Faculty & consultations', icon: GraduationCap, color: 'text-blue-700 bg-blue-50 dark:bg-blue-950/50 dark:text-blue-300' },
    { title: 'Transport Schedule', href: '/transport', desc: 'Bus routes & timings', icon: Bus, color: 'text-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-300' },
    { title: 'Semester Calendar', href: '/semester-calendar', desc: 'Official academic dates', icon: CalendarDays, color: 'text-indigo-700 bg-indigo-50 dark:bg-indigo-950/50 dark:text-indigo-300' },
    { title: 'Feedback & Rating', href: '/feedback', desc: 'Rate courses & facilities', icon: Star, color: 'text-yellow-600 bg-yellow-50 dark:bg-yellow-950/50 dark:text-yellow-400' },
];

export default function Dashboard({
    kpis,
    latestEdition,
    activeCampaigns = [],
    routineSummary,
    upcomingDeadlines = [],
}: DashboardProps) {
    const { auth } = usePage().props as unknown as {
        auth: { user: { name: string; student_id?: string; department?: string; role?: string } };
    };

    const user = auth?.user;
    const isAdmin = user?.role === 'admin';

    return (
        <>
            <Head title="Dashboard - BRACU CampusConnect" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Welcome Header Banner */}
                <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-[var(--brand)] to-blue-700 p-6 text-white shadow-sm md:flex-row md:items-center">
                    <div>
                        <p className="text-xs font-semibold tracking-wider text-blue-200 uppercase">
                            BRACU CampusConnect Portal
                        </p>
                        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                            Welcome back, {user?.name ?? 'Student'}!
                        </h1>
                        <p className="mt-1 text-sm text-blue-100">
                            {user?.department ? `${user.department} Department` : 'Campus Member'}
                            {user?.student_id ? ` • ID: ${user.student_id}` : ''}
                            {isAdmin ? ' • Administrator' : ''}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                        <Link
                            href="/chatbot"
                            className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/25"
                        >
                            <Bot className="size-4" />
                            Ask AI
                        </Link>
                        <Link
                            href="/registration-assistant"
                            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[var(--brand)] shadow transition hover:bg-blue-50"
                        >
                            <CalendarCheck2 className="size-4" />
                            Routine Builder
                        </Link>
                    </div>
                </div>

                {/* Admin Quick Links */}
                {isAdmin && (
                    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-900/60 dark:bg-amber-950/30">
                        <span className="inline-flex items-center gap-1.5 px-2 text-xs font-bold text-amber-800 uppercase dark:text-amber-300">
                            <ShieldCheck className="size-4" />
                            Admin Tools:
                        </span>
                        <Link href="/admin" className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-xs hover:text-[var(--brand)] dark:bg-slate-900 dark:text-slate-200">
                            Admin Panel
                        </Link>
                        <Link href="/admin/crowdfunding" className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-xs hover:text-[var(--brand)] dark:bg-slate-900 dark:text-slate-200">
                            Crowdfunding & Clubs
                        </Link>
                        <Link href="/admin/chatbot" className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-xs hover:text-[var(--brand)] dark:bg-slate-900 dark:text-slate-200">
                            Chatbot KB
                        </Link>
                        <Link href="/admin/registration-assistant" className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-xs hover:text-[var(--brand)] dark:bg-slate-900 dark:text-slate-200">
                            Registration Rules
                        </Link>
                        <Link href="/newsletter/admin" className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-xs hover:text-[var(--brand)] dark:bg-slate-900 dark:text-slate-200">
                            Newsletter Admin
                        </Link>
                        <Link href="/admin/events" className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-xs hover:text-[var(--brand)] dark:bg-slate-900 dark:text-slate-200">
                            Events Admin
                        </Link>
                        <Link href="/admin/alumni" className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-xs hover:text-[var(--brand)] dark:bg-slate-900 dark:text-slate-200">
                            Alumni Verification
                        </Link>
                    </div>
                )}

                {/* Live KPI Cards */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Link href="/registration-assistant" className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-[var(--brand)]/50 dark:border-slate-800 dark:bg-slate-900">
                        <p className="text-xs font-medium text-slate-500">Preferred Routine</p>
                        <p className="mt-2 text-2xl font-bold text-[var(--brand)]">
                            {routineSummary ? `${routineSummary.total_credits} cr` : 'Not set'}
                        </p>
                        <p className="mt-1 truncate text-xs text-slate-500">
                            {routineSummary ? `${routineSummary.name} (${routineSummary.course_count} courses)` : 'Create your advising plan'}
                        </p>
                    </Link>

                    <Link href="/crowdfunding" className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-rose-400/50 dark:border-slate-800 dark:bg-slate-900">
                        <p className="text-xs font-medium text-slate-500">Active Fundraisers</p>
                        <p className="mt-2 text-2xl font-bold text-rose-600 dark:text-rose-400">
                            {kpis?.active_campaigns ?? 0}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">Approved charity & club drives</p>
                    </Link>

                    <Link href="/chatbot" className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-amber-400/50 dark:border-slate-800 dark:bg-slate-900">
                        <p className="text-xs font-medium text-slate-500">AI Questions Left Today</p>
                        <p className="mt-2 text-2xl font-bold text-amber-600 dark:text-amber-400">
                            {kpis?.chatbot_remaining ?? 20} / {kpis?.chatbot_limit ?? 20}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">English & বাংলা knowledge base</p>
                    </Link>

                    <Link href="/study-planner" className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-violet-400/50 dark:border-slate-800 dark:bg-slate-900">
                        <p className="text-xs font-medium text-slate-500">Pending Study Tasks</p>
                        <p className="mt-2 text-2xl font-bold text-violet-600 dark:text-violet-400">
                            {kpis?.pending_tasks ?? 0}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">In your private planner</p>
                    </Link>
                </div>

                {/* Newsletter Spotlight + Active Crowdfunding + Deadlines */}
                <div className="grid gap-6 lg:grid-cols-12">
                    {/* Latest Weekly Newsletter Edition (SRS p.49) */}
                    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
                        <div className="mb-4 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Newspaper className="size-5 text-orange-500" />
                                <h2 className="text-base font-bold">Latest Weekly Newsletter</h2>
                            </div>
                            <Link href="/newsletter" className="text-xs font-semibold text-[var(--brand)] hover:underline">
                                View All
                            </Link>
                        </div>

                        {latestEdition ? (
                            <div className="flex flex-1 flex-col gap-3">
                                <div className="rounded-xl bg-orange-50/70 p-4 dark:bg-orange-950/20">
                                    <span className="text-[11px] font-bold tracking-wider text-orange-700 uppercase dark:text-orange-300">
                                        Edition #{latestEdition.edition_number} • {latestEdition.published_at}
                                    </span>
                                    <h3 className="mt-1 font-bold text-slate-900 dark:text-white">
                                        {latestEdition.title}
                                    </h3>
                                    {latestEdition.summary && (
                                        <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                                            {latestEdition.summary}
                                        </p>
                                    )}
                                </div>

                                <ul className="space-y-2">
                                    {latestEdition.articles.map((article) => (
                                        <li key={article.id}>
                                            <Link
                                                href={`/newsletter/article/${article.id}`}
                                                className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-xs transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/70"
                                            >
                                                <span className="truncate font-medium">{article.title}</span>
                                                <span className="ml-2 shrink-0 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                                    {article.category}
                                                </span>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ) : (
                            <p className="text-sm text-slate-500">
                                No newsletter edition published yet. Check back soon!
                            </p>
                        )}
                    </div>

                    {/* Featured Crowdfunding Campaigns */}
                    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
                        <div className="mb-4 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <HandHeart className="size-5 text-rose-500" />
                                <h2 className="text-base font-bold">Featured Charity Drives</h2>
                            </div>
                            <Link href="/crowdfunding" className="text-xs font-semibold text-[var(--brand)] hover:underline">
                                Donate
                            </Link>
                        </div>

                        <div className="space-y-3">
                            {activeCampaigns.length === 0 ? (
                                <p className="text-sm text-slate-500">No active campaigns right now.</p>
                            ) : (
                                activeCampaigns.map((c) => (
                                    <Link
                                        key={c.id}
                                        href={`/crowdfunding/${c.id}`}
                                        className="block rounded-xl border border-slate-100 p-3 transition hover:border-rose-300 dark:border-slate-800"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="truncate text-sm font-semibold">{c.title}</span>
                                            <span className="shrink-0 text-xs font-bold text-rose-600">
                                                {c.progress_percent}%
                                            </span>
                                        </div>
                                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                            <div
                                                className="h-full rounded-full bg-rose-500"
                                                style={{ width: `${c.progress_percent}%` }}
                                            />
                                        </div>
                                        <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                                            <span>৳{c.raised_amount.toLocaleString()} / ৳{c.target_amount.toLocaleString()}</span>
                                            <span>{c.donors_count} donors</span>
                                        </div>
                                    </Link>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Upcoming Academic Deadlines */}
                    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-3 dark:border-slate-800 dark:bg-slate-900">
                        <div className="mb-4 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <CalendarDays className="size-5 text-indigo-500" />
                                <h2 className="text-base font-bold">Upcoming Dates</h2>
                            </div>
                            <Link href="/academic-events" className="text-xs font-semibold text-[var(--brand)] hover:underline">
                                Calendar
                            </Link>
                        </div>

                        {upcomingDeadlines.length === 0 ? (
                            <p className="text-sm text-slate-500">
                                No upcoming published academic deadlines yet.
                            </p>
                        ) : (
                            <ul className="space-y-2.5">
                                {upcomingDeadlines.map((d) => (
                                    <li key={d.id} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
                                        <p className="text-xs font-semibold">{d.title}</p>
                                        <p className="mt-0.5 text-[11px] text-slate-500">
                                            {d.event_date} • {d.event_type}
                                        </p>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>

                {/* All Modules Quick Launcher */}
                <div>
                    <div className="mb-3 flex items-center justify-between">
                        <h2 className="text-lg font-bold">Quick Access Hub</h2>
                        <Link href="/" className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand)] hover:underline">
                            Public Homepage <ArrowRight className="size-3.5" />
                        </Link>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                        {quickModules.map((mod) => {
                            const Icon = mod.icon;
                            return (
                                <Link
                                    key={mod.href}
                                    href={mod.href}
                                    className="group flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition hover:border-[var(--brand)]/50 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
                                >
                                    <div className={`shrink-0 rounded-lg p-2 ${mod.color}`}>
                                        <Icon className="size-4" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold group-hover:text-[var(--brand)]">
                                            {mod.title}
                                        </p>
                                        <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                                            {mod.desc}
                                        </p>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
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
