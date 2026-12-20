import { Head, Link, router, useForm } from '@inertiajs/react';
import { ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface SectionRow {
    id: number;
    section_code: string;
    faculty_name: string;
    seat_capacity: number;
    seats_taken: number;
    is_offered: boolean;
}

interface CourseRow {
    id: number;
    course_code: string;
    course_title: string;
    department: string;
    credits: number;
    is_lab: boolean;
    semester_level: number;
    is_offered: boolean;
    prerequisite_ids: number[];
    prerequisite_codes: string[];
    sections: SectionRow[];
}

interface RuleRow {
    id: number;
    department: string;
    min_credits: number;
    max_credits: number;
    active_semester: string;
}

export default function RegistrationAdmin({
    courses,
    rules,
}: {
    courses: CourseRow[];
    rules: RuleRow[];
}) {
    const [tab, setTab] = useState<'courses' | 'rules'>('courses');

    const ruleForm = useForm({
        department: 'CSE',
        min_credits: 9,
        max_credits: 18,
        active_semester: 'Spring 2027',
    });

    const saveRule = (e: React.FormEvent) => {
        e.preventDefault();
        ruleForm.post('/admin/registration-assistant/rules');
    };

    const updateSection = (s: SectionRow, field: string, value: string | number | boolean) => {
        router.patch(
            `/admin/registration-assistant/sections/${s.id}`,
            {
                faculty_name: field === 'faculty_name' ? value : s.faculty_name,
                seat_capacity: field === 'seat_capacity' ? Number(value) : s.seat_capacity,
                seats_taken: field === 'seats_taken' ? Number(value) : s.seats_taken,
                is_offered: field === 'is_offered' ? value : s.is_offered,
            },
            { preserveScroll: true },
        );
    };

    const toggleCourseOffered = (c: CourseRow) => {
        router.patch(
            `/admin/registration-assistant/courses/${c.id}`,
            {
                department: c.department,
                credits: c.credits,
                is_lab: c.is_lab,
                semester_level: c.semester_level,
                is_offered: !c.is_offered,
                prerequisite_ids: c.prerequisite_ids,
            },
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title="Course Registration Admin" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <ShieldCheck className="size-6 text-[var(--brand)]" />
                        <h1 className="text-2xl font-bold">Registration Assistant Admin</h1>
                    </div>
                    <Button variant="outline" asChild>
                        <Link href="/registration-assistant">Student View</Link>
                    </Button>
                </div>

                <div className="flex gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
                    <button
                        type="button"
                        onClick={() => setTab('courses')}
                        className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${tab === 'courses' ? 'bg-[var(--brand)] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                    >
                        Courses & Seat Availability
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab('rules')}
                        className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${tab === 'rules' ? 'bg-[var(--brand)] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                    >
                        Credit Limits & Rules
                    </button>
                </div>

                {tab === 'courses' && (
                    <div className="space-y-4">
                        <p className="text-xs text-slate-500">
                            Course, Section, Room and TimeSlot records originate from Classroom & Routine Management CSV uploads. Manage offering status, seat capacities, and faculty here.
                        </p>
                        {courses.map((c) => (
                            <div key={c.id} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <h3 className="font-bold">
                                            {c.course_code} — {c.course_title}
                                            <span className="ml-2 text-xs font-normal text-slate-500">
                                                {c.credits} cr • Sem {c.semester_level} {c.is_lab ? '• Lab' : ''}
                                            </span>
                                        </h3>
                                        <p className="text-xs text-slate-500">
                                            Prerequisites: {c.prerequisite_codes.length > 0 ? c.prerequisite_codes.join(', ') : 'None'}
                                        </p>
                                    </div>
                                    <Button
                                        size="sm"
                                        variant={c.is_offered ? 'default' : 'outline'}
                                        onClick={() => toggleCourseOffered(c)}
                                    >
                                        {c.is_offered ? 'Offered' : 'Not Offered'}
                                    </Button>
                                </div>

                                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                    {c.sections.map((s) => (
                                        <div key={s.id} className="space-y-2 rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-800/50">
                                            <div className="flex items-center justify-between font-semibold">
                                                <span>Section {s.section_code}</span>
                                                <span className="text-slate-500">{s.faculty_name}</span>
                                            </div>
                                            <div className="grid grid-cols-2 gap-2">
                                                <div>
                                                    <span className="text-[10px] text-slate-400">Taken</span>
                                                    <Input
                                                        type="number"
                                                        className="h-7 text-xs"
                                                        defaultValue={s.seats_taken}
                                                        onBlur={(e) => updateSection(s, 'seats_taken', e.target.value)}
                                                    />
                                                </div>
                                                <div>
                                                    <span className="text-[10px] text-slate-400">Capacity</span>
                                                    <Input
                                                        type="number"
                                                        className="h-7 text-xs"
                                                        defaultValue={s.seat_capacity}
                                                        onBlur={(e) => updateSection(s, 'seat_capacity', e.target.value)}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {tab === 'rules' && (
                    <div className="grid gap-6 md:grid-cols-2">
                        <form onSubmit={saveRule} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                            <h2 className="font-bold">Update Department Credit Rule</h2>
                            <div>
                                <Label>Department</Label>
                                <Input value={ruleForm.data.department} onChange={(e) => ruleForm.setData('department', e.target.value)} required />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <Label>Min Credits</Label>
                                    <Input type="number" step="0.5" value={ruleForm.data.min_credits} onChange={(e) => ruleForm.setData('min_credits', Number(e.target.value))} required />
                                </div>
                                <div>
                                    <Label>Max Credits</Label>
                                    <Input type="number" step="0.5" value={ruleForm.data.max_credits} onChange={(e) => ruleForm.setData('max_credits', Number(e.target.value))} required />
                                </div>
                            </div>
                            <div>
                                <Label>Active Semester</Label>
                                <Input value={ruleForm.data.active_semester} onChange={(e) => ruleForm.setData('active_semester', e.target.value)} required />
                            </div>
                            <Button type="submit" disabled={ruleForm.processing}>Save Rule</Button>
                        </form>

                        <div className="space-y-2">
                            {rules.map((r) => (
                                <div key={r.id} className="rounded-xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-slate-900">
                                    <p className="font-bold">{r.department} — {r.active_semester}</p>
                                    <p className="text-xs text-slate-500">Permitted range: {r.min_credits} to {r.max_credits} credits</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

RegistrationAdmin.layout = {
    breadcrumbs: [
        { title: 'Admin', href: '/admin' },
        { title: 'Registration Rules', href: '/admin/registration-assistant' },
    ],
};
