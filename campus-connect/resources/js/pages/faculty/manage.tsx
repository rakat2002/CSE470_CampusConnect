import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { PageBanner, StatusBadge } from '@/components/member4-ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface SentReq {
    id: number;
    faculty_profile_id: number;
    faculty_name: string | null;
    faculty_department: string | null;
    requested_date: string;
    slot_label: string;
    topic: string;
    message: string | null;
    status: string;
    faculty_note: string | null;
    rescheduled_date: string | null;
    rescheduled_time: string | null;
}

interface IncomingReq {
    id: number;
    faculty_name: string | null;
    student_name: string | null;
    student_id: string | null;
    student_department: string | null;
    requested_date: string;
    slot_label: string;
    topic: string;
    message: string | null;
    status: string;
    faculty_note: string | null;
    rescheduled_date: string | null;
    rescheduled_time: string | null;
}

interface ManagedFaculty {
    id: number;
    user_id: number | null;
    name: string;
    department: string;
    designation: string | null;
    email: string | null;
    office_location: string | null;
    courses: string | null;
    research_interests: string | null;
    is_verified: boolean;
    slots: { id: number; day_of_week: string; start_time: string; end_time: string; location: string | null }[];
    unavailabilities: { id: number; unavailable_date: string; reason: string | null }[];
}

interface Props {
    isAdmin: boolean;
    hasFacultyProfile: boolean;
    sentRequests: SentReq[];
    incomingRequests: IncomingReq[];
    managedFaculty: ManagedFaculty[];
    users: { id: number; name: string; email: string; role: string }[];
}

const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function FacultyManage({
    isAdmin,
    hasFacultyProfile,
    sentRequests,
    incomingRequests,
    managedFaculty,
    users,
}: Props) {
    const [tab, setTab] = useState<'sent' | 'incoming' | 'slots' | 'admin'>(hasFacultyProfile ? 'incoming' : 'sent');
    const [selectedFacultyId, setSelectedFacultyId] = useState<number>(managedFaculty[0]?.id ?? 0);
    const [notes, setNotes] = useState<Record<number, string>>({});
    const [resDates, setResDates] = useState<Record<number, string>>({});
    const [resTimes, setResTimes] = useState<Record<number, string>>({});

    const slotForm = useForm({ day_of_week: 'Sunday', start_time: '11:00', end_time: '12:00', location: '' });
    const unavailForm = useForm({ unavailable_date: '', reason: '' });
    const facultyForm = useForm({
        user_id: '',
        name: '',
        department: 'CSE',
        designation: 'Lecturer',
        email: '',
        office_location: '',
        courses: '',
        research_interests: '',
    });

    const selectedFaculty = managedFaculty.find((f) => f.id === selectedFacultyId) ?? managedFaculty[0];

    function addSlot(e: React.FormEvent) {
        e.preventDefault();
        if (!selectedFaculty) return;
        slotForm.post(`/faculty/${selectedFaculty.id}/slots`, {
            preserveScroll: true,
            onSuccess: () => slotForm.reset('location'),
        });
    }

    function addUnavailability(e: React.FormEvent) {
        e.preventDefault();
        if (!selectedFaculty) return;
        unavailForm.post(`/faculty/${selectedFaculty.id}/unavailabilities`, {
            preserveScroll: true,
            onSuccess: () => unavailForm.reset(),
        });
    }

    function createFaculty(e: React.FormEvent) {
        e.preventDefault();
        facultyForm.post('/admin/faculty', {
            preserveScroll: true,
            onSuccess: () => facultyForm.reset('user_id', 'name', 'email', 'office_location', 'courses', 'research_interests'),
        });
    }

    function accept(id: number) {
        router.patch(`/consultation-requests/${id}/accept`, { faculty_note: notes[id] ?? '' }, { preserveScroll: true });
    }

    function reject(id: number) {
        const reason = (notes[id] ?? '').trim();
        if (reason.length < 5) {
            window.alert('Please type a rejection reason (at least 5 characters) in the note box.');
            return;
        }
        router.patch(`/consultation-requests/${id}/reject`, { faculty_note: reason }, { preserveScroll: true });
    }

    function reschedule(id: number) {
        const date = resDates[id];
        const time = resTimes[id];
        if (!date || !time) {
            window.alert('Please choose both a new date and time to reschedule.');
            return;
        }
        router.patch(
            `/consultation-requests/${id}/reschedule`,
            { rescheduled_date: date, rescheduled_time: time, faculty_note: notes[id] ?? '' },
            { preserveScroll: true },
        );
    }

    return (
        <>
            <Head title="Consultations & Slots" />

            <div className="flex flex-col gap-6 p-6">
                <Link href="/faculty" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
                    <ArrowLeft className="size-4" /> Back to Faculty Directory
                </Link>

                <PageBanner
                    title="Consultation Management"
                    subtitle="Track your booked consultations, manage weekly slots and unavailable dates, and handle student requests."
                />

                <div className="flex flex-wrap gap-2 border-b">
                    <button type="button" onClick={() => setTab('sent')} className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${tab === 'sent' ? 'border-brand text-brand' : 'border-transparent text-muted-foreground'}`}>
                        My Requests ({sentRequests.length})
                    </button>
                    {hasFacultyProfile && (
                        <>
                            <button type="button" onClick={() => setTab('incoming')} className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${tab === 'incoming' ? 'border-brand text-brand' : 'border-transparent text-muted-foreground'}`}>
                                Incoming Requests ({incomingRequests.length})
                            </button>
                            <button type="button" onClick={() => setTab('slots')} className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${tab === 'slots' ? 'border-brand text-brand' : 'border-transparent text-muted-foreground'}`}>
                                Weekly Slots & Unavailability
                            </button>
                        </>
                    )}
                    {isAdmin && (
                        <button type="button" onClick={() => setTab('admin')} className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${tab === 'admin' ? 'border-brand text-brand' : 'border-transparent text-muted-foreground'}`}>
                            Faculty Accounts (Admin)
                        </button>
                    )}
                </div>

                {tab === 'sent' && (
                    <div className="space-y-3">
                        {sentRequests.length === 0 ? (
                            <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">You have not requested any consultations yet.</p>
                        ) : (
                            sentRequests.map((r) => (
                                <div key={r.id} className="space-y-2 rounded-xl border bg-card p-5">
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div>
                                            <Link href={`/faculty/${r.faculty_profile_id}`} className="font-semibold hover:underline">
                                                {r.faculty_name} — {r.topic}
                                            </Link>
                                            <p className="text-xs text-muted-foreground">
                                                {r.faculty_department} · {r.requested_date} · {r.slot_label}
                                            </p>
                                        </div>
                                        <StatusBadge status={r.status} />
                                    </div>
                                    {r.message && <p className="text-sm">{r.message}</p>}
                                    {r.rescheduled_date && (
                                        <p className="text-sm font-medium text-brand">
                                            Rescheduled to: {r.rescheduled_date} at {r.rescheduled_time}
                                        </p>
                                    )}
                                    {r.faculty_note && <p className="text-xs text-muted-foreground">Faculty note: {r.faculty_note}</p>}
                                </div>
                            ))
                        )}
                    </div>
                )}

                {tab === 'incoming' && hasFacultyProfile && (
                    <div className="space-y-4">
                        {incomingRequests.length === 0 ? (
                            <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">No incoming consultation requests yet.</p>
                        ) : (
                            incomingRequests.map((r) => (
                                <div key={r.id} className="space-y-3 rounded-xl border bg-card p-5">
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div>
                                            <h3 className="font-semibold">{r.student_name} ({r.student_id}) — {r.topic}</h3>
                                            <p className="text-xs text-muted-foreground">
                                                {r.faculty_name} · {r.student_department} · {r.requested_date} · {r.slot_label}
                                            </p>
                                        </div>
                                        <StatusBadge status={r.status} />
                                    </div>
                                    {r.message && <p className="text-sm">{r.message}</p>}
                                    {r.faculty_note && <p className="text-xs text-muted-foreground">Current note: {r.faculty_note}</p>}

                                    <div className="grid gap-2 border-t pt-3 md:grid-cols-4">
                                        <Input
                                            value={notes[r.id] ?? ''}
                                            onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })}
                                            placeholder="Note / rejection reason..."
                                            className="md:col-span-2"
                                        />
                                        <Input
                                            type="date"
                                            value={resDates[r.id] ?? ''}
                                            onChange={(e) => setResDates({ ...resDates, [r.id]: e.target.value })}
                                        />
                                        <Input
                                            type="time"
                                            value={resTimes[r.id] ?? ''}
                                            onChange={(e) => setResTimes({ ...resTimes, [r.id]: e.target.value })}
                                        />
                                        <div className="flex flex-wrap gap-2 md:col-span-4">
                                            <Button size="sm" onClick={() => accept(r.id)}>Accept</Button>
                                            <Button size="sm" variant="secondary" onClick={() => reschedule(r.id)}>Reschedule</Button>
                                            <Button size="sm" variant="destructive" onClick={() => reject(r.id)}>Reject with Reason</Button>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}

                {tab === 'slots' && hasFacultyProfile && (
                    <div className="space-y-5">
                        {managedFaculty.length > 1 && (
                            <div className="max-w-sm">
                                <Label htmlFor="select_faculty">Select Faculty Member</Label>
                                <select
                                    id="select_faculty"
                                    value={selectedFaculty?.id ?? ''}
                                    onChange={(e) => setSelectedFacultyId(Number(e.target.value))}
                                    className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm"
                                >
                                    {managedFaculty.map((f) => <option key={f.id} value={f.id}>{f.name} ({f.department})</option>)}
                                </select>
                            </div>
                        )}

                        {selectedFaculty && (
                            <div className="grid gap-6 lg:grid-cols-2">
                                <div className="space-y-4 rounded-xl border bg-card p-5">
                                    <h3 className="font-semibold">Weekly Consultation Slots — {selectedFaculty.name}</h3>
                                    <form onSubmit={addSlot} className="grid gap-2 sm:grid-cols-2">
                                        <select value={slotForm.data.day_of_week} onChange={(e) => slotForm.setData('day_of_week', e.target.value)} className="h-9 rounded-md border bg-background px-3 text-sm">
                                            {days.map((d) => <option key={d} value={d}>{d}</option>)}
                                        </select>
                                        <Input value={slotForm.data.location} onChange={(e) => slotForm.setData('location', e.target.value)} placeholder="Room / link (optional)" />
                                        <Input type="time" value={slotForm.data.start_time} onChange={(e) => slotForm.setData('start_time', e.target.value)} />
                                        <Input type="time" value={slotForm.data.end_time} onChange={(e) => slotForm.setData('end_time', e.target.value)} />
                                        <Button type="submit" disabled={slotForm.processing} className="sm:col-span-2"><Plus /> Add Slot</Button>
                                    </form>
                                    <ul className="divide-y rounded-lg border">
                                        {selectedFaculty.slots.length === 0 ? (
                                            <li className="p-3 text-xs text-muted-foreground">No slots yet.</li>
                                        ) : (
                                            selectedFaculty.slots.map((s) => (
                                                <li key={s.id} className="flex items-center justify-between px-3 py-2 text-sm">
                                                    <span>{s.day_of_week}: {s.start_time} – {s.end_time} {s.location ? `(${s.location})` : ''}</span>
                                                    <button type="button" onClick={() => router.delete(`/consultation-slots/${s.id}`, { preserveScroll: true })}>
                                                        <Trash2 className="size-4 text-destructive" />
                                                    </button>
                                                </li>
                                            ))
                                        )}
                                    </ul>
                                </div>

                                <div className="space-y-4 rounded-xl border bg-card p-5">
                                    <h3 className="font-semibold">Unavailable Dates — {selectedFaculty.name}</h3>
                                    <form onSubmit={addUnavailability} className="grid gap-2 sm:grid-cols-2">
                                        <Input type="date" value={unavailForm.data.unavailable_date} onChange={(e) => unavailForm.setData('unavailable_date', e.target.value)} />
                                        <Input value={unavailForm.data.reason} onChange={(e) => unavailForm.setData('reason', e.target.value)} placeholder="Reason (optional)" />
                                        <Button type="submit" disabled={unavailForm.processing} className="sm:col-span-2"><Plus /> Block Date</Button>
                                    </form>
                                    <ul className="divide-y rounded-lg border">
                                        {selectedFaculty.unavailabilities.length === 0 ? (
                                            <li className="p-3 text-xs text-muted-foreground">No blocked dates.</li>
                                        ) : (
                                            selectedFaculty.unavailabilities.map((u) => (
                                                <li key={u.id} className="flex items-center justify-between px-3 py-2 text-sm">
                                                    <span>{u.unavailable_date} {u.reason ? `— ${u.reason}` : ''}</span>
                                                    <button type="button" onClick={() => router.delete(`/faculty-unavailabilities/${u.id}`, { preserveScroll: true })}>
                                                        <Trash2 className="size-4 text-destructive" />
                                                    </button>
                                                </li>
                                            ))
                                        )}
                                    </ul>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {tab === 'admin' && isAdmin && (
                    <div className="grid gap-6 lg:grid-cols-2">
                        <form onSubmit={createFaculty} className="space-y-3 rounded-xl border bg-card p-5">
                            <h3 className="font-semibold">Add Faculty Profile</h3>
                            <Input value={facultyForm.data.name} onChange={(e) => facultyForm.setData('name', e.target.value)} placeholder="Full name *" />
                            <div className="grid grid-cols-2 gap-2">
                                <Input value={facultyForm.data.department} onChange={(e) => facultyForm.setData('department', e.target.value)} placeholder="Department *" />
                                <Input value={facultyForm.data.designation} onChange={(e) => facultyForm.setData('designation', e.target.value)} placeholder="Designation" />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <Input type="email" value={facultyForm.data.email} onChange={(e) => facultyForm.setData('email', e.target.value)} placeholder="Email" />
                                <Input value={facultyForm.data.office_location} onChange={(e) => facultyForm.setData('office_location', e.target.value)} placeholder="Office room" />
                            </div>
                            <Input value={facultyForm.data.courses} onChange={(e) => facultyForm.setData('courses', e.target.value)} placeholder="Courses (e.g. CSE470, CSE370)" />
                            <Input value={facultyForm.data.research_interests} onChange={(e) => facultyForm.setData('research_interests', e.target.value)} placeholder="Research interests" />
                            <select value={facultyForm.data.user_id} onChange={(e) => facultyForm.setData('user_id', e.target.value)} className="h-9 w-full rounded-md border bg-background px-3 text-sm">
                                <option value="">Optional: Link to user account</option>
                                {users.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
                            </select>
                            <Button type="submit" disabled={facultyForm.processing}><Plus /> Create Faculty</Button>
                        </form>

                        <div className="space-y-3 rounded-xl border bg-card p-5">
                            <h3 className="font-semibold">All Faculty Profiles ({managedFaculty.length})</h3>
                            <div className="space-y-2">
                                {managedFaculty.map((f) => (
                                    <div key={f.id} className="flex items-center justify-between gap-2 rounded-lg border p-3 text-sm">
                                        <div>
                                            <p className="font-semibold">{f.name}</p>
                                            <p className="text-xs text-muted-foreground">{f.designation} · {f.department}</p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <StatusBadge status={f.is_verified ? 'verified' : 'pending'} label={f.is_verified ? 'Verified' : 'Unverified'} />
                                            <Button size="sm" variant="outline" onClick={() => router.patch(`/admin/faculty/${f.id}/toggle-verify`, {}, { preserveScroll: true })}>
                                                {f.is_verified ? 'Unverify' : 'Verify'}
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}
