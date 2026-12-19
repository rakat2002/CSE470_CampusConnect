import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, CalendarOff, Clock, Mail, MapPin } from 'lucide-react';
import { PageBanner, StatusBadge } from '@/components/member4-ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface FacultyDetail {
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
    is_verified: boolean;
}

interface SlotItem {
    id: number;
    day_of_week: string;
    start_time: string;
    end_time: string;
    location: string | null;
}

interface UnavailabilityItem {
    id: number;
    unavailable_date: string;
    reason: string | null;
}

interface RequestItem {
    id: number;
    requested_date: string;
    topic: string;
    status: string;
    faculty_note: string | null;
    rescheduled_date: string | null;
    rescheduled_time: string | null;
}

interface Props {
    faculty: FacultyDetail;
    slots: SlotItem[];
    unavailabilities: UnavailabilityItem[];
    myRequests: RequestItem[];
    canManage: boolean;
}

export default function FacultyShow({ faculty, slots, unavailabilities, myRequests, canManage }: Props) {
    const { errors } = usePage().props as unknown as { errors: Record<string, string> };

    const form = useForm({
        consultation_slot_id: slots[0]?.id ? String(slots[0].id) : '',
        requested_date: '',
        topic: '',
        message: '',
    });

    function submit(e: React.FormEvent) {
        e.preventDefault();
        form.post(`/faculty/${faculty.id}/consultation-requests`, {
            preserveScroll: true,
            onSuccess: () => form.reset('topic', 'message', 'requested_date'),
        });
    }

    return (
        <>
            <Head title={`${faculty.name} — Consultation`} />

            <div className="flex flex-col gap-6 p-6">
                <Link href="/faculty" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
                    <ArrowLeft className="size-4" /> Back to Faculty Directory
                </Link>

                <PageBanner title={faculty.name} subtitle={`${faculty.designation ?? 'Faculty Member'} · ${faculty.department}`}>
                    {canManage && (
                        <Button asChild variant="secondary">
                            <Link href="/faculty/manage">Manage Slots & Requests</Link>
                        </Button>
                    )}
                </PageBanner>

                {errors.consultation && (
                    <div className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
                        {errors.consultation}
                    </div>
                )}

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="space-y-5 lg:col-span-2">
                        <div className="space-y-2 rounded-xl border bg-card p-6">
                            <h2 className="text-lg font-semibold">Faculty Information</h2>
                            {faculty.email && (
                                <p className="flex items-center gap-2 text-sm"><Mail className="size-4 text-brand" /> {faculty.email}</p>
                            )}
                            {faculty.office_location && (
                                <p className="flex items-center gap-2 text-sm"><MapPin className="size-4 text-brand" /> {faculty.office_location}</p>
                            )}
                            {faculty.courses && (
                                <p className="text-sm"><span className="font-medium">Courses:</span> {faculty.courses}</p>
                            )}
                            {faculty.research_interests && (
                                <p className="text-sm"><span className="font-medium">Research Interests:</span> {faculty.research_interests}</p>
                            )}
                            {(faculty.consultation_days || faculty.consultation_hours) && (
                                <p className="text-sm text-muted-foreground">
                                    Listed hours: {[faculty.consultation_days, faculty.consultation_hours].filter(Boolean).join(' · ')}
                                </p>
                            )}
                        </div>

                        <div className="space-y-3 rounded-xl border bg-card p-6">
                            <h2 className="flex items-center gap-2 text-lg font-semibold">
                                <Clock className="size-4 text-brand" /> Weekly Consultation Slots
                            </h2>
                            {slots.length === 0 ? (
                                <p className="text-sm text-muted-foreground">No structured weekly slots added yet. You can still send a request with a preferred date.</p>
                            ) : (
                                <div className="grid gap-2 sm:grid-cols-2">
                                    {slots.map((slot) => (
                                        <div key={slot.id} className="rounded-lg border bg-brand-soft p-3 text-sm">
                                            <p className="font-semibold">{slot.day_of_week}</p>
                                            <p className="text-xs text-muted-foreground">{slot.start_time} – {slot.end_time}</p>
                                            {slot.location && <p className="text-xs text-muted-foreground">{slot.location}</p>}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {unavailabilities.length > 0 && (
                            <div className="space-y-2 rounded-xl border bg-card p-6">
                                <h2 className="flex items-center gap-2 text-base font-semibold">
                                    <CalendarOff className="size-4 text-destructive" /> Unavailable Dates (Booking Blocked)
                                </h2>
                                <ul className="space-y-1 text-sm">
                                    {unavailabilities.map((u) => (
                                        <li key={u.id} className="text-muted-foreground">
                                            <span className="font-medium text-foreground">{u.unavailable_date}</span>
                                            {u.reason ? ` — ${u.reason}` : ''}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>

                    <div className="space-y-5">
                        <form onSubmit={submit} className="space-y-3 rounded-xl border bg-card p-6">
                            <h2 className="text-lg font-semibold">Book Consultation</h2>
                            {slots.length > 0 && (
                                <div>
                                    <Label htmlFor="consultation_slot_id">Weekly Slot</Label>
                                    <select
                                        id="consultation_slot_id"
                                        value={form.data.consultation_slot_id}
                                        onChange={(e) => form.setData('consultation_slot_id', e.target.value)}
                                        className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm"
                                    >
                                        <option value="">General / Any slot</option>
                                        {slots.map((s) => (
                                            <option key={s.id} value={s.id}>
                                                {s.day_of_week} ({s.start_time} – {s.end_time})
                                            </option>
                                        ))}
                                    </select>
                                    {form.errors.consultation_slot_id && <p className="text-xs text-destructive">{form.errors.consultation_slot_id}</p>}
                                </div>
                            )}
                            <div>
                                <Label htmlFor="requested_date">Preferred Date *</Label>
                                <Input
                                    id="requested_date"
                                    type="date"
                                    value={form.data.requested_date}
                                    onChange={(e) => form.setData('requested_date', e.target.value)}
                                />
                                {form.errors.requested_date && <p className="text-xs text-destructive">{form.errors.requested_date}</p>}
                            </div>
                            <div>
                                <Label htmlFor="topic">Topic *</Label>
                                <Input
                                    id="topic"
                                    value={form.data.topic}
                                    onChange={(e) => form.setData('topic', e.target.value)}
                                    placeholder="e.g. CSE470 SRS feedback"
                                />
                                {form.errors.topic && <p className="text-xs text-destructive">{form.errors.topic}</p>}
                            </div>
                            <div>
                                <Label htmlFor="message">Details (optional)</Label>
                                <textarea
                                    id="message"
                                    rows={3}
                                    value={form.data.message}
                                    onChange={(e) => form.setData('message', e.target.value)}
                                    className="mt-1 w-full rounded-md border bg-background p-2 text-sm"
                                />
                            </div>
                            <Button type="submit" disabled={form.processing} className="w-full">
                                Request Consultation
                            </Button>
                            {form.recentlySuccessful && (
                                <p className="text-xs text-brand">Consultation request submitted!</p>
                            )}
                        </form>

                        {myRequests.length > 0 && (
                            <div className="space-y-3 rounded-xl border bg-card p-5">
                                <h3 className="text-sm font-semibold">My Requests with {faculty.name}</h3>
                                {myRequests.map((r) => (
                                    <div key={r.id} className="space-y-1 rounded-lg border bg-muted/40 p-3 text-xs">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="font-semibold">{r.topic}</span>
                                            <StatusBadge status={r.status} />
                                        </div>
                                        <p className="text-muted-foreground">Requested: {r.requested_date}</p>
                                        {r.rescheduled_date && (
                                            <p className="font-medium text-brand">
                                                New time: {r.rescheduled_date} at {r.rescheduled_time}
                                            </p>
                                        )}
                                        {r.faculty_note && <p className="text-muted-foreground">Note: {r.faculty_note}</p>}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
