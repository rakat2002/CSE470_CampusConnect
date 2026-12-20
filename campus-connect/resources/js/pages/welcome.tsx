import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Bot,
    Briefcase,
    Bus,
    CalendarCheck2,
    CalendarClock,
    CalendarDays,
    Car,
    ChartNoAxesCombined,
    CheckCircle2,
    ClipboardList,
    Compass,
    DoorOpen,
    FileText,
    GraduationCap,
    HandHeart,
    HeartPulse,
    Home,
    Images,
    Mail,
    MessageCircleQuestion,
    Newspaper,
    PackageOpen,
    Search,
    ShieldAlert,
    ShieldCheck,
    ShoppingBag,
    Sparkles,
    Star,
    Ticket,
    Users,
    UtensilsCrossed,
    X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { dashboard, login, register } from '@/routes';

interface WelcomeStats {
    members: number;
    active_campaigns: number;
    total_raised: number;
    kb_documents: number;
    newsletter_editions: number;
    gallery_items: number;
    listings: number;
    donors: number;
    faculty: number;
    rooms: number;
    resources: number;
    questions: number;
    food_items: number;
    borrow_items: number;
    queue_services: number;
    collab_posts: number;
    study_buddy_posts: number;
    lost_found_items: number;
    transport_routes: number;
    academic_events: number;
    campus_events: number;
    rides: number;
    housing_posts: number;
    alumni: number;
}

interface FeaturedCampaign {
    id: number;
    title: string;
    category: string;
    organizer: string;
    raised_amount: number;
    target_amount: number;
    progress_percent: number;
}

interface LatestEdition {
    id: number;
    edition_number: number | string;
    title: string;
    summary?: string | null;
    published_at?: string | null;
}

type CategoryKey = 'all' | 'academic' | 'ai_media' | 'community' | 'services' | 'admin';

interface ModuleItem {
    title: string;
    desc: string;
    category: Exclude<CategoryKey, 'all'>;
    icon: React.ComponentType<{ className?: string }>;
    href: string;
    badge?: string;
    color: string;
    statKey?: keyof WelcomeStats;
    statLabel?: string;
    highlights: string[];
    adminOnly?: boolean;
}

const CATEGORIES: { key: CategoryKey; label: string }[] = [
    { key: 'all', label: 'All Features' },
    { key: 'academic', label: 'Academic & Advising' },
    { key: 'ai_media', label: 'AI, News & Media' },
    { key: 'community', label: 'Community & Care' },
    { key: 'services', label: 'Daily Campus Life' },
    { key: 'admin', label: 'Admin & Moderation' },
];

const ALL_MODULES: ModuleItem[] = [
    {
        title: 'Course Registration Assistant',
        desc: 'Build multiple pre-advising dummy routines with live clash detection, prerequisites, seat tracking, and PDF/PNG export.',
        category: 'academic',
        icon: CalendarCheck2,
        href: '/registration-assistant',
        badge: 'Interactive',
        color: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60',
        highlights: ['Multi-routine comparison', 'Overlap & lab conflict guard', 'One-click PDF & PNG export'],
    },
    {
        title: 'Find a Free Classroom',
        desc: 'Check live empty classrooms and labs across buildings and floors using the official uploaded class routine.',
        category: 'academic',
        icon: DoorOpen,
        href: '/classrooms',
        color: 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60',
        statKey: 'rooms',
        statLabel: 'rooms',
        highlights: ['Current & future slot search', 'Filter by building, floor & lab', 'Respects exam reservations'],
    },
    {
        title: 'Semester Calendar',
        desc: 'Official university calendar covering semester dates, holidays, breaks, and session filters.',
        category: 'academic',
        icon: CalendarDays,
        href: '/semester-calendar',
        color: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60',
        highlights: ['Admin-published schedules', 'Department & session filters', 'Change notifications'],
    },
    {
        title: 'Academic Events & Deadlines',
        desc: 'Track advising dates, registration windows, add/drop deadlines, midterms, and finals in one timeline.',
        category: 'academic',
        icon: CalendarClock,
        href: '/academic-events',
        color: 'text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60',
        statKey: 'academic_events',
        statLabel: 'events',
        highlights: ['Automated reminders', 'Midterm & final schedules', 'Personal department view'],
    },
    {
        title: 'Personal Study Planner',
        desc: 'Private notes and course-linked to-do checklists with priorities, due dates, and overdue highlighting.',
        category: 'academic',
        icon: ClipboardList,
        href: '/study-planner',
        color: 'text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/60',
        highlights: ['100% private per student', 'Clear completed tasks', 'Course-linked notes & tasks'],
    },
    {
        title: 'Academic Study Analytics',
        desc: 'Track weekly & monthly task completion rates, course workload, and rule-based progress insights.',
        category: 'academic',
        icon: ChartNoAxesCombined,
        href: '/study-analytics',
        color: 'text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/60',
        highlights: ['Course-wise completion charts', 'Weekly workload forecast', 'Actionable progress insights'],
    },
    {
        title: 'Study Resources Hub',
        desc: 'Share and download verified lecture notes, slides, PDFs, and study materials organized by course code.',
        category: 'academic',
        icon: FileText,
        href: '/resources',
        color: 'text-cyan-600 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-950/60',
        statKey: 'resources',
        statLabel: 'files',
        highlights: ['PDF, DOCX, PPTX, JPG, PNG', 'Instant course search', 'Moderation & report tools'],
    },
    {
        title: 'Academic Q&A Help',
        desc: 'Ask course questions, discuss solutions with peers, and mark the single best accepted answer.',
        category: 'academic',
        icon: MessageCircleQuestion,
        href: '/questions',
        color: 'text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60',
        statKey: 'questions',
        statLabel: 'questions',
        highlights: ['Accepted answer badges', 'Course & topic tagging', 'Student report workflow'],
    },
    {
        title: 'Faculty Directory',
        desc: 'Browse faculty profiles, departments, designations, research interests, and consultation hours.',
        category: 'academic',
        icon: GraduationCap,
        href: '/faculty',
        color: 'text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60',
        statKey: 'faculty',
        statLabel: 'faculty',
        highlights: ['Search by department/course', 'Office room & email info', 'Consultation hours overview'],
    },
    {
        title: 'Campus AI Chatbot',
        desc: 'Bilingual English & বাংলা assistant powered by Gemini 3.5 Flash-Lite grounded strictly in approved university docs.',
        category: 'ai_media',
        icon: Bot,
        href: '/chatbot',
        badge: 'Gemini AI',
        color: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60',
        statKey: 'kb_documents',
        statLabel: 'approved docs',
        highlights: ['English & বাংলা answers', 'Source citations every reply', 'Auto keyword fallback & quota'],
    },
    {
        title: 'Weekly Campus Newsletter',
        desc: 'Curated weekly editions spotlighting campus events, club achievements, scholarships, and research.',
        category: 'ai_media',
        icon: Newspaper,
        href: '/newsletter',
        color: 'text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/60',
        statKey: 'newsletter_editions',
        statLabel: 'editions',
        highlights: ['Edition archive & search', 'Bookmark favorite articles', 'Club/faculty submissions'],
    },
    {
        title: 'Campus Memory Gallery',
        desc: 'Event-based photo albums and YouTube video highlights with likes, comments, and chronological timeline.',
        category: 'ai_media',
        icon: Images,
        href: '/gallery',
        color: 'text-pink-600 dark:text-pink-400 bg-pink-50 dark:bg-pink-950/60',
        statKey: 'gallery_items',
        statLabel: 'memories',
        highlights: ['Photo uploads + YouTube embeds', 'Likes & comment threads', 'Filter by year & category'],
    },
    {
        title: 'Crowdfunding & Charity Hub',
        desc: 'Support verified medical, emergency, and club fundraising drives with simulated bKash demo checkout & PDF receipts.',
        category: 'community',
        icon: HandHeart,
        href: '/crowdfunding',
        badge: 'bKash',
        color: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60',
        statKey: 'active_campaigns',
        statLabel: 'campaigns',
        highlights: ['Instant bKash checkout', 'Unique receipt reference & PDF', 'Admin approval & history'],
    },
    {
        title: 'Campus Events',
        desc: 'Discover, submit, and register for free university & club events with seat limits and reminders.',
        category: 'community',
        icon: CalendarDays,
        href: '/events',
        color: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60',
        statKey: 'campus_events',
        statLabel: 'events',
        highlights: ['Admin approval & seat limits', 'One-click registration & cancel', '1-day event reminders'],
    },
    {
        title: 'Carpool & Ride Sharing',
        desc: 'Share campus commute rides with peers, request seats, and coordinate safely after acceptance.',
        category: 'services',
        icon: Car,
        href: '/rides',
        color: 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60',
        statKey: 'rides',
        statLabel: 'open rides',
        highlights: ['Single & recurring ride offers', 'Seat request & auto-full lock', 'Contact shared on accept'],
    },
    {
        title: 'Housing & Roommate Finder',
        desc: 'Find verified student rooms, hostel seats, flats, and compatible campus roommates.',
        category: 'services',
        icon: Home,
        href: '/housing',
        color: 'text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60',
        statKey: 'housing_posts',
        statLabel: 'listings',
        highlights: ['Rooms, flats & shared seats', 'Gender & lifestyle preferences', 'Inquiry & accept workflow'],
    },
    {
        title: 'Alumni Directory',
        desc: 'Connect with verified university alumni for career guidance, networking, and mentorship.',
        category: 'community',
        icon: Briefcase,
        href: '/alumni',
        color: 'text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/60',
        statKey: 'alumni',
        statLabel: 'verified alumni',
        highlights: ['Admin-verified alumni profiles', 'Privacy controls per field', 'Mentorship request workflow'],
    },
    {
        title: 'Blood Donation Network',
        desc: 'Find eligible donors quickly by blood group and area while keeping donor phone numbers protected until accepted.',
        category: 'community',
        icon: HeartPulse,
        href: '/blood/donors',
        color: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/60',
        statKey: 'donors',
        statLabel: 'donors',
        highlights: ['Donor availability toggle', 'Donation gap safety rules', 'Verified donor directory'],
    },
    {
        title: 'Student Collaboration Hub',
        desc: 'Recruit teammates for CSE projects, assignments, theses, case studies, and hackathons with team limits.',
        category: 'community',
        icon: Users,
        href: '/collaboration',
        color: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60',
        statKey: 'collab_posts',
        statLabel: 'open teams',
        highlights: ['Join requests & Student ID invites', 'Automatic Full team lock', 'Section & skill filtering'],
    },
    {
        title: 'Study Buddy Finder',
        desc: 'Match with peers for temporary or regular weekly study sessions with built-in private chat.',
        category: 'community',
        icon: Compass,
        href: '/study-buddy',
        color: 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/60',
        statKey: 'study_buddy_posts',
        statLabel: 'sessions',
        highlights: ['Online & in-person modes', 'Private connected buddy chat', 'Course & schedule filters'],
    },
    {
        title: 'Feedback & Rating',
        desc: 'Rate courses, labs, cafeteria, transport, and CampusConnect features anonymously or with your name.',
        category: 'community',
        icon: Star,
        href: '/feedback',
        color: 'text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-950/60',
        highlights: ['1–5 star reviews & trends', 'Anonymous posting option', 'One active review per target'],
    },
    {
        title: 'Campus Marketplace',
        desc: 'Buy and sell new or used student items on campus safely with reservation status and built-in chat.',
        category: 'services',
        icon: ShoppingBag,
        href: '/marketplace',
        color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60',
        statKey: 'listings',
        statLabel: 'for sale',
        highlights: ['Offline cash-on-campus model', 'Sell & manage own listings', 'Linked Buyer-Seller Inbox'],
    },
    {
        title: 'Buyer-Seller & Claim Inbox',
        desc: 'Dedicated in-app messaging threads for marketplace offers and lost-and-found claim handovers.',
        category: 'services',
        icon: Mail,
        href: '/inbox',
        color: 'text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800',
        highlights: ['Private 1-on-1 threads', 'Safe coordination without phone leaks', 'Linked to listings & claims'],
    },
    {
        title: 'Smart Campus Borrowing Hub',
        desc: 'Borrow calculators, power banks, umbrellas & university gear with approval, pickup, and return tracking.',
        category: 'services',
        icon: PackageOpen,
        href: '/borrow',
        color: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60',
        statKey: 'borrow_items',
        statLabel: 'items',
        highlights: ['University & peer lending', 'Live available quantity count', 'Overdue tracking & desk view'],
    },
    {
        title: 'Campus Food Delivery',
        desc: 'Order affordable homemade meals from student kitchens with daily portion limits, carts, and reviews.',
        category: 'services',
        icon: UtensilsCrossed,
        href: '/food',
        color: 'text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/60',
        statKey: 'food_items',
        statLabel: 'dishes',
        highlights: ['Multi-seller cart splitting', 'Pickup & campus delivery', 'Seller kitchen dashboard'],
    },
    {
        title: 'Smart Campus Queue & Tokens',
        desc: 'Skip long lines at Registrar, Accounts, and ID offices with live virtual token numbers and wait times.',
        category: 'services',
        icon: Ticket,
        href: '/queue',
        color: 'text-cyan-600 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-950/60',
        statKey: 'queue_services',
        statLabel: 'counters',
        highlights: ['Daily 001/015 token numbers', 'Live position & wait estimate', 'Office hours & pause control'],
    },
    {
        title: 'Lost & Found',
        desc: 'Report missing belongings or found items with private identifying details and claim verification.',
        category: 'services',
        icon: Search,
        href: '/lost-found',
        color: 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800',
        statKey: 'lost_found_items',
        statLabel: 'posts',
        highlights: ['Private verification clues', 'Claim & handover messaging', 'Auto-hide resolved posts'],
    },
    {
        title: 'Transport Schedule',
        desc: 'Check official university bus routes, ordered stops, and arrival schedules across campus zones.',
        category: 'services',
        icon: Bus,
        href: '/transport',
        color: 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60',
        statKey: 'transport_routes',
        statLabel: 'routes',
        highlights: ['Route & stop listings', 'Easy timing reference', 'Admin-maintained schedules'],
    },
    {
        title: 'Central Admin Panel',
        desc: 'Approve marketplace, blood donors, lost & found, feedback categories, and monitor platform trends.',
        category: 'admin',
        icon: ShieldCheck,
        href: '/admin',
        badge: 'Admin',
        color: 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60',
        highlights: ['Unified approval queues', 'Feedback & rating analytics', 'Admin-only route protection'],
        adminOnly: true,
    },
    {
        title: 'Content Reports Console',
        desc: 'Review student-flagged resources, Q&A replies, food items, gallery media, newsletter & campaigns.',
        category: 'admin',
        icon: ShieldAlert,
        href: '/content-reports',
        badge: 'Admin',
        color: 'text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/60',
        highlights: ['Polymorphic report review', 'Hide, suspend, or dismiss', 'Self-review conflict guard'],
        adminOnly: true,
    },
];

const QUICK_STATS_LABELS: { key: keyof WelcomeStats; label: string; prefix?: string }[] = [
    { key: 'members', label: 'Campus Members' },
    { key: 'total_raised', label: 'Donations Verified', prefix: '৳' },
    { key: 'kb_documents', label: 'AI Knowledge Docs' },
    { key: 'resources', label: 'Study Resources' },
    { key: 'listings', label: 'Marketplace Items' },
    { key: 'rooms', label: 'Mapped Classrooms' },
];

export default function Welcome({
    stats,
    featuredCampaigns = [],
    latestEdition = null,
}: {
    stats?: Partial<WelcomeStats>;
    featuredCampaigns?: FeaturedCampaign[];
    latestEdition?: LatestEdition | null;
}) {
    const { auth } = usePage().props as unknown as {
        auth: { user: { name: string; role?: string } | null };
    };

    const [activeCategory, setActiveCategory] = useState<CategoryKey>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [previewModule, setPreviewModule] = useState<ModuleItem | null>(ALL_MODULES[0]);

    const s: WelcomeStats = {
        members: 0,
        active_campaigns: 0,
        total_raised: 0,
        kb_documents: 0,
        newsletter_editions: 0,
        gallery_items: 0,
        listings: 0,
        donors: 0,
        faculty: 0,
        rooms: 0,
        resources: 0,
        questions: 0,
        food_items: 0,
        borrow_items: 0,
        queue_services: 0,
        collab_posts: 0,
        study_buddy_posts: 0,
        lost_found_items: 0,
        transport_routes: 0,
        academic_events: 0,
        campus_events: 0,
        rides: 0,
        housing_posts: 0,
        alumni: 0,
        ...stats,
    };

    const filteredModules = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return ALL_MODULES.filter((m) => {
            const catMatch = activeCategory === 'all' || m.category === activeCategory;
            const searchMatch =
                !q ||
                m.title.toLowerCase().includes(q) ||
                m.desc.toLowerCase().includes(q) ||
                m.highlights.some((h) => h.toLowerCase().includes(q));
            return catMatch && searchMatch;
        });
    }, [activeCategory, searchQuery]);

    const isAdmin = auth?.user?.role === 'admin';

    return (
        <>
            <Head title="CampusConnect — Unified University Life Platform" />
            <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-blue-50/40 text-slate-900 dark:from-[#070b14] dark:via-[#0b1020] dark:to-[#070b14] dark:text-slate-100">
                {/* Sticky Header */}
                <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0b1020]/85">
                    <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                        <Link href="/" className="flex items-center gap-2.5">
                            <div className="flex size-9 items-center justify-center rounded-xl bg-[var(--brand)] text-[var(--brand-foreground)] shadow-sm">
                                <GraduationCap className="size-5" />
                            </div>
                            <div className="flex flex-col leading-tight">
                                <span className="text-base font-bold tracking-tight">
                                    Campus<span className="text-[var(--brand)]">Connect</span>
                                </span>
                                <span className="text-[10px] font-medium tracking-wider text-slate-500 uppercase dark:text-slate-400">
                                    {ALL_MODULES.length} Integrated Modules
                                </span>
                            </div>
                        </Link>

                        <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex dark:text-slate-300">
                            <a href="#explorer" className="transition hover:text-[var(--brand)]">
                                Explore Modules
                            </a>
                            <a href="#spotlight" className="transition hover:text-[var(--brand)]">
                                Live Activity
                            </a>
                            <a href="#architecture" className="transition hover:text-[var(--brand)]">
                                Security & Trust
                            </a>
                        </nav>

                        <div className="flex items-center gap-2.5">
                            {auth?.user ? (
                                <Link
                                    href={dashboard()}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-[var(--brand-foreground)] shadow-sm transition hover:opacity-90"
                                >
                                    Dashboard
                                    <ArrowRight className="size-4" />
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href={login()}
                                        className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                                    >
                                        Log in
                                    </Link>
                                    <Link
                                        href={register()}
                                        className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-[var(--brand-foreground)] shadow-sm transition hover:opacity-90"
                                    >
                                        Get Started
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                </header>

                {/* Hero Section */}
                <section className="relative overflow-hidden">
                    <div className="pointer-events-none absolute -top-28 left-1/2 h-[440px] w-[960px] -translate-x-1/2 rounded-full bg-[var(--brand)]/10 blur-3xl dark:bg-[var(--brand)]/20" />
                    <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
                        <div className="lg:col-span-7">
                            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-semibold text-[var(--brand)] dark:border-blue-900 dark:bg-blue-950/60">
                                <Sparkles className="size-3.5 text-[var(--gold)]" />
                                CSE470 Complete Campus Ecosystem • {ALL_MODULES.length} Live Tools
                            </div>

                            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
                                One smart platform for{' '}
                                <span className="text-[var(--brand)]">everything</span> on campus.
                            </h1>

                            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                                Plan clash-free advising routines, chat with our bilingual Gemini AI assistant, support verified causes via <strong>bKash Checkout</strong>, book office tokens, order homemade meals, borrow gear, find teammates, and discover campus life.
                            </p>

                            <div className="mt-7 flex flex-wrap items-center gap-3">
                                <Link
                                    href={auth?.user ? dashboard() : register()}
                                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand)] px-6 py-3 text-sm font-semibold text-[var(--brand-foreground)] shadow-md transition hover:opacity-95"
                                >
                                    {auth?.user ? 'Open Dashboard' : 'Create Student Account'}
                                    <ArrowRight className="size-4" />
                                </Link>
                                <a
                                    href="#explorer"
                                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                                >
                                    Explore All {ALL_MODULES.length} Features
                                </a>
                            </div>

                            {/* Live Stat Pills */}
                            <div className="mt-9 grid grid-cols-2 gap-3 sm:grid-cols-3">
                                {QUICK_STATS_LABELS.map((item) => (
                                    <div
                                        key={item.key}
                                        className="rounded-xl border border-slate-200/80 bg-white/80 px-3.5 py-2.5 backdrop-blur dark:border-slate-800 dark:bg-slate-900/70"
                                    >
                                        <p className="text-lg font-extrabold text-[var(--brand)]">
                                            {item.prefix ?? ''}
                                            {Number(s[item.key] ?? 0).toLocaleString()}
                                        </p>
                                        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                            {item.label}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Interactive Feature Spotlight Panel */}
                        <div className="lg:col-span-5">
                            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-blue-950/5 dark:border-slate-800 dark:bg-slate-900/95">
                                <div className="mb-4 flex items-center justify-between">
                                    <span className="text-xs font-bold tracking-wider text-[var(--brand)] uppercase">
                                        Interactive Preview
                                    </span>
                                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                                        Click any module below
                                    </span>
                                </div>

                                {previewModule && (
                                    <div>
                                        <div className="flex items-start gap-3">
                                            <div className={`rounded-2xl p-3 ${previewModule.color}`}>
                                                <previewModule.icon className="size-6" />
                                            </div>
                                            <div>
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <h2 className="text-lg font-bold">{previewModule.title}</h2>
                                                    {previewModule.badge && (
                                                        <span className="rounded-full bg-[var(--gold)]/25 px-2 py-0.5 text-[10px] font-bold text-[var(--gold-foreground)] dark:text-[var(--gold)]">
                                                            {previewModule.badge}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                                                    {previewModule.desc}
                                                </p>
                                            </div>
                                        </div>

                                        <ul className="mt-5 space-y-2 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/50">
                                            {previewModule.highlights.map((h) => (
                                                <li key={h} className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                                                    <CheckCircle2 className="size-4 shrink-0 text-emerald-500" />
                                                    {h}
                                                </li>
                                            ))}
                                        </ul>

                                        <div className="mt-5 flex items-center justify-between gap-3">
                                            {previewModule.statKey ? (
                                                <span className="text-xs font-semibold text-slate-500">
                                                    Live count:{' '}
                                                    <strong className="text-slate-900 dark:text-white">
                                                        {s[previewModule.statKey]} {previewModule.statLabel}
                                                    </strong>
                                                </span>
                                            ) : (
                                                <span className="text-xs text-slate-500">Ready to use</span>
                                            )}

                                            <Link
                                                href={auth?.user ? previewModule.href : login()}
                                                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand)] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90"
                                            >
                                                {auth?.user ? 'Open Feature' : 'Sign in to Open'}
                                                <ArrowRight className="size-3.5" />
                                            </Link>
                                        </div>
                                    </div>
                                )}

                                {/* Quick selector chips */}
                                <div className="mt-5 flex flex-wrap gap-1.5 border-t border-slate-100 pt-4 dark:border-slate-800">
                                    {[
                                        'Course Registration Assistant',
                                        'Campus AI Chatbot',
                                        'Crowdfunding & Charity Hub',
                                        'Campus Food Delivery',
                                        'Smart Campus Queue & Tokens',
                                    ].map((name) => {
                                        const mod = ALL_MODULES.find((m) => m.title === name)!;
                                        const active = previewModule?.title === name;
                                        return (
                                            <button
                                                key={name}
                                                type="button"
                                                onClick={() => setPreviewModule(mod)}
                                                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                                                    active
                                                        ? 'bg-[var(--brand)] text-white'
                                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                                                }`}
                                            >
                                                {name.replace('Campus ', '').replace('Smart ', '')}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Interactive Module Explorer */}
                <section id="explorer" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                        <div>
                            <span className="text-xs font-bold tracking-widest text-[var(--brand)] uppercase">
                                Interactive Directory
                            </span>
                            <h2 className="mt-1 text-3xl font-bold tracking-tight">
                                Every Feature in CampusConnect ({filteredModules.length})
                            </h2>
                        </div>

                        {/* Live Search Box */}
                        <div className="relative w-full md:w-80">
                            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search features (e.g. bKash, AI, food, bus)..."
                                className="h-10 w-full rounded-xl border border-slate-300 bg-white pr-9 pl-9 text-sm outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/20 dark:border-slate-700 dark:bg-slate-900"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                >
                                    <X className="size-4" />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Category Filter Tabs */}
                    <div className="mt-6 flex flex-wrap gap-2">
                        {CATEGORIES.map((cat) => (
                            <button
                                key={cat.key}
                                type="button"
                                onClick={() => setActiveCategory(cat.key)}
                                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                                    activeCategory === cat.key
                                        ? 'bg-[var(--brand)] text-white shadow-sm'
                                        : 'border border-slate-200 bg-white text-slate-600 hover:border-[var(--brand)]/40 hover:text-[var(--brand)] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                                }`}
                            >
                                {cat.label}
                            </button>
                        ))}
                    </div>

                    {/* Module Cards Grid */}
                    {filteredModules.length === 0 ? (
                        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 p-12 text-center text-sm text-slate-500 dark:border-slate-700">
                            No modules match &ldquo;{searchQuery}&rdquo;. Try another keyword.
                        </div>
                    ) : (
                        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {filteredModules.map((mod) => {
                                const Icon = mod.icon;
                                const isSelected = previewModule?.title === mod.title;
                                return (
                                    <div
                                        key={mod.title}
                                        onClick={() => setPreviewModule(mod)}
                                        className={`group flex cursor-pointer flex-col rounded-2xl border bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-md dark:bg-slate-900/80 ${
                                            isSelected
                                                ? 'border-[var(--brand)] ring-2 ring-[var(--brand)]/15'
                                                : 'border-slate-200/90 hover:border-[var(--brand)]/50 dark:border-slate-800'
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div className={`inline-flex rounded-xl p-2.5 ${mod.color}`}>
                                                <Icon className="size-5" />
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                {mod.statKey && (
                                                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                                        {s[mod.statKey]} {mod.statLabel}
                                                    </span>
                                                )}
                                                {mod.badge && (
                                                    <span className="rounded-full bg-[var(--gold)]/25 px-2 py-0.5 text-[10px] font-bold text-[var(--gold-foreground)] dark:text-[var(--gold)]">
                                                        {mod.badge}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <h3 className="mt-3 text-base font-bold text-slate-900 group-hover:text-[var(--brand)] dark:text-white">
                                            {mod.title}
                                        </h3>
                                        <p className="mt-1 flex-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                                            {mod.desc}
                                        </p>

                                        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                                            <span className="text-[11px] font-medium text-slate-400">
                                                {mod.adminOnly ? 'Admin Access' : 'Student & Faculty'}
                                            </span>
                                            <Link
                                                href={auth?.user ? mod.href : login()}
                                                onClick={(e) => e.stopPropagation()}
                                                className="inline-flex items-center gap-1 font-semibold text-[var(--brand)] hover:underline"
                                            >
                                                {mod.adminOnly && !isAdmin && auth?.user ? 'Admin Only' : 'Launch'}
                                                <ArrowRight className="size-3.5" />
                                            </Link>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>

                {/* Live Activity Spotlight: Crowdfunding + Latest Newsletter */}
                <section id="spotlight" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                    <div className="grid gap-6 lg:grid-cols-12">
                        <div className="rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
                            <div className="mb-4 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <HandHeart className="size-5 text-rose-500" />
                                    <h3 className="text-lg font-bold">Live Charity &amp; Club Campaigns</h3>
                                </div>
                                <Link
                                    href={auth?.user ? '/crowdfunding' : login()}
                                    className="text-xs font-semibold text-[var(--brand)] hover:underline"
                                >
                                    View All →
                                </Link>
                            </div>
                            {featuredCampaigns.length === 0 ? (
                                <p className="text-sm text-slate-500">No approved campaigns published yet.</p>
                            ) : (
                                <div className="grid gap-4 md:grid-cols-3">
                                    {featuredCampaigns.map((c) => (
                                        <Link
                                            key={c.id}
                                            href={auth?.user ? `/crowdfunding/${c.id}` : login()}
                                            className="flex flex-col justify-between rounded-2xl border border-slate-200/80 p-4 transition hover:border-rose-400 dark:border-slate-800"
                                        >
                                            <div>
                                                <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:bg-rose-950/60 dark:text-rose-300">
                                                    {c.category}
                                                </span>
                                                <h4 className="mt-2 line-clamp-2 text-sm font-bold">{c.title}</h4>
                                                <p className="mt-1 text-[11px] text-slate-500">{c.organizer}</p>
                                            </div>
                                            <div className="mt-4">
                                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                                    <div className="h-full rounded-full bg-rose-500" style={{ width: `${c.progress_percent}%` }} />
                                                </div>
                                                <div className="mt-1.5 flex justify-between text-[11px] font-semibold">
                                                    <span className="text-rose-600">৳{c.raised_amount.toLocaleString()}</span>
                                                    <span className="text-slate-500">{c.progress_percent}%</span>
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="flex flex-col justify-between rounded-3xl border border-orange-200/70 bg-gradient-to-br from-orange-50 via-white to-amber-50 p-6 lg:col-span-4 dark:border-orange-900/50 dark:from-orange-950/30 dark:via-slate-900 dark:to-amber-950/20">
                            <div>
                                <div className="mb-3 flex items-center gap-2">
                                    <Newspaper className="size-5 text-orange-500" />
                                    <h3 className="text-lg font-bold">Latest Weekly Newsletter</h3>
                                </div>
                                {latestEdition ? (
                                    <>
                                        <span className="text-[11px] font-bold tracking-wider text-orange-700 uppercase dark:text-orange-300">
                                            Edition #{latestEdition.edition_number} • {latestEdition.published_at}
                                        </span>
                                        <h4 className="mt-2 text-xl font-bold">{latestEdition.title}</h4>
                                        {latestEdition.summary && (
                                            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                                                {latestEdition.summary}
                                            </p>
                                        )}
                                    </>
                                ) : (
                                    <p className="text-sm text-slate-500">Fresh campus stories every week.</p>
                                )}
                            </div>

                            <Link
                                href={auth?.user ? '/newsletter' : login()}
                                className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-700"
                            >
                                Read Newsletter
                                <ArrowRight className="size-4" />
                            </Link>
                        </div>
                    </div>
                </section>

                {/* Security & CTA Banner */}
                <section id="architecture" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
                    <div className="rounded-3xl bg-[var(--brand)] p-8 text-white shadow-lg sm:p-12">
                        <div className="grid items-center gap-8 md:grid-cols-12">
                            <div className="md:col-span-8">
                                <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                                    <ShieldCheck className="size-4 text-[var(--gold)]" />
                                    Verified, Safe &amp; Centralized
                                </div>
                                <h2 className="text-2xl font-bold sm:text-3xl">
                                    Built for real campus workflows.
                                </h2>
                                <p className="mt-2 max-w-2xl text-sm text-blue-100 sm:text-base">
                                    Single CampusConnect authentication, verified bKash donations with PDF receipts, Gemini AI grounded exclusively in approved PDFs, and transparent role-based admin moderation across all {ALL_MODULES.length} features.
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-3 md:col-span-4 md:justify-end">
                                <Link
                                    href={auth?.user ? dashboard() : register()}
                                    className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[var(--brand)] shadow transition hover:bg-blue-50"
                                >
                                    {auth?.user ? 'Go to Dashboard' : 'Join CampusConnect'}
                                    <ArrowRight className="size-4" />
                                </Link>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Footer */}
                <footer className="border-t border-slate-200 bg-white/70 py-8 text-xs text-slate-500 dark:border-slate-800 dark:bg-[#070b14] dark:text-slate-400">
                    <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6 lg:px-8">
                        <p className="font-medium">
                            © 2026 CampusConnect — CSE470 Software Engineering Project
                        </p>
                        <div className="flex flex-wrap justify-center gap-5">
                            <Link href="/crowdfunding" className="hover:text-[var(--brand)]">Crowdfunding</Link>
                            <Link href="/chatbot" className="hover:text-[var(--brand)]">AI Chatbot</Link>
                            <Link href="/registration-assistant" className="hover:text-[var(--brand)]">Registration</Link>
                            <Link href="/newsletter" className="hover:text-[var(--brand)]">Newsletter</Link>
                            <Link href="/gallery" className="hover:text-[var(--brand)]">Gallery</Link>
                        </div>
                    </div>
                </footer>
            </div>
        </>
    );
}
