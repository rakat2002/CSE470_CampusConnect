import { Head, Link, router } from '@inertiajs/react';
import { CalendarClock, Mail, MapPin, Search } from 'lucide-react';
import { useState } from 'react';
import { PageBanner } from '@/components/member4-ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface FacultyItem {
    id: number;
    name: string;
    department: string;
    designation: string | null;
    email: string | null;
    office_location: string | null;
    courses: string | null;
    research_interests: string | null;
    consultation_days: string | null;
    consultation_hours: string | null;
    slots_count: number;
}

interface Props {
    faculty: FacultyItem[];
    departments: string[];
    filters: {
        search: string | null;
        department: string | null;
    };
    canManage: boolean;
}

export default function FacultyIndex({ faculty, departments, filters, canManage }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [department, setDepartment] = useState(filters.department ?? '');

    function applyFilters(e?: React.FormEvent) {
        e?.preventDefault();
        router.get(
            '/faculty',
            { search: search || undefined, department: department || undefined },
            { preserveState: true, replace: true },
        );
    }

    return (
        <>
            <Head title="Faculty Directory" />

            <div className="flex flex-col gap-6 p-6">
                <PageBanner
                    title="Faculty Directory & Consultation Hours"
                    subtitle="Search faculty by name, department, designation, courses, or research interests and book consultation slots."
                >
                    <Button asChild variant="secondary">
                        <Link href="/faculty/manage">
                            <CalendarClock /> {canManage ? 'Manage Consultations & Slots' : 'My Consultation Requests'}
                        </Link>
                    </Button>
                </PageBanner>

                <form onSubmit={applyFilters} className="grid gap-3 rounded-xl border bg-card p-4 md:grid-cols-4">
                    <div className="md:col-span-2">
                        <Input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search name, designation, course, or research interest..."
                        />
                    </div>
                    <select
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        className="h-9 rounded-md border bg-background px-3 text-sm"
                    >
                        <option value="">All departments</option>
                        {departments.map((d) => (
                            <option key={d} value={d}>{d}</option>
                        ))}
                    </select>
                    <Button type="submit">
                        <Search /> Search
                    </Button>
                </form>

                {faculty.length === 0 ? (
                    <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
                        No faculty members matched your search.
                    </div>
                ) : (
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {faculty.map((member) => (
                            <div key={member.id} className="flex flex-col justify-between gap-4 rounded-xl border bg-card p-5 shadow-sm">
                                <div className="space-y-2">
                                    <div>
                                        <h2 className="text-lg font-semibold">{member.name}</h2>
                                        <p className="text-sm text-muted-foreground">
                                            {member.designation ?? 'Faculty Member'} · {member.department}
                                        </p>
                                    </div>

                                    {member.office_location && (
                                        <p className="flex items-center gap-1.5 text-sm">
                                            <MapPin className="size-4 text-brand" /> {member.office_location}
                                        </p>
                                    )}
                                    {member.email && (
                                        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                                            <Mail className="size-4" /> {member.email}
                                        </p>
                                    )}
                                    {member.courses && (
                                        <p className="text-xs text-muted-foreground">
                                            <span className="font-medium text-foreground">Courses:</span> {member.courses}
                                        </p>
                                    )}
                                    {member.research_interests && (
                                        <p className="text-xs text-muted-foreground">
                                            <span className="font-medium text-foreground">Research:</span> {member.research_interests}
                                        </p>
                                    )}
                                    <p className="text-xs font-medium text-brand">
                                        {member.slots_count > 0
                                            ? `${member.slots_count} weekly consultation slot(s)`
                                            : member.consultation_days
                                                ? `${member.consultation_days}${member.consultation_hours ? ` · ${member.consultation_hours}` : ''}`
                                                : 'No slots posted yet'}
                                    </p>
                                </div>

                                <Button asChild variant="outline" className="w-full">
                                    <Link href={`/faculty/${member.id}`}>View Slots & Request</Link>
                                </Button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}
