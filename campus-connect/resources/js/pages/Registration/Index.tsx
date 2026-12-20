import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    BookOpen,
    CalendarCheck2,
    CheckCircle2,
    Copy,
    Download,
    Image as ImageIcon,
    Plus,
    ShieldCheck,
    Star,
    Trash2,
} from 'lucide-react';
import { useRef, useState } from 'react';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface ScheduleSlot {
    day_of_week: string;
    start_time: string;
    end_time: string;
    room: string;
}

interface RoutineItem {
    id: number;
    course_id: number;
    section_id: number;
    course_code: string;
    course_title: string;
    section_code: string;
    credits: number;
    is_lab: boolean;
    faculty_name: string;
    seats_left: number;
    schedules: ScheduleSlot[];
}

interface ValidationResult {
    valid: boolean;
    total_credits: number;
    course_count: number;
    min_credits: number;
    max_credits: number;
    conflicts: {
        type: string;
        message: string;
        course_id: number | null;
        suggestion?: { section_id: number; section_code: string; label: string } | null;
    }[];
    warnings: {
        type: string;
        message: string;
        course_id: number | null;
        suggestion?: { section_id: number; section_code: string; label: string } | null;
    }[];
    days: string[];
    all_prereqs_met: boolean;
    all_seats_available: boolean;
}

interface Routine {
    id: number;
    name: string;
    semester: string;
    notes?: string | null;
    preferred_days: string[];
    is_preferred: boolean;
    items: RoutineItem[];
    validation: ValidationResult;
}

interface CourseOption {
    id: number;
    course_code: string;
    course_title: string;
    department: string;
    credits: number;
    is_lab: boolean;
    semester_level: number;
    is_offered: boolean;
    is_completed: boolean;
    prerequisites: string[];
    missing_prerequisites: string[];
    sections: {
        id: number;
        section_code: string;
        faculty_name: string;
        seat_capacity: number;
        seats_taken: number;
        seats_left: number;
        is_offered: boolean;
        schedules: ScheduleSlot[];
    }[];
}

interface AdviceData {
    recommended: {
        course_id: number;
        course_code: string;
        course_title: string;
        credits: number;
        semester_number: number;
        suggested_section: { section_id: number; section_code: string; seats_left: number };
        reason: string;
    }[];
    later_semester: {
        course_id: number;
        course_code: string;
        course_title: string;
        credits: number;
        semester_number: number;
        reason: string;
    }[];
    missing_required: {
        course_id: number;
        course_code: string;
        course_title: string;
        semester_number: number;
        credits: number;
    }[];
    completed_credits: number;
    remaining_credits: number;
    total_plan_credits: number;
    completion_percent: number;
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'];
const TIME_SLOTS = ['08:00', '09:30', '11:00', '12:30', '14:00', '15:30'];

export default function RegistrationIndex({
    routines,
    activeRoutineId,
    courses,
    advice,
    rule,
    isAdmin,
}: {
    routines: Routine[];
    activeRoutineId: number | null;
    courses: CourseOption[];
    completedCourseIds: number[];
    advice: AdviceData;
    rule: { department: string; min_credits: number; max_credits: number; active_semester: string };
    isAdmin: boolean;
}) {
    const [tab, setTab] = useState<'builder' | 'compare' | 'advice'>('builder');
    const [courseSearch, setCourseSearch] = useState('');
    const [onlyAvailable, setOnlyAvailable] = useState(false);
    const [sectionError, setSectionError] = useState<string | null>(null);
    const calendarRef = useRef<HTMLDivElement>(null);

    const activeRoutine = routines.find((r) => r.id === activeRoutineId) ?? routines[0] ?? null;

    const newRoutineForm = useForm({
        name: '',
        semester: rule.active_semester,
    });

    const createRoutine = (e: React.FormEvent) => {
        e.preventDefault();
        newRoutineForm.post('/registration-assistant/routines', {
            onSuccess: () => newRoutineForm.reset('name'),
        });
    };

    const selectRoutine = (id: number) => {
        router.get('/registration-assistant', { routine: id }, { preserveState: true });
    };

    const duplicate = (id: number) => router.post(`/registration-assistant/routines/${id}/duplicate`);
    const setPreferred = (id: number) => router.patch(`/registration-assistant/routines/${id}/prefer`);
    const destroy = (id: number) => {
        if (confirm('Delete this routine?')) {
            router.delete(`/registration-assistant/routines/${id}`);
        }
    };

    const addCourse = (courseId: number, sectionId: number) => {
        if (!activeRoutine) return;
        setSectionError(null);
        router.post(
            `/registration-assistant/routines/${activeRoutine.id}/courses`,
            { course_id: courseId, section_id: sectionId },
            {
                preserveScroll: true,
                onError: (errors) => {
                    setSectionError((errors as Record<string, string>).section || 'Could not add section.');
                },
            },
        );
    };

    const removeCourse = (courseId: number) => {
        if (!activeRoutine) return;
        router.delete(`/registration-assistant/routines/${activeRoutine.id}/courses/${courseId}`, {
            preserveScroll: true,
        });
    };

    const toggleCompleted = (courseId: number) => {
        router.post('/registration-assistant/completed-courses/toggle', { course_id: courseId }, { preserveScroll: true });
    };

    const exportPng = () => {
        if (!activeRoutine) return;
        const canvas = document.createElement('canvas');
        canvas.width = 1200;
        canvas.height = 720;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Background
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Header bar
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(0, 0, canvas.width, 90);
        ctx.fillStyle = '#d9a421';
        ctx.fillRect(0, 90, canvas.width, 5);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 28px sans-serif';
        ctx.fillText(`CampusConnect — ${activeRoutine.name}`, 36, 42);
        ctx.font = '15px sans-serif';
        ctx.fillStyle = '#dbeafe';
        ctx.fillText(
            `Semester: ${activeRoutine.semester}  |  Total Credits: ${activeRoutine.validation.total_credits}  |  Courses: ${activeRoutine.validation.course_count}`,
            36,
            70,
        );

        const startX = 36;
        const startY = 120;
        const timeW = 120;
        const dayW = 200;
        const headerH = 42;
        const rowH = 82;

        // Header row
        ctx.fillStyle = '#eef2ff';
        ctx.fillRect(startX, startY, timeW, headerH);
        ctx.strokeStyle = '#cbd5e1';
        ctx.strokeRect(startX, startY, timeW, headerH);
        ctx.fillStyle = '#1e293b';
        ctx.font = 'bold 14px sans-serif';
        ctx.fillText('Time', startX + 36, startY + 26);

        DAYS.forEach((day, di) => {
            const x = startX + timeW + di * dayW;
            ctx.fillStyle = '#eef2ff';
            ctx.fillRect(x, startY, dayW, headerH);
            ctx.strokeRect(x, startY, dayW, headerH);
            ctx.fillStyle = '#1e293b';
            ctx.fillText(day, x + 65, startY + 26);
        });

        TIME_SLOTS.forEach((slot, si) => {
            const y = startY + headerH + si * rowH;
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(startX, y, timeW, rowH);
            ctx.strokeRect(startX, y, timeW, rowH);
            ctx.fillStyle = '#475569';
            ctx.font = 'bold 13px sans-serif';
            ctx.fillText(slot, startX + 34, y + 46);

            DAYS.forEach((day, di) => {
                const x = startX + timeW + di * dayW;
                const match = activeRoutine.items.find((it) =>
                    it.schedules.some((sc) => sc.day_of_week === day && sc.start_time.startsWith(slot)),
                );
                ctx.fillStyle = match ? '#dbeafe' : '#ffffff';
                ctx.fillRect(x, y, dayW, rowH);
                ctx.strokeRect(x, y, dayW, rowH);

                if (match) {
                    const sc = match.schedules.find((s) => s.day_of_week === day && s.start_time.startsWith(slot));
                    ctx.fillStyle = '#1e3a8a';
                    ctx.font = 'bold 14px sans-serif';
                    ctx.fillText(`${match.course_code} [${match.section_code}]`, x + 12, y + 34);
                    ctx.fillStyle = '#334155';
                    ctx.font = '12px sans-serif';
                    ctx.fillText(`${sc?.room ?? 'TBA'} • ${match.credits} cr`, x + 12, y + 56);
                }
            });
        });

        ctx.fillStyle = '#92400e';
        ctx.font = '12px sans-serif';
        ctx.fillText('Note: Saving or exporting a routine does NOT mean official university registration.', 36, 688);

        const link = document.createElement('a');
        link.download = `routine-${activeRoutine.name.replace(/\s+/g, '-')}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
    };

    const filteredCourses = courses.filter((c) => {
        const q = courseSearch.trim().toLowerCase();
        const matchesQuery =
            !q || c.course_code.toLowerCase().includes(q) || c.course_title.toLowerCase().includes(q);
        const matchesAvail = !onlyAvailable || (c.is_offered && c.sections.some((s) => s.seats_left > 0));
        return matchesQuery && matchesAvail;
    });

    return (
        <>
            <Head title="Course Registration Assistant" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <div className="flex items-center gap-2">
                            <CalendarCheck2 className="size-6 text-[var(--brand)]" />
                            <h1 className="text-2xl font-bold tracking-tight">
                                Course Registration Assistant
                            </h1>
                            <Badge variant="outline">{rule.active_semester}</Badge>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                            Build & compare dummy routines before advising ({rule.department} limit: {rule.min_credits}–{rule.max_credits} credits). Saving a routine does not mean official registration.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {isAdmin && (
                            <Button variant="outline" size="sm" asChild>
                                <Link href="/admin/registration-assistant">
                                    <ShieldCheck className="mr-1.5 size-4" />
                                    Manage Rules & Seats
                                </Link>
                            </Button>
                        )}
                        {activeRoutine && (
                            <>
                                <Button variant="outline" size="sm" onClick={exportPng}>
                                    <ImageIcon className="mr-1.5 size-4" />
                                    Export PNG
                                </Button>
                                <Button variant="outline" size="sm" asChild>
                                    <a href={`/registration-assistant/routines/${activeRoutine.id}/export-pdf`}>
                                        <Download className="mr-1.5 size-4" />
                                        Export PDF
                                    </a>
                                </Button>
                            </>
                        )}
                    </div>
                </div>

                {/* Routine Switcher & Create */}
                <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-wrap items-center gap-2">
                        {routines.map((r) => (
                            <button
                                key={r.id}
                                type="button"
                                onClick={() => selectRoutine(r.id)}
                                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${activeRoutine?.id === r.id ? 'border-[var(--brand)] bg-[var(--brand)] text-white' : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'}`}
                            >
                                {r.is_preferred && <Star className="size-3.5 fill-amber-400 text-amber-400" />}
                                {r.name}
                                <span className="opacity-75">({r.validation.total_credits}cr)</span>
                            </button>
                        ))}
                    </div>

                    <form onSubmit={createRoutine} className="flex items-center gap-2">
                        <Input
                            placeholder="New routine name..."
                            className="h-8 w-48 text-xs"
                            value={newRoutineForm.data.name}
                            onChange={(e) => newRoutineForm.setData('name', e.target.value)}
                            required
                        />
                        <Button type="submit" size="sm" disabled={newRoutineForm.processing}>
                            <Plus className="mr-1 size-3.5" /> Create
                        </Button>
                    </form>
                </div>

                {/* Tabs */}
                <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
                    <button
                        type="button"
                        onClick={() => setTab('builder')}
                        className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${tab === 'builder' ? 'bg-[var(--brand)] text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}
                    >
                        Routine Builder
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab('compare')}
                        className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${tab === 'compare' ? 'bg-[var(--brand)] text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}
                    >
                        Compare Routines ({routines.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab('advice')}
                        className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${tab === 'advice' ? 'bg-[var(--brand)] text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}
                    >
                        Advice & Progress ({advice.completion_percent}%)
                    </button>
                </div>

                {tab === 'builder' && activeRoutine && (
                    <div className="grid gap-6 xl:grid-cols-12">
                        {/* Left: Calendar & Validation */}
                        <div className="space-y-4 xl:col-span-8">
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
                                <div>
                                    <h2 className="flex items-center gap-2 font-bold">
                                        {activeRoutine.name}
                                        {activeRoutine.is_preferred && (
                                            <Badge className="bg-amber-500 text-white">Preferred</Badge>
                                        )}
                                    </h2>
                                    <p className="text-xs text-slate-500">
                                        {activeRoutine.validation.course_count} courses •{' '}
                                        <strong>{activeRoutine.validation.total_credits}</strong> / {rule.max_credits} credits
                                    </p>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                    {!activeRoutine.is_preferred && (
                                        <Button size="sm" variant="outline" onClick={() => setPreferred(activeRoutine.id)}>
                                            <Star className="mr-1 size-3.5" /> Set Preferred
                                        </Button>
                                    )}
                                    <Button size="sm" variant="outline" onClick={() => duplicate(activeRoutine.id)}>
                                        <Copy className="mr-1 size-3.5" /> Duplicate
                                    </Button>
                                    <Button size="sm" variant="ghost" className="text-red-600" onClick={() => destroy(activeRoutine.id)}>
                                        <Trash2 className="size-4" />
                                    </Button>
                                </div>
                            </div>

                            {sectionError && (
                                <div className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-xs font-medium text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                                    <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                                    <span>{sectionError}</span>
                                </div>
                            )}

                            {/* Validation Summary */}
                            {activeRoutine.validation.conflicts.length > 0 || activeRoutine.validation.warnings.length > 0 ? (
                                <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/60 dark:bg-amber-950/20">
                                    {activeRoutine.validation.conflicts.map((c, idx) => (
                                        <div key={idx} className="flex flex-wrap items-center justify-between gap-2 text-xs text-red-700 dark:text-red-300">
                                            <span className="inline-flex items-center gap-1.5">
                                                <AlertTriangle className="size-3.5 shrink-0" />
                                                {c.message}
                                            </span>
                                            {c.suggestion && c.course_id && (
                                                <Button size="sm" variant="outline" className="h-6 text-[11px]" onClick={() => addCourse(c.course_id!, c.suggestion!.section_id)}>
                                                    {c.suggestion.label}
                                                </Button>
                                            )}
                                        </div>
                                    ))}
                                    {activeRoutine.validation.warnings.map((w, idx) => (
                                        <div key={`w-${idx}`} className="flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800 dark:text-amber-300">
                                            <span>• {w.message}</span>
                                            {w.suggestion && w.course_id && (
                                                <Button size="sm" variant="outline" className="h-6 text-[11px]" onClick={() => addCourse(w.course_id!, w.suggestion!.section_id)}>
                                                    {w.suggestion.label}
                                                </Button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/20 dark:text-emerald-300">
                                    <CheckCircle2 className="size-4" />
                                    Routine validated — no overlaps, prerequisites met, seats available, and credits within range!
                                </div>
                            )}

                            {/* Weekly Calendar Grid */}
                            <div ref={calendarRef} className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                                <table className="w-full min-w-[680px] border-collapse text-xs">
                                    <thead>
                                        <tr className="bg-[var(--brand-soft)] text-left font-bold text-slate-700 dark:text-slate-200">
                                            <th className="w-24 border border-slate-200 px-3 py-2.5 dark:border-slate-800">Time</th>
                                            {DAYS.map((day) => (
                                                <th key={day} className="border border-slate-200 px-3 py-2.5 dark:border-slate-800">{day}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {TIME_SLOTS.map((slot) => (
                                            <tr key={slot}>
                                                <td className="border border-slate-200 bg-slate-50 px-3 py-3 font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-800/40">
                                                    {slot}
                                                </td>
                                                {DAYS.map((day) => {
                                                    const item = activeRoutine.items.find((it) =>
                                                        it.schedules.some((sc) => sc.day_of_week === day && sc.start_time.startsWith(slot)),
                                                    );
                                                    const sched = item?.schedules.find(
                                                        (sc) => sc.day_of_week === day && sc.start_time.startsWith(slot),
                                                    );
                                                    return (
                                                        <td key={day} className="h-20 border border-slate-200 p-1.5 align-top dark:border-slate-800">
                                                            {item && (
                                                                <div className="flex h-full flex-col justify-between rounded-lg bg-blue-50 p-2 text-blue-950 ring-1 ring-blue-200 dark:bg-blue-950/60 dark:text-blue-100 dark:ring-blue-800">
                                                                    <div className="flex items-start justify-between gap-1">
                                                                        <span className="font-bold">
                                                                            {item.course_code} [{item.section_code}]
                                                                        </span>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => removeCourse(item.course_id)}
                                                                            className="text-blue-400 hover:text-red-500"
                                                                            title="Remove"
                                                                        >
                                                                            ×
                                                                        </button>
                                                                    </div>
                                                                    <span className="text-[10px] opacity-80">
                                                                        {sched?.room} • {item.faculty_name}
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </td>
                                                    );
                                                })}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Right: Course & Section Picker */}
                        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 xl:col-span-4 dark:border-slate-800 dark:bg-slate-900">
                            <h3 className="flex items-center gap-2 font-bold">
                                <BookOpen className="size-4 text-[var(--brand)]" />
                                Add Courses & Sections
                            </h3>

                            <div className="space-y-2">
                                <Input
                                    placeholder="Search by code or title..."
                                    value={courseSearch}
                                    onChange={(e) => setCourseSearch(e.target.value)}
                                    className="h-8 text-xs"
                                />
                                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                                    <input
                                        type="checkbox"
                                        checked={onlyAvailable}
                                        onChange={(e) => setOnlyAvailable(e.target.checked)}
                                    />
                                    Show only offered with open seats
                                </label>
                            </div>

                            <div className="max-h-[540px] space-y-3 overflow-y-auto pr-1">
                                {filteredCourses.map((c) => {
                                    const selectedItem = activeRoutine.items.find((i) => i.course_id === c.id);
                                    return (
                                        <div key={c.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <p className="text-sm font-bold">
                                                        {c.course_code}
                                                        <span className="ml-1.5 text-[11px] font-normal text-slate-500">
                                                            {c.credits} cr {c.is_lab ? '• Lab' : ''}
                                                        </span>
                                                    </p>
                                                    <p className="text-xs text-slate-500">{c.course_title}</p>
                                                </div>
                                                {c.is_completed && <Badge variant="secondary">Done</Badge>}
                                            </div>

                                            {c.missing_prerequisites.length > 0 && (
                                                <p className="mt-1 text-[10px] font-semibold text-red-600">
                                                    Missing prereq: {c.missing_prerequisites.join(', ')}
                                                </p>
                                            )}

                                            <div className="mt-2 space-y-1.5">
                                                {c.sections.map((s) => {
                                                    const isSelected = selectedItem?.section_id === s.id;
                                                    return (
                                                        <div
                                                            key={s.id}
                                                            className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] dark:bg-slate-800/60"
                                                        >
                                                            <div className="min-w-0">
                                                                <p className="font-semibold">
                                                                    Sec {s.section_code} •{' '}
                                                                    <span className={s.seats_left === 0 ? 'text-red-500' : 'text-emerald-600'}>
                                                                        {s.seats_left} seats
                                                                    </span>
                                                                </p>
                                                                <p className="truncate text-[10px] text-slate-500">
                                                                    {s.schedules.map((sc) => `${sc.day_of_week.slice(0, 3)} ${sc.start_time}`).join(', ') || 'TBA'}
                                                                </p>
                                                            </div>
                                                            <Button
                                                                size="sm"
                                                                variant={isSelected ? 'secondary' : 'outline'}
                                                                className="h-6 shrink-0 px-2 text-[10px]"
                                                                disabled={!c.is_offered || !s.is_offered}
                                                                onClick={() => (isSelected ? removeCourse(c.id) : addCourse(c.id, s.id))}
                                                            >
                                                                {isSelected ? 'Remove' : 'Add'}
                                                            </Button>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                )}

                {tab === 'builder' && !activeRoutine && (
                    <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center">
                        <p className="text-sm text-slate-500">Create your first dummy routine above to start planning.</p>
                        <InputError message={newRoutineForm.errors.name} />
                    </div>
                )}

                {tab === 'compare' && (
                    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/50">
                                <tr>
                                    <th className="px-4 py-3">Routine</th>
                                    <th className="px-4 py-3">Credits</th>
                                    <th className="px-4 py-3">Courses</th>
                                    <th className="px-4 py-3">Days</th>
                                    <th className="px-4 py-3">Conflicts</th>
                                    <th className="px-4 py-3">Prereqs / Seats</th>
                                    <th className="px-4 py-3 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {routines.map((r) => (
                                    <tr key={r.id}>
                                        <td className="px-4 py-3 font-semibold">
                                            {r.name} {r.is_preferred && <Badge className="ml-1 bg-amber-500 text-white">Preferred</Badge>}
                                        </td>
                                        <td className="px-4 py-3">{r.validation.total_credits}</td>
                                        <td className="px-4 py-3">{r.validation.course_count}</td>
                                        <td className="px-4 py-3 text-xs">{r.validation.days.join(', ') || '—'}</td>
                                        <td className="px-4 py-3">
                                            {r.validation.conflicts.length === 0 ? (
                                                <span className="text-xs font-semibold text-emerald-600">0 conflicts</span>
                                            ) : (
                                                <span className="text-xs font-semibold text-red-600">{r.validation.conflicts.length} issue(s)</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-xs">
                                            {r.validation.all_prereqs_met ? 'Prereqs OK' : 'Missing Prereq'} •{' '}
                                            {r.validation.all_seats_available ? 'Seats OK' : 'Full Seat'}
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <Button size="sm" variant="outline" onClick={() => { selectRoutine(r.id); setTab('builder'); }}>
                                                Open
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {tab === 'advice' && (
                    <div className="grid gap-6 lg:grid-cols-12">
                        {/* Progress & Recommendations */}
                        <div className="space-y-6 lg:col-span-7">
                            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                                <h2 className="text-lg font-bold">Academic Progress Overview</h2>
                                <div className="mt-3 flex items-center justify-between text-xs font-semibold">
                                    <span>{advice.completed_credits} / {advice.total_plan_credits} credits completed</span>
                                    <span className="text-[var(--brand)]">{advice.completion_percent}%</span>
                                </div>
                                <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                    <div
                                        className="h-full rounded-full bg-[var(--brand)] transition-all"
                                        style={{ width: `${advice.completion_percent}%` }}
                                    />
                                </div>
                                <p className="mt-2 text-xs text-slate-500">
                                    Remaining required credits: <strong>{advice.remaining_credits}</strong>
                                </p>
                            </div>

                            <div className="rounded-2xl border border-emerald-200 bg-white p-5 dark:border-emerald-900/50 dark:bg-slate-900">
                                <h3 className="font-bold text-emerald-700 dark:text-emerald-400">
                                    Recommended for Upcoming Semester ({advice.recommended.length})
                                </h3>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    Required, uncompleted, prerequisites met, offered, open seat, and clash-free with your active routine.
                                </p>
                                <div className="mt-3 space-y-2">
                                    {advice.recommended.length === 0 ? (
                                        <p className="text-xs text-slate-500">No additional courses currently match all rules.</p>
                                    ) : (
                                        advice.recommended.map((rec) => (
                                            <div key={rec.course_id} className="flex items-center justify-between gap-2 rounded-xl bg-emerald-50/70 p-3 text-xs dark:bg-emerald-950/20">
                                                <div>
                                                    <p className="font-bold">{rec.course_code} — {rec.course_title} ({rec.credits} cr)</p>
                                                    <p className="text-slate-600 dark:text-slate-300">
                                                        Suggested: Section {rec.suggested_section.section_code} ({rec.suggested_section.seats_left} seats)
                                                    </p>
                                                </div>
                                                {activeRoutine && (
                                                    <Button size="sm" onClick={() => addCourse(rec.course_id, rec.suggested_section.section_id)}>
                                                        Add
                                                    </Button>
                                                )}
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>

                            {advice.later_semester.length > 0 && (
                                <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                                    <h3 className="font-bold">Better Taken Later / Blocked</h3>
                                    <ul className="mt-3 space-y-2 text-xs">
                                        {advice.later_semester.map((l) => (
                                            <li key={l.course_id} className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/50">
                                                <span className="font-bold">{l.course_code}</span> — {l.course_title}
                                                <p className="text-[11px] text-amber-700 dark:text-amber-300">{l.reason}</p>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>

                        {/* Completed Courses Checklist */}
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
                            <h3 className="font-bold">My Completed Courses</h3>
                            <p className="mt-0.5 text-xs text-slate-500">
                                Check off courses you have already completed. Prerequisites and progress update automatically.
                            </p>
                            <div className="mt-4 space-y-2">
                                {courses.map((c) => (
                                    <label
                                        key={c.id}
                                        className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5 text-xs transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <input
                                                type="checkbox"
                                                checked={c.is_completed}
                                                onChange={() => toggleCompleted(c.id)}
                                            />
                                            <span>
                                                <strong>{c.course_code}</strong> — {c.course_title}
                                            </span>
                                        </span>
                                        <span className="text-slate-400">{c.credits} cr</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

RegistrationIndex.layout = {
    breadcrumbs: [
        { title: 'Course Registration Assistant', href: '/registration-assistant' },
    ],
};
