
import { Head, Link, useForm } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { FormEvent } from 'react';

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
    'w-full rounded-md border bg-background px-3 py-2 text-sm';

const buttonClass =
    'rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50';

function roomLabel(room: Room) {
    const building = room.building ?? 'Building not specified';
    const floor = room.floor ?? 'Floor not specified';
    const block = room.block ? `, Block ${room.block}` : '';

    return `${building} - Floor ${floor}${block} - Room ${room.room_number}`;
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

            <div className="space-y-6 p-4 md:p-6">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">
                        Classroom & Routine Management
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Upload the official class routine, update room information and manage special reservations.
                    </p>
                </div>

                <section className="rounded-xl border bg-card p-5">
                    <h2 className="text-lg font-semibold">Upload Master Class Routine</h2>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Upload the official Fall 2026 routine in CSV format.
                    </p>

                    <div className="mt-4 rounded-lg bg-muted p-4">
                        <p className="mb-2 text-sm font-medium">Required CSV headers:</p>
                        <code className="block overflow-x-auto text-xs leading-6">
                            SL,Course,Faculty,Section,Day,Start Time,End Time,Room
                        </code>
                    </div>

                    <form onSubmit={submitUpload} className="mt-5 space-y-3">
                        <div>
                            <label className="mb-2 block text-sm font-medium">
                                Select CSV file
                            </label>
                            <input type="file" accept=".csv,.txt"
                                onChange={(e) => uploadForm.setData('file', e.target.files?.[0] ?? null)}
                                className="block w-full rounded-md border bg-background p-2 text-sm" />
                            {uploadForm.errors.file && (
                                <p className="mt-2 whitespace-pre-line text-sm text-red-600">
                                    {uploadForm.errors.file}
                                </p>
                            )}
                        </div>

                        <button type="submit"
                            disabled={uploadForm.processing || !uploadForm.data.file}
                            className={buttonClass}>
                            {uploadForm.processing ? 'Uploading...' : 'Upload Class Routine'}
                        </button>

                        {lastUploadedFileName && (
                            <div className="rounded-lg border bg-muted p-4">
                                <p className="text-sm font-medium">Last Uploaded File</p>
                                <p className="mt-2 break-all text-sm">{lastUploadedFileName}</p>
                                <p className="mt-1 text-xs text-green-600">Successfully uploaded</p>
                            </div>
                        )}
                    </form>
                </section>

                <section className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border bg-card p-5">
                        <p className="text-sm text-muted-foreground">Total Rooms</p>
                        <p className="mt-2 text-3xl font-bold">{rooms.length}</p>
                    </div>
                    <div className="rounded-xl border bg-card p-5">
                        <p className="text-sm text-muted-foreground">Total Courses</p>
                        <p className="mt-2 text-3xl font-bold">{courses.length}</p>
                    </div>
                    <div className="rounded-xl border bg-card p-5">
                        <p className="text-sm text-muted-foreground">Class Schedules</p>
                        <p className="mt-2 text-3xl font-bold">{classSchedules.total}</p>
                    </div>
                </section>

                <section className="space-y-3">
                    <h2 className="text-xl font-semibold">Room Information</h2>
                    <div className="overflow-x-auto rounded-xl border">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-muted">
                                <tr>
                                    <th className="p-3">Building</th>
                                    <th className="p-3">Floor</th>
                                    <th className="p-3">Block</th>
                                    <th className="p-3">Room</th>
                                    <th className="p-3">Type</th>
                                    <th className="p-3">Capacity</th>
                                    <th className="p-3">Update Room</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rooms.map((room) => (
                                    <tr key={room.id} className="border-t">
                                        <td className="p-3">{room.building ?? 'Not specified'}</td>
                                        <td className="p-3">{room.floor ?? 'Not specified'}</td>
                                        <td className="p-3">{room.block ?? 'Not specified'}</td>
                                        <td className="p-3">{room.room_number}</td>
                                        <td className="p-3 capitalize">{room.room_type.replace('_', ' ')}</td>
                                        <td className="p-3">{room.capacity ?? 'Not specified'}</td>
                                        <td className="p-3"><RoomEditForm room={room} /></td>
                                    </tr>
                                ))}
                                {rooms.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="p-6 text-center text-muted-foreground">
                                            No rooms uploaded yet.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>

                <section className="space-y-3">
                    <h2 className="text-xl font-semibold">Class Schedules</h2>
                    <div className="overflow-x-auto rounded-xl border">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-muted">
                                <tr>
                                    <th className="p-3">Day</th>
                                    <th className="p-3">Course</th>
                                    <th className="p-3">Section</th>
                                    <th className="p-3">Room</th>
                                    <th className="p-3">Time</th>
                                    <th className="p-3">Update Schedule</th>
                                </tr>
                            </thead>
                            <tbody>
                                {classSchedules.data.map((schedule) => (
                                    <tr key={schedule.id} className="border-t">
                                        <td className="p-3">{schedule.day_of_week}</td>
                                        <td className="p-3">{schedule.course?.course_code ?? '-'}</td>
                                        <td className="p-3">{schedule.section?.section_code ?? '-'}</td>
                                        <td className="p-3">{schedule.room ? roomLabel(schedule.room) : '-'}</td>
                                        <td className="p-3">
                                            {schedule.time_slot
                                                ? `${schedule.time_slot.start_time.slice(0, 5)} - ${schedule.time_slot.end_time.slice(0, 5)}`
                                                : '-'}
                                        </td>
                                        <td className="p-3">
                                            <ScheduleEditForm schedule={schedule} rooms={rooms} courses={courses} timeSlots={timeSlots} />
                                        </td>
                                    </tr>
                                ))}
                                {classSchedules.data.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="p-6 text-center text-muted-foreground">
                                            No class schedules uploaded yet.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                        <p className="text-sm text-muted-foreground">
                            Page {classSchedules.current_page} of {classSchedules.last_page} ({classSchedules.total} schedules)
                        </p>
                        <div className="flex gap-2">
                            <Link href={`/admin/classroom-routines?page=${classSchedules.current_page - 1}`}
                                preserveState preserveScroll
                                className={`rounded-md border px-4 py-2 text-sm ${classSchedules.current_page <= 1 ? 'pointer-events-none opacity-50' : ''}`}>
                                Previous
                            </Link>
                            <Link href={`/admin/classroom-routines?page=${classSchedules.current_page + 1}`}
                                preserveState preserveScroll
                                className={`rounded-md border px-4 py-2 text-sm ${classSchedules.current_page >= classSchedules.last_page ? 'pointer-events-none opacity-50' : ''}`}>
                                Next
                            </Link>
                        </div>
                    </div>
                </section>

                <section className="rounded-xl border bg-card p-5">
                    <h2 className="text-lg font-semibold">Add Special Reservation</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Add an exam or university event reservation for a room.
                    </p>

                    <form onSubmit={submitReservation} className="mt-4 grid gap-3 md:grid-cols-2">
                        <div>
                            <label className="mb-1 block text-sm font-medium">Room</label>
                            <select className={inputClass} value={reservationForm.data.room_id}
                                onChange={(e) => reservationForm.setData('room_id', e.target.value)} required>
                                <option value="">Select room</option>
                                {rooms.map((room) => (
                                    <option key={room.id} value={room.id}>{roomLabel(room)}</option>
                                ))}
                            </select>
                            {reservationForm.errors.room_id && (
                                <p className="text-sm text-red-600">{reservationForm.errors.room_id}</p>
                            )}
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">Date</label>
                            <input type="date" className={inputClass}
                                value={reservationForm.data.reservation_date}
                                onChange={(e) => reservationForm.setData('reservation_date', e.target.value)} required />
                            {reservationForm.errors.reservation_date && (
                                <p className="text-sm text-red-600">{reservationForm.errors.reservation_date}</p>
                            )}
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">Time Slot</label>
                            <select className={inputClass} value={reservationForm.data.time_slot_id}
                                onChange={(e) => reservationForm.setData('time_slot_id', e.target.value)} required>
                                <option value="">Select time slot</option>
                                {timeSlots.map((slot) => (
                                    <option key={slot.id} value={slot.id}>
                                        {slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}
                                    </option>
                                ))}
                            </select>
                            {reservationForm.errors.time_slot_id && (
                                <p className="text-sm text-red-600">{reservationForm.errors.time_slot_id}</p>
                            )}
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">Reservation Type</label>
                            <select className={inputClass} value={reservationForm.data.reservation_type}
                                onChange={(e) => reservationForm.setData('reservation_type', e.target.value)}>
                                <option value="exam">Exam</option>
                                <option value="event">University Event</option>
                            </select>
                        </div>

                        <div className="md:col-span-2">
                            <label className="mb-1 block text-sm font-medium">Title</label>
                            <input className={inputClass} value={reservationForm.data.title}
                                onChange={(e) => reservationForm.setData('title', e.target.value)}
                                placeholder="Enter exam or event title" required />
                            {reservationForm.errors.title && (
                                <p className="text-sm text-red-600">{reservationForm.errors.title}</p>
                            )}
                        </div>

                        <div className="md:col-span-2">
                            <button type="submit"
                                disabled={reservationForm.processing || rooms.length === 0 || timeSlots.length === 0}
                                className={buttonClass}>
                                {reservationForm.processing ? 'Saving...' : 'Add Reservation'}
                            </button>
                        </div>
                    </form>
                </section>

                <section className="space-y-3">
                    <h2 className="text-xl font-semibold">Special Reservations</h2>
                    <div className="overflow-x-auto rounded-xl border">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-muted">
                                <tr>
                                    <th className="p-3">Date</th>
                                    <th className="p-3">Title</th>
                                    <th className="p-3">Type</th>
                                    <th className="p-3">Room</th>
                                    <th className="p-3">Time</th>
                                </tr>
                            </thead>
                            <tbody>
                                {specialReservations.map((reservation) => (
                                    <tr key={reservation.id} className="border-t">
                                        <td className="p-3">{reservation.reservation_date}</td>
                                        <td className="p-3">{reservation.title}</td>
                                        <td className="p-3 capitalize">{reservation.reservation_type}</td>
                                        <td className="p-3">
                                            {reservation.room ? roomLabel(reservation.room) : '-'}
                                        </td>
                                        <td className="p-3">
                                            {reservation.time_slot
                                                ? `${reservation.time_slot.start_time.slice(0, 5)} - ${reservation.time_slot.end_time.slice(0, 5)}`
                                                : '-'}
                                        </td>
                                    </tr>
                                ))}
                                {specialReservations.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="p-6 text-center text-muted-foreground">
                                            No special reservations yet.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </AppLayout>
    );
}
