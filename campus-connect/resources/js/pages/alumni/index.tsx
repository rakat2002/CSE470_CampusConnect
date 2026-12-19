import { Head, Link, router } from '@inertiajs/react';
import { Briefcase, GraduationCap, MapPin, Search, ShieldCheck, UserRound } from 'lucide-react';
import { useState } from 'react';
import { PageBanner, StatusBadge } from '@/components/member4-ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface AlumniCard {
    id: number;
    user_id: number;
    name: string;
    department: string;
    graduation_year: number;
    batch: string | null;
    company: string | null;
    job_title: string | null;
    industry: string | null;
    location: string | null;
    skills: string | null;
    mentorship_available: boolean;
}

interface Props {
    alumni: {
        data: AlumniCard[];
        links: { url: string | null; label: string; active: boolean }[];
    };
    departments: string[];
    filters: {
        search?: string;
        department?: string;
        batch?: string;
        industry?: string;
        location?: string;
        mentorship?: string;
    };
    hasProfile: boolean;
    isAdmin: boolean;
}

export default function AlumniIndex({ alumni, departments, filters, hasProfile, isAdmin }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [department, setDepartment] = useState(filters.department ?? '');
    const [batch, setBatch] = useState(filters.batch ?? '');
    const [industry, setIndustry] = useState(filters.industry ?? '');
    const [location, setLocation] = useState(filters.location ?? '');
    const [mentorship, setMentorship] = useState(filters.mentorship === '1');

    function applyFilters(e?: React.FormEvent) {
        e?.preventDefault();
        router.get(
            '/alumni',
            {
                search: search || undefined,
                department: department || undefined,
                batch: batch || undefined,
                industry: industry || undefined,
                location: location || undefined,
                mentorship: mentorship ? '1' : undefined,
            },
            { preserveState: true, replace: true },
        );
    }

    function clearFilters() {
        setSearch('');
        setDepartment('');
        setBatch('');
        setIndustry('');
        setLocation('');
        setMentorship(false);
        router.get('/alumni', {}, { preserveState: true, replace: true });
    }

    return (
        <>
            <Head title="Alumni Directory" />

            <div className="flex flex-col gap-6 p-6">
                <PageBanner
                    title="Alumni Directory"
                    subtitle="Connect with verified BRAC University alumni for career guidance and mentorship."
                >
                    <Button asChild variant="secondary">
                        <Link href="/alumni/profile">
                            <UserRound /> {hasProfile ? 'My Alumni Profile & Requests' : 'Become an Alumni Mentor'}
                        </Link>
                    </Button>
                    {isAdmin && (
                        <Button asChild className="bg-gold text-gold-foreground hover:bg-gold/90">
                            <Link href="/admin/alumni">
                                <ShieldCheck /> Verify Alumni
                            </Link>
                        </Button>
                    )}
                </PageBanner>

                <form onSubmit={applyFilters} className="grid gap-3 rounded-xl border bg-card p-4 md:grid-cols-6">
                    <div className="md:col-span-2">
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search name, company, skills..."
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
                    <Input value={batch} onChange={(e) => setBatch(e.target.value)} placeholder="Batch (e.g. Spring 22)" />
                    <Input value={industry} onChange={(e) => setIndustry(e.target.value)} placeholder="Industry" />
                    <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location" />

                    <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-6">
                        <label className="flex items-center gap-2 text-sm">
                            <input
                                type="checkbox"
                                checked={mentorship}
                                onChange={(e) => setMentorship(e.target.checked)}
                                className="rounded"
                            />
                            Available for mentorship only
                        </label>
                        <div className="flex gap-2">
                            <Button type="button" variant="outline" onClick={clearFilters}>Clear</Button>
                            <Button type="submit">
                                <Search /> Search
                            </Button>
                        </div>
                    </div>
                </form>

                {alumni.data.length === 0 ? (
                    <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
                        No verified alumni matched your search.
                    </div>
                ) : (
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {alumni.data.map((person) => (
                            <div key={person.id} className="flex flex-col justify-between gap-4 rounded-xl border bg-card p-5 shadow-sm">
                                <div className="space-y-2">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <h2 className="text-lg font-semibold">{person.name}</h2>
                                            <p className="text-sm text-muted-foreground">
                                                {person.department} · Class of {person.graduation_year}
                                                {person.batch ? ` (${person.batch})` : ''}
                                            </p>
                                        </div>
                                        <StatusBadge
                                            status={person.mentorship_available ? 'available' : 'closed'}
                                            label={person.mentorship_available ? 'Open' : 'Unavailable'}
                                        />
                                    </div>

                                    {(person.job_title || person.company) && (
                                        <p className="flex items-center gap-2 text-sm">
                                            <Briefcase className="size-4 text-brand" />
                                            <span>
                                                {[person.job_title, person.company].filter(Boolean).join(' at ')}
                                            </span>
                                        </p>
                                    )}

                                    {person.industry && (
                                        <p className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <GraduationCap className="size-4" /> {person.industry}
                                        </p>
                                    )}

                                    {person.location && (
                                        <p className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <MapPin className="size-4" /> {person.location}
                                        </p>
                                    )}

                                    {person.skills && (
                                        <p className="pt-1 text-xs text-muted-foreground">
                                            <span className="font-medium text-foreground">Skills:</span> {person.skills}
                                        </p>
                                    )}
                                </div>

                                <Button asChild variant="outline" className="w-full">
                                    <Link href={`/alumni/${person.id}`}>View Profile</Link>
                                </Button>
                            </div>
                        ))}
                    </div>
                )}

                {alumni.links.length > 3 && (
                    <div className="flex flex-wrap justify-center gap-1">
                        {alumni.links.map((link, i) => (
                            <Button
                                key={i}
                                asChild={Boolean(link.url)}
                                variant={link.active ? 'default' : 'outline'}
                                size="sm"
                                disabled={!link.url}
                            >
                                {link.url ? (
                                    <Link href={link.url} dangerouslySetInnerHTML={{ __html: link.label }} />
                                ) : (
                                    <span dangerouslySetInnerHTML={{ __html: link.label }} />
                                )}
                            </Button>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}
