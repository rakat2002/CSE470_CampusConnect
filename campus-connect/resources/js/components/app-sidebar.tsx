

import { Link, usePage } from '@inertiajs/react';
import {
    Briefcase,
    Bus,
    Car,
    FileText,
    HeartPulse,
    Home,
    Images,
    LayoutGrid,
    MessageCircleQuestion,
    PackageOpen,
    Newspaper,
    ShieldCheck,
    ShoppingBag,
    Ticket,
    Users,
    UtensilsCrossed,
    ClipboardList,
    Star,
    GraduationCap,
    CalendarDays,
    DoorOpen,
    Search,
    ChartNoAxesCombined,
} from 'lucide-react';

import AppLogo from '@/components/app-logo';
import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';

import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';

import { dashboard } from '@/routes';
import type { NavItem } from '@/types';

const mainNavItems: NavItem[] = [
    {
        title: 'Dashboard',
        href: dashboard(),
        icon: LayoutGrid,
    },
    {
        title: 'Faculty Directory',
        href: '/faculty',
        icon: GraduationCap,
    },
    {
        title: 'Transport Schedule',
        href: '/transport',
        icon: Bus,
    },
    {
        title: 'Carpool & Rides',
        href: '/rides',
        icon: Car,
        items: [
            {
                title: 'Find a Ride',
                href: '/rides',
            },
            {
                title: 'My Rides & Requests',
                href: '/rides/my-rides',
            },
        ],
    },
    {
        title: 'Housing & Roommates',
        href: '/housing',
        icon: Home,
        items: [
            {
                title: 'Browse Posts',
                href: '/housing',
            },
            {
                title: 'My Posts & Inquiries',
                href: '/housing/my-posts',
            },
        ],
    },
    {
        title: 'Alumni Directory',
        href: '/alumni',
        icon: Briefcase,
        items: [
            {
                title: 'Browse Alumni',
                href: '/alumni',
            },
            {
                title: 'My Alumni Profile',
                href: '/alumni/profile',
            },
        ],
    },
    {
        title: 'Blood Donation',
        href: '/blood/donors',
        icon: HeartPulse,
        items: [
            {
                title: 'Find Blood Donors',
                href: '/blood/donors',
            },
            {
                title: 'My Donor Profile',
                href: '/blood/my-donor',
            },
        ],
    },
    {
        title: 'Marketplace',
        href: '/marketplace',
        icon: ShoppingBag,
        items: [
            {
                title: 'Browse Products',
                href: '/marketplace',
            },
            {
                title: 'Sell an Item',
                href: '/marketplace/create',
            },
            {
                title: 'My Listings',
                href: '/marketplace/mine',
            },
        ],
    },
    {
        title: 'Collaboration Hub',
        href: '/collaboration',
        icon: Users,
    },
    {
        title: 'Study Buddy',
        href: '/study-buddy',
        icon: Users,
    },
    {
        title: 'Lost & Found',
        href: '/lost-found',
        icon: Search,
    },
    {
        title: 'Campus Events',
        href: '/events',
        icon: CalendarDays,
        items: [
            {
                title: 'Browse Events',
                href: '/events',
            },
            {
                title: 'Create Event',
                href: '/events/create',
            },
            {
                title: 'My Events',
                href: '/events/mine',
            },
        ],
    },
    {
        title: 'Personal Study Planner',
        href: '/study-planner',
        icon: ClipboardList,
    },
    {
        title: 'Feedback & Rating',
        href: '/feedback',
        icon: Star,
    },
    {
        title: 'Study Resources',
        href: '/resources',
        icon: FileText,
    },
    {
        title: 'Q&A Help',
        href: '/questions',
        icon: MessageCircleQuestion,
    },
    {
        title: 'Borrowing Hub',
        href: '/borrow',
        icon: PackageOpen,
    },
    {
        title: 'Campus Food',
        href: '/food',
        icon: UtensilsCrossed,
    },
    {
        title: 'Campus Queue',
        href: '/queue',
        icon: Ticket,
    },
    {
        title: 'Weekly Newsletter',
        href: '/newsletter',
        icon: Newspaper,
    },
    {
        title: 'Memory Gallery',
        href: '/gallery',
        icon: Images,
    },
];

const footerNavItems: NavItem[] = [];

export function AppSidebar() {
    const { auth } = usePage().props as unknown as {
        auth: { user: { role?: string } };
    };

    const isAdmin = auth.user?.role === 'admin';

    const navItems: NavItem[] = isAdmin
        ? [
              ...mainNavItems,
              {
                  title: 'Management',
                  href: '/admin/semester-calendars',
                  icon: CalendarDays,
                  items: [
                      {
                          title: 'Semester & Academic Calendar Management',
                          href: '/admin/semester-calendars',
                      },
                      {
                          title: 'Classroom & Routine Management',
                          href: '/admin/classroom-routines',
                      },
                      {
                          title: 'Alumni Verification',
                          href: '/admin/alumni',
                      },
                      {
                          title: 'Campus Events Management',
                          href: '/admin/events',
                      },
                  ],
              },
              {
                  title: 'Admin Panel',
                  href: '/admin',
                  icon: ShieldCheck,
              },
          ]
        : [
              ...mainNavItems,
              {
                  title: 'Academic Study Analytics',
                  href: '/study-analytics',
                  icon: ChartNoAxesCombined,
              },
              {
                  title: 'Semester & Academic Calendar',
                  href: '/semester-calendar',
                  icon: CalendarDays,
              },
              {
                  title: 'Find a Free Classroom',
                  href: '/classrooms',
                  icon: DoorOpen,
              },
          ];

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={navItems} />
            </SidebarContent>

            <SidebarFooter>
                <NavFooter
                    items={footerNavItems}
                    className="mt-auto"
                />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
