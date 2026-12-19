

import { Head, Link, useForm } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { FormEvent } from 'react';
import {
    CalendarDays,
    Clock,
    Upload,
    Building2,
    BookOpen,
    GraduationCap,
    MapPin,
    CalendarCheck,
    FileSpreadsheet,
    Pencil,
    Users,
    DoorOpen,
    ClipboardList,
    Sparkles,
} from 'lucide-react';

type Room = {
    id: number;
    building: string | null;
    floor: string | number | null;
    block: string | null;
    room_number: string;
    room_type: string;
    capacity: number | null;
};

type Course = {
    id: number;
    course_code: string;
    course_title: string | null;
    sections: {
        id: number;
        section_code: string;
    }[];
};

type TimeSlot = {
    id: number;
    start_time: string;
    end_time: string;
};

type ClassSchedule = {
    id: number;
    course_id?: number;
    section_id?: number;
    room_id?: number;
    time_slot_id?: number;
    day_of_week: string;
    course: Course | null;
    section: {
        id?: number;
        section_code: string;
    } | null;
    room: Room | null;
    time_slot: TimeSlot | null;
};

type SpecialReservation = {
    id: number;
    reservation_date: string;
    reservation_type: string;
    title: string;
    room: Room | null;
    time_slot: TimeSlot | null;
};

type Props = {
    rooms: Room[];
    courses: Course[];
    timeSlots: TimeSlot[];
    classSchedules: {
        data: ClassSchedule[];
        current_page: number;
        last_page: number;
        total: number;
    };
    specialReservations: SpecialReservation[];
    lastUploadedFileName: string | null;
};

const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100';

const buttonClass =
    'inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-200 transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0';

const labelClass = 'mb-1.5 block text-sm font-semibold text-slate-700';

function roomLabel(room: Room) {
    const building = room.building ?? 'Building not specified';
    const floor = room.floor ?? 'Floor not specified';
    const block = room.block ? `, Block ${room.block}` : '';

    return `${building} - Floor ${floor}${block} - Room ${room.room_number}`;
}

function SectionHeading({
    icon: Icon,
    title,
    description,
}: {
    icon: React.ElementType;
    title: string;
    description: string;
}) {
    return (
        <div className="mb-5 flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Icon size={21} />
            </div>
            <div>
                <h2 className="text-lg font-bold text-slate-800">{title}</h2>
                <p className="mt-1 text-sm text-slate-500">{description}</p>
            </div>
        </div>
    );
}

function RoomEditForm({ room }: { room: Room }) {
    const { data, setData, patch, processing, errors } = useForm({
        building: room.building ?? '',
        floor: room.floor === null ? '' : String(room.floor),
        block: room.block ?? '',
        room_number: room.room_number,
        room_type: room.room_type,
        capacity: room.capacity === null ? '' : String(room.capacity),
    });

    function submit(e: FormEvent) {
        e.preventDefault();
        patch(`/admin/classroom-routines/rooms/${room.id}`);
    }

    return (
        <form onSubmit={submit} className="grid min-w-[850px] grid-cols-7 gap-2">
            <input className={inputClass} value={data.building}
                onChange={(e) => setData('building', e.target.value)}
                placeholder="Building" />
            <input className={inputClass} value={data.floor}
                onChange={(e) => setData('floor', e.target.value)}
                placeholder="Floor" />
            <input className={inputClass} value={data.block}
                onChange={(e) => setData('block', e.target.value)}
                placeholder="Block" />
            <input className={inputClass} value={data.room_number}
                onChange={(e) => setData('room_number', e.target.value)}
                placeholder="Room number" required />
            <select className={inputClass} value={data.room_type}
                onChange={(e) => setData('room_type', e.target.value)}>
                <option value="classroom">Classroom</option>
                <option value="lab">Lab</option>
                <option value="lecture_theatre">Lecture Theatre</option>
            </select>
            <input className={inputClass} type="number" min="1"
                value={data.capacity}
                onChange={(e) => setData('capacity', e.target.value)}
                placeholder="Capacity" />
            <button className={buttonClass} disabled={processing}>
                {processing ? 'Saving...' : 'Update'}
            </button>
            {Object.keys(errors).length > 0 && (
                <p className="col-span-7 text-sm text-red-600">
                    {Object.values(errors).join(', ')}
                </p>
            )}
        </form>
    );
}

function ScheduleEditForm({
    schedule, rooms, courses, timeSlots,
}: {
    schedule: ClassSchedule;
    rooms: Room[];
    courses: Course[];
    timeSlots: TimeSlot[];
}) {
    const initialCourse = courses.find(
        (course) => course.id === (schedule.course_id ?? schedule.course?.id),
    );

    const { data, setData, patch, processing, errors } = useForm({
        course_id: String(schedule.course_id ?? schedule.course?.id ?? ''),
        section_id: String(schedule.section_id ?? schedule.section?.id ?? ''),
        room_id: String(schedule.room_id ?? schedule.room?.id ?? ''),
        time_slot_id: String(schedule.time_slot_id ?? schedule.time_slot?.id ?? ''),
        day_of_week: schedule.day_of_week,
    });

    const selectedCourse = courses.find(
        (course) => String(course.id) === data.course_id,
    );

    function submit(e: FormEvent) {
        e.preventDefault();
        patch(`/admin/classroom-routines/schedules/${schedule.id}`);
    }

    return (
        <form onSubmit={submit} className="space-y-2">
            <div className="grid min-w-[850px] grid-cols-5 gap-2">
                <select className={inputClass} value={data.course_id}
                    onChange={(e) => {
                        const course = courses.find(
                            (item) => String(item.id) === e.target.value,
                        );
                        setData((previous) => ({
                            ...previous,
                            course_id: e.target.value,
                            section_id: String(course?.sections[0]?.id ?? ''),
                        }));
                    }} required>
                    <option value="">Select course</option>
                    {courses.map((course) => (
                        <option key={course.id} value={course.id}>
                            {course.course_code}
                        </option>
                    ))}
                </select>

                <select className={inputClass} value={data.section_id}
                    onChange={(e) => setData('section_id', e.target.value)} required>
                    <option value="">Select section</option>
                    {(selectedCourse?.sections ?? initialCourse?.sections ?? []).map(
                        (section) => (
                            <option key={section.id} value={section.id}>
                                {section.section_code}
                            </option>
                        ),
                    )}
                </select>

                <select className={inputClass} value={data.room_id}
                    onChange={(e) => setData('room_id', e.target.value)} required>
                    <option value="">Select room</option>
                    {rooms.map((room) => (
                        <option key={room.id} value={room.id}>
                            {roomLabel(room)}
                        </option>
                    ))}
                </select>

                <select className={inputClass} value={data.time_slot_id}
                    onChange={(e) => setData('time_slot_id', e.target.value)} required>
                    <option value="">Select time</option>
                    {timeSlots.map((slot) => (
                        <option key={slot.id} value={slot.id}>
                            {slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}
                        </option>
                    ))}
                </select>

                <select className={inputClass} value={data.day_of_week}
                    onChange={(e) => setData('day_of_week', e.target.value)} required>
                    {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(
                        (day) => (
                            <option key={day} value={day}>{day}</option>
                        ),
                    )}
                </select>
            </div>

            <button className={buttonClass} disabled={processing}>
                {processing ? 'Saving...' : 'Update Schedule'}
            </button>

            {Object.keys(errors).length > 0 && (
                <p className="text-sm text-red-600">
                    {Object.values(errors).join(', ')}
                </p>
            )}
        </form>
    );
}

export default function ClassroomRoutines({
    rooms,
    courses,
    timeSlots,
    classSchedules,
    specialReservations,
    lastUploadedFileName,
}: Props) {
    const uploadForm = useForm<{ file: File | null }>({ file: null });

    const reservationForm = useForm({
        room_id: '',
        reservation_date: '',
        time_slot_id: '',
        reservation_type: 'exam',
        title: '',
    });

    function submitUpload(e: FormEvent) {
        e.preventDefault();
        uploadForm.post('/admin/classroom-routines/upload', {
            forceFormData: true,
            onSuccess: () => uploadForm.reset(),
        });
    }

    function submitReservation(e: FormEvent) {
        e.preventDefault();
        reservationForm.post('/admin/classroom-routines/reservations', {
            onSuccess: () => reservationForm.reset(),
        });
    }

    return (
        <AppLayout>
            <Head title="Classroom Routine Management" />

            <div className="min-h-screen space-y-7 bg-slate-50/70 p-4 md:p-7">

                {/* Hero */}
                <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-700 p-6 text-white shadow-xl shadow-indigo-200/50 md:p-9">
                    <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10" />
                    <div className="absolute -bottom-24 right-1/4 h-56 w-56 rounded-full bg-violet-300/10" />

                    <div className="relative z-10 max-w-3xl">
                        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-indigo-50">
                            <Sparkles size={14} />
                            ADMIN PORTAL
                        </div>

                        <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">
                            Classroom & Routine Management
                        </h1>

                        <p className="mt-3 max-w-2xl text-sm leading-6 text-indigo-100 md:text-base">
                            Manage classroom information, upload official class routines,
                            update schedules and organize special room reservations.
                        </p>

                        <div className="mt-6 flex flex-wrap gap-2">
                            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium">
                                <Building2 size={14} /> Room Management
                            </span>
                            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium">
                                <CalendarDays size={14} /> Class Schedules
                            </span>
                            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium">
                                <CalendarCheck size={14} /> Reservations
                            </span>
                        </div>
                    </div>

                    <div className="absolute bottom-5 right-8 hidden opacity-20 md:block">
                        <Building2 size={145} strokeWidth={1} />
                    </div>
                </section>

                {/* Overview */}
                <section className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-slate-500">Total Rooms</p>
                                <p className="mt-2 text-3xl font-extrabold text-slate-800">{rooms.length}</p>
                            </div>
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                                <DoorOpen size={23} />
                            </div>
                        </div>
                        <p className="mt-3 text-xs text-slate-400">Available room records</p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-slate-500">Total Courses</p>
                                <p className="mt-2 text-3xl font-extrabold text-slate-800">{courses.length}</p>
                            </div>
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                                <GraduationCap size={23} />
                            </div>
                        </div>
                        <p className="mt-3 text-xs text-slate-400">Courses in the routine</p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-slate-500">Class Schedules</p>
                                <p className="mt-2 text-3xl font-extrabold text-slate-800">{classSchedules.total}</p>
                            </div>
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
                                <ClipboardList size={23} />
                            </div>
                        </div>
                        <p className="mt-3 text-xs text-slate-400">Total scheduled classes</p>
                    </div>
                </section>

                {/* Upload routine */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
                    <SectionHeading
                        icon={Upload}
                        title="Upload Master Class Routine"
                        description="Upload the official Fall 2026 routine in CSV format."
                    />

                    <div className="rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 to-violet-50 p-4 md:p-5">
                        <div className="flex items-center gap-2 text-sm font-bold text-indigo-900">
                            <FileSpreadsheet size={18} />
                            Required CSV headers
                        </div>
                        <code className="mt-3 block overflow-x-auto rounded-xl border border-indigo-100 bg-white/80 px-4 py-3 text-xs leading-6 text-indigo-800">
                            SL,Course,Faculty,Section,Day,Start Time,End Time,Room
                        </code>
                    </div>

                    <form onSubmit={submitUpload} className="mt-5 space-y-4">
                        <div>
                            <label className={labelClass}>Select CSV file</label>
                            <input
                                type="file"
                                accept=".csv,.txt"
                                onChange={(e) => uploadForm.setData('file', e.target.files?.[0] ?? null)}
                                className="block w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-600 file:mr-4 file:cursor-pointer file:border-0 file:bg-indigo-50 file:px-4 file:py-3 file:text-sm file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
                            />
                            {uploadForm.errors.file && (
                                <p className="mt-2 whitespace-pre-line text-sm text-red-600">
                                    {uploadForm.errors.file}
                                </p>
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={uploadForm.processing || !uploadForm.data.file}
                            className={buttonClass}
                        >
                            <Upload size={16} />
                            {uploadForm.processing ? 'Uploading...' : 'Upload Class Routine'}
                        </button>

                        {lastUploadedFileName && (
                            <div className="flex flex-col gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex items-start gap-3">
                                    <div className="rounded-lg bg-white p-2 text-emerald-600">
                                        <FileSpreadsheet size={20} />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-emerald-900">Last Uploaded File</p>
                                        <p className="mt-1 break-all text-sm text-emerald-800">{lastUploadedFileName}</p>
                                    </div>
                                </div>
                                <span className="inline-flex w-fit items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                                    Successfully uploaded
                                </span>
                            </div>
                        )}
                    </form>
                </section>

                {/* Room information */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
                    <SectionHeading
                        icon={Building2}
                        title="Room Information"
                        description="View and update building, floor, room type and capacity details."
                    />

                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                        <table className="w-full min-w-[1100px] text-left text-sm">
                            <thead className="bg-gradient-to-r from-slate-50 to-indigo-50/70 text-xs uppercase tracking-wide text-slate-500">
                                <tr>
                                    <th className="p-4 font-bold">Building</th>
                                    <th className="p-4 font-bold">Floor</th>
                                    <th className="p-4 font-bold">Block</th>
                                    <th className="p-4 font-bold">Room</th>
                                    <th className="p-4 font-bold">Type</th>
                                    <th className="p-4 font-bold">Capacity</th>
                                    <th className="p-4 font-bold">Update Room</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {rooms.map((room) => (
                                    <tr key={room.id} className="transition hover:bg-indigo-50/30">
                                        <td className="p-4 font-medium text-slate-700">{room.building ?? 'Not specified'}</td>
                                        <td className="p-4 text-slate-600">{room.floor ?? 'Not specified'}</td>
                                        <td className="p-4 text-slate-600">{room.block ?? 'Not specified'}</td>
                                        <td className="p-4 font-bold text-indigo-700">{room.room_number}</td>
                                        <td className="p-4">
                                            <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold capitalize text-violet-700">
                                                {room.room_type.replace('_', ' ')}
                                            </span>
                                        </td>
                                        <td className="p-4 text-slate-600">{room.capacity ?? 'Not specified'}</td>
                                        <td className="p-4">
                                            <div className="flex items-center gap-2">
                                                <Pencil size={15} className="shrink-0 text-indigo-500" />
                                                <RoomEditForm room={room} />
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {rooms.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="p-10 text-center">
                                            <Building2 className="mx-auto mb-3 text-slate-300" size={35} />
                                            <p className="font-semibold text-slate-600">No rooms uploaded yet.</p>
                                            <p className="mt-1 text-sm text-slate-400">Room information will appear here after upload.</p>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* Class schedules */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
                    <SectionHeading
                        icon={CalendarDays}
                        title="Class Schedules"
                        description="Review and update course sections, assigned rooms, days and time slots."
                    />

                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                        <table className="w-full min-w-[1100px] text-left text-sm">
                            <thead className="bg-gradient-to-r from-slate-50 to-indigo-50/70 text-xs uppercase tracking-wide text-slate-500">
                                <tr>
                                    <th className="p-4 font-bold">Day</th>
                                    <th className="p-4 font-bold">Course</th>
                                    <th className="p-4 font-bold">Section</th>
                                    <th className="p-4 font-bold">Room</th>
                                    <th className="p-4 font-bold">Time</th>
                                    <th className="p-4 font-bold">Update Schedule</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {classSchedules.data.map((schedule) => (
                                    <tr key={schedule.id} className="align-top transition hover:bg-indigo-50/30">
                                        <td className="p-4">
                                            <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
                                                {schedule.day_of_week}
                                            </span>
                                        </td>
                                        <td className="p-4 font-bold text-slate-800">{schedule.course?.course_code ?? '-'}</td>
                                        <td className="p-4 text-slate-600">{schedule.section?.section_code ?? '-'}</td>
                                        <td className="p-4 text-slate-600">
                                            {schedule.room ? roomLabel(schedule.room) : '-'}
                                        </td>
                                        <td className="p-4">
                                            <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-slate-600">
                                                <Clock size={14} className="text-indigo-500" />
                                                {schedule.time_slot
                                                    ? `${schedule.time_slot.start_time.slice(0, 5)} - ${schedule.time_slot.end_time.slice(0, 5)}`
                                                    : '-'}
                                            </span>
                                        </td>
                                        <td className="p-4">
                                            <div className="flex items-start gap-2">
                                                <Pencil size={15} className="mt-2 shrink-0 text-indigo-500" />
                                                <ScheduleEditForm
                                                    schedule={schedule}
                                                    rooms={rooms}
                                                    courses={courses}
                                                    timeSlots={timeSlots}
                                                />
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {classSchedules.data.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="p-10 text-center">
                                            <CalendarDays className="mx-auto mb-3 text-slate-300" size={35} />
                                            <p className="font-semibold text-slate-600">No class schedules uploaded yet.</p>
                                            <p className="mt-1 text-sm text-slate-400">Uploaded schedules will appear here.</p>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-sm text-slate-500">
                            Page <span className="font-bold text-slate-800">{classSchedules.current_page}</span> of{' '}
                            <span className="font-bold text-slate-800">{classSchedules.last_page}</span>
                            {' '}({classSchedules.total} schedules)
                        </p>
                        <div className="flex gap-2">
                            <Link
                                href={`/admin/classroom-routines?page=${classSchedules.current_page - 1}`}
                                preserveState
                                preserveScroll
                                className={`inline-flex items-center justify-center rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 ${classSchedules.current_page <= 1 ? 'pointer-events-none opacity-40' : ''}`}
                            >
                                Previous
                            </Link>
                            <Link
                                href={`/admin/classroom-routines?page=${classSchedules.current_page + 1}`}
                                preserveState
                                preserveScroll
                                className={`inline-flex items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100 ${classSchedules.current_page >= classSchedules.last_page ? 'pointer-events-none opacity-40' : ''}`}
                            >
                                Next
                            </Link>
                        </div>
                    </div>
                </section>

                {/* Special reservation form */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
                    <SectionHeading
                        icon={CalendarCheck}
                        title="Add Special Reservation"
                        description="Add an exam or university event reservation for a room."
                    />

                    <form onSubmit={submitReservation} className="grid gap-5 md:grid-cols-2">
                        <div>
                            <label className={labelClass}>Room</label>
                            <select
                                className={inputClass}
                                value={reservationForm.data.room_id}
                                onChange={(e) => reservationForm.setData('room_id', e.target.value)}
                                required
                            >
                                <option value="">Select room</option>
                                {rooms.map((room) => (
                                    <option key={room.id} value={room.id}>{roomLabel(room)}</option>
                                ))}
                            </select>
                            {reservationForm.errors.room_id && (
                                <p className="mt-1 text-sm text-red-600">{reservationForm.errors.room_id}</p>
                            )}
                        </div>

                        <div>
                            <label className={labelClass}>Date</label>
                            <input
                                type="date"
                                className={inputClass}
                                value={reservationForm.data.reservation_date}
                                onChange={(e) => reservationForm.setData('reservation_date', e.target.value)}
                                required
                            />
                            {reservationForm.errors.reservation_date && (
                                <p className="mt-1 text-sm text-red-600">{reservationForm.errors.reservation_date}</p>
                            )}
                        </div>

                        <div>
                            <label className={labelClass}>Time Slot</label>
                            <select
                                className={inputClass}
                                value={reservationForm.data.time_slot_id}
                                onChange={(e) => reservationForm.setData('time_slot_id', e.target.value)}
                                required
                            >
                                <option value="">Select time slot</option>
                                {timeSlots.map((slot) => (
                                    <option key={slot.id} value={slot.id}>
                                        {slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}
                                    </option>
                                ))}
                            </select>
                            {reservationForm.errors.time_slot_id && (
                                <p className="mt-1 text-sm text-red-600">{reservationForm.errors.time_slot_id}</p>
                            )}
                        </div>

                        <div>
                            <label className={labelClass}>Reservation Type</label>
                            <select
                                className={inputClass}
                                value={reservationForm.data.reservation_type}
                                onChange={(e) => reservationForm.setData('reservation_type', e.target.value)}
                            >
                                <option value="exam">Exam</option>
                                <option value="event">University Event</option>
                            </select>
                        </div>

                        <div className="md:col-span-2">
                            <label className={labelClass}>Title</label>
                            <input
                                className={inputClass}
                                value={reservationForm.data.title}
                                onChange={(e) => reservationForm.setData('title', e.target.value)}
                                placeholder="Enter exam or event title"
                                required
                            />
                            {reservationForm.errors.title && (
                                <p className="mt-1 text-sm text-red-600">{reservationForm.errors.title}</p>
                            )}
                        </div>

                        <div className="md:col-span-2">
                            <button
                                type="submit"
                                disabled={reservationForm.processing || rooms.length === 0 || timeSlots.length === 0}
                                className={buttonClass}
                            >
                                <CalendarCheck size={16} />
                                {reservationForm.processing ? 'Saving...' : 'Add Reservation'}
                            </button>
                        </div>
                    </form>
                </section>

                {/* Special reservations */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
                    <SectionHeading
                        icon={CalendarCheck}
                        title="Special Reservations"
                        description="View reserved rooms for examinations and university events."
                    />

                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                        <table className="w-full min-w-[750px] text-left text-sm">
                            <thead className="bg-gradient-to-r from-slate-50 to-indigo-50/70 text-xs uppercase tracking-wide text-slate-500">
                                <tr>
                                    <th className="p-4 font-bold">Date</th>
                                    <th className="p-4 font-bold">Title</th>
                                    <th className="p-4 font-bold">Type</th>
                                    <th className="p-4 font-bold">Room</th>
                                    <th className="p-4 font-bold">Time</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {specialReservations.map((reservation) => (
                                    <tr key={reservation.id} className="transition hover:bg-indigo-50/30">
                                        <td className="p-4 whitespace-nowrap text-slate-600">
                                            <span className="inline-flex items-center gap-2">
                                                <CalendarDays size={15} className="text-indigo-500" />
                                                {reservation.reservation_date}
                                            </span>
                                        </td>
                                        <td className="p-4 font-semibold text-slate-800">{reservation.title}</td>
                                        <td className="p-4">
                                            <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                                                reservation.reservation_type === 'exam'
                                                    ? 'bg-amber-50 text-amber-700'
                                                    : 'bg-violet-50 text-violet-700'
                                            }`}>
                                                {reservation.reservation_type}
                                            </span>
                                        </td>
                                        <td className="p-4 text-slate-600">
                                            {reservation.room ? roomLabel(reservation.room) : '-'}
                                        </td>
                                        <td className="p-4 whitespace-nowrap text-slate-600">
                                            {reservation.time_slot
                                                ? `${reservation.time_slot.start_time.slice(0, 5)} - ${reservation.time_slot.end_time.slice(0, 5)}`
                                                : '-'}
                                        </td>
                                    </tr>
                                ))}
                                {specialReservations.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="p-10 text-center">
                                            <CalendarCheck className="mx-auto mb-3 text-slate-300" size={35} />
                                            <p className="font-semibold text-slate-600">No special reservations yet.</p>
                                            <p className="mt-1 text-sm text-slate-400">New reservations will appear here.</p>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>

                <div className="flex items-center justify-center gap-2 pb-2 text-xs text-slate-400">
                    <MapPin size={13} />
                    <span>CampusConnect · Classroom & Routine Management</span>
                </div>
            </div>
        </AppLayout>
    );
}
