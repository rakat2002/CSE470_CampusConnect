
import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';

type TimeSlot = {
    id: number;
    start_time: string;
    end_time: string;
};

type Schedule = {
    course_code: string | null;
    course_title: string | null;
    section: string | null;
    start_time: string | null;
    end_time: string | null;
};

type Reservation = {
    title: string;
    reservation_type: string;
    start_time: string | null;
    end_time: string | null;
};

type Room = {
    id: number;
    building: string | null;
    floor: string | number | null;
    block: string | null;
    room_number: string;
    room_type: string;
    capacity: number | null;
    is_available: boolean;
    daily_schedule: Schedule[];
    daily_reservations: Reservation[];
    next_class_start: string | null;
};

type Props = {
    rooms: Room[];
    timeSlots: TimeSlot[];
    selectedDate: string;
    selectedTimeSlotId: number | null;
    filters: {
        building?: string;
        floor?: string;
        room_type?: string;
    };
    filterOptions: {
        buildings: string[];
        floors: (string | number)[];
        roomTypes?: string[];
    };
};

function roomTypeLabel(type: string) {
    if (type === 'lab') return 'Lab';
    if (type === 'lecture_theatre') return 'Lecture Theatre';
    return 'Classroom';
}

export default function Index({
    rooms,
    timeSlots,
    selectedDate,
    selectedTimeSlotId,
    filters,
    filterOptions,
}: Props) {
    const [date, setDate] = useState(selectedDate);
    const [timeSlotId, setTimeSlotId] = useState(
        selectedTimeSlotId?.toString() ?? '',
    );
    const [building, setBuilding] = useState(filters.building ?? '');
    const [floor, setFloor] = useState(filters.floor ?? '');
    const [roomType, setRoomType] = useState(filters.room_type ?? '');

    function searchRooms(e: React.FormEvent) {
        e.preventDefault();

        router.get(
            '/classrooms',
            {
                date,
                time_slot_id: timeSlotId,
                building,
                floor,
                room_type: roomType,
            },
            {
                preserveState: true,
                preserveScroll: true,
            },
        );
    }

    const availableRooms = rooms.filter((room) => room.is_available);
    const occupiedRooms = rooms.filter((room) => !room.is_available);

    const inputClass =
        'mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:focus:ring-indigo-950';

    return (
        <AppLayout>
            <Head title="Find a Free Classroom" />

            <div className="mx-auto w-full max-w-7xl space-y-7 p-4 md:p-6 lg:p-8">

                {/* Hero */}
                <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-violet-700 to-purple-800 p-6 text-white shadow-lg md:p-9">
                    <div className="pointer-events-none absolute -right-12 -top-16 h-64 w-64 rounded-full bg-white/10" />
                    <div className="pointer-events-none absolute -bottom-24 right-1/3 h-64 w-64 rounded-full bg-purple-400/20" />

                    <div className="relative z-10 max-w-3xl">
                        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold tracking-wide text-indigo-100">
                            <span className="h-2 w-2 rounded-full bg-emerald-300" />
                            CAMPUS FACILITIES
                        </div>

                        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
                            Find a Free Classroom
                        </h1>

                        <p className="mt-3 max-w-2xl text-sm leading-6 text-indigo-100 md:text-base">
                            Discover available classrooms, labs and lecture
                            theatres across campus. Choose your preferred date
                            and time to check room availability.
                        </p>

                        <div className="mt-6 flex flex-wrap gap-2 text-xs font-medium">
                            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-2">
                                Classroom availability
                            </span>
                            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-2">
                                Daily schedules
                            </span>
                            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-2">
                                Room information
                            </span>
                        </div>
                    </div>

                    <div className="absolute bottom-5 right-7 hidden text-8xl opacity-20 md:block">
                        🏫
                    </div>
                </section>

                {/* Search filters */}
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950">
                    <div className="border-b border-slate-100 px-5 py-5 dark:border-slate-800 md:px-6">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                                    Search Classrooms
                                </h2>
                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                    Select your preferred date, time and room details.
                                </p>
                            </div>
                            <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                                Room Finder
                            </span>
                        </div>
                    </div>

                    <form onSubmit={searchRooms} className="p-5 md:p-6">
                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
                            <div>
                                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                    Date
                                </label>
                                <input
                                    type="date"
                                    value={date}
                                    onChange={(e) => setDate(e.target.value)}
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                    Time Slot
                                </label>
                                <select
                                    value={timeSlotId}
                                    onChange={(e) => setTimeSlotId(e.target.value)}
                                    className={inputClass}
                                >
                                    <option value="">Select a time slot</option>
                                    {timeSlots.map((slot) => (
                                        <option key={slot.id} value={slot.id}>
                                            {slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                    Building
                                </label>
                                <select
                                    value={building}
                                    onChange={(e) => setBuilding(e.target.value)}
                                    className={inputClass}
                                >
                                    <option value="">All Buildings</option>
                                    {filterOptions.buildings.map((name) => (
                                        <option key={name} value={name}>
                                            {name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                    Floor
                                </label>
                                <select
                                    value={floor}
                                    onChange={(e) => setFloor(e.target.value)}
                                    className={inputClass}
                                >
                                    <option value="">All Floors</option>
                                    {filterOptions.floors.map((value) => (
                                        <option key={String(value)} value={String(value)}>
                                            {value}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                    Room Type
                                </label>
                                <select
                                    value={roomType}
                                    onChange={(e) => setRoomType(e.target.value)}
                                    className={inputClass}
                                >
                                    <option value="">All Types</option>
                                    <option value="classroom">Classroom</option>
                                    <option value="lab">Lab</option>
                                    <option value="lecture_theatre">Lecture Theatre</option>
                                </select>
                            </div>
                        </div>

                        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
                            <button
                                type="submit"
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                            >
                                <span>⌕</span>
                                Search Available Rooms
                            </button>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                Choose a time slot to check room availability.
                            </p>
                        </div>
                    </form>
                </section>

                {/* Statistics */}
                <section className="grid gap-4 sm:grid-cols-2">
                    <div className="flex items-center justify-between rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-5 shadow-sm dark:border-emerald-900/50 dark:from-emerald-950/40 dark:to-slate-950">
                        <div>
                            <p className="text-sm font-medium text-emerald-800 dark:text-emerald-300">
                                Available Rooms
                            </p>
                            <p className="mt-2 text-3xl font-bold text-emerald-700 dark:text-emerald-300">
                                {availableRooms.length}
                            </p>
                            <p className="mt-1 text-xs text-emerald-700/70 dark:text-emerald-400">
                                Ready to use
                            </p>
                        </div>
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-3xl dark:bg-emerald-900/60">
                            ✓
                        </div>
                    </div>

                    <div className="flex items-center justify-between rounded-2xl border border-rose-100 bg-gradient-to-br from-rose-50 to-white p-5 shadow-sm dark:border-rose-900/50 dark:from-rose-950/40 dark:to-slate-950">
                        <div>
                            <p className="text-sm font-medium text-rose-800 dark:text-rose-300">
                                Occupied Rooms
                            </p>
                            <p className="mt-2 text-3xl font-bold text-rose-700 dark:text-rose-300">
                                {occupiedRooms.length}
                            </p>
                            <p className="mt-1 text-xs text-rose-700/70 dark:text-rose-400">
                                Currently unavailable
                            </p>
                        </div>
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-3xl dark:bg-rose-900/60">
                            ✕
                        </div>
                    </div>
                </section>

                {/* Time slot notice */}
                {!timeSlotId && (
                    <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                        <span className="text-xl">ⓘ</span>
                        <div>
                            <p className="font-semibold">Select a time slot</p>
                            <p className="mt-1">
                                Please select a time slot to check room availability.
                            </p>
                        </div>
                    </div>
                )}

                {/* Results */}
                <section className="space-y-5">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                                Search Results
                            </p>
                            <h2 className="mt-1 text-xl font-bold text-slate-800 dark:text-slate-100 md:text-2xl">
                                Classroom and Lab Results
                            </h2>
                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                Room details and daily schedules.
                            </p>
                        </div>

                        <span className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {rooms.length} {rooms.length === 1 ? 'Room' : 'Rooms'} found
                        </span>
                    </div>

                    {rooms.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-950">
                            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-3xl dark:bg-indigo-950">
                                🏫
                            </div>
                            <h3 className="mt-4 text-lg font-bold text-slate-800 dark:text-slate-100">
                                No rooms found
                            </h3>
                            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
                                No rooms match your current search. Upload the class routine first or change your filters.
                            </p>
                        </div>
                    ) : (
                        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                            {rooms.map((room) => (
                                <article
                                    key={room.id}
                                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg dark:border-slate-800 dark:bg-slate-950"
                                >
                                    {/* Room header */}
                                    <div className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-indigo-50/60 p-5 dark:border-slate-800 dark:from-slate-900 dark:to-indigo-950/30">
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                                                    {roomTypeLabel(room.room_type)}
                                                </p>
                                                <h3 className="mt-1 text-xl font-bold text-slate-800 dark:text-slate-100">
                                                    Room {room.room_number}
                                                </h3>
                                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                                    {room.building ?? 'Building not specified'}
                                                </p>
                                            </div>

                                            <span
                                                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${
                                                    room.is_available
                                                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                                        : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                                                }`}
                                            >
                                                {room.is_available ? 'Available' : 'Occupied'}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="space-y-5 p-5">
                                        {/* Room details */}
                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900">
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    Floor
                                                </p>
                                                <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-200">
                                                    {room.floor ?? 'Not specified'}
                                                </p>
                                            </div>

                                            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900">
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    Capacity
                                                </p>
                                                <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-200">
                                                    {room.capacity ?? 'Not specified'}
                                                </p>
                                            </div>

                                            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900">
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    Block
                                                </p>
                                                <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-200">
                                                    {room.block ?? 'Not specified'}
                                                </p>
                                            </div>

                                            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900">
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    Next Class
                                                </p>
                                                <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-200">
                                                    {room.next_class_start ?? 'No upcoming class'}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Daily schedule */}
                                        <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
                                            <div className="mb-3 flex items-center justify-between gap-2">
                                                <h4 className="font-bold text-slate-800 dark:text-slate-100">
                                                    Daily Schedule
                                                </h4>
                                                <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                                                    {room.daily_schedule.length + room.daily_reservations.length} Entries
                                                </span>
                                            </div>

                                            {room.daily_schedule.length === 0 &&
                                            room.daily_reservations.length === 0 ? (
                                                <div className="rounded-xl bg-slate-50 px-3 py-4 text-center dark:bg-slate-900">
                                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                                        No classes or reservations scheduled.
                                                    </p>
                                                </div>
                                            ) : (
                                                <div className="space-y-3">
                                                    {room.daily_schedule.map((schedule, index) => (
                                                        <div
                                                            key={index}
                                                            className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-3 dark:border-indigo-900/60 dark:bg-indigo-950/30"
                                                        >
                                                            <div className="flex items-start justify-between gap-2">
                                                                <p className="text-sm font-bold text-indigo-900 dark:text-indigo-200">
                                                                    {schedule.course_code ?? 'Course'}
                                                                    {schedule.section
                                                                        ? ` - Section ${schedule.section}`
                                                                        : ''}
                                                                </p>
                                                                <span className="shrink-0 rounded-md bg-white px-2 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                                                                    Class
                                                                </span>
                                                            </div>

                                                            {schedule.course_title && (
                                                                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                                                                    {schedule.course_title}
                                                                </p>
                                                            )}

                                                            <p className="mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                                                                {schedule.start_time ?? '--:--'} - {schedule.end_time ?? '--:--'}
                                                            </p>
                                                        </div>
                                                    ))}

                                                    {room.daily_reservations.map((reservation, index) => (
                                                        <div
                                                            key={`reservation-${index}`}
                                                            className="rounded-xl border border-orange-200 bg-orange-50 p-3 dark:border-orange-900/60 dark:bg-orange-950/30"
                                                        >
                                                            <div className="flex items-start justify-between gap-2">
                                                                <p className="text-sm font-bold text-orange-900 dark:text-orange-200">
                                                                    {reservation.title}
                                                                </p>
                                                                <span className="shrink-0 rounded-md bg-white px-2 py-1 text-xs font-medium text-orange-700 dark:bg-orange-950 dark:text-orange-300">
                                                                    Reserved
                                                                </span>
                                                            </div>
                                                            <p className="mt-1 text-sm text-orange-800 dark:text-orange-300">
                                                                {reservation.reservation_type}
                                                            </p>
                                                            <p className="mt-2 text-xs font-medium text-orange-700 dark:text-orange-400">
                                                                {reservation.start_time ?? '--:--'} - {reservation.end_time ?? '--:--'}
                                                            </p>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </section>

                {/* Footer note */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
                    <p className="text-sm leading-6 text-slate-600 dark:text-slate-400">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                            Note:
                        </span>{' '}
                        Room availability is displayed based on the selected date,
                        time slot, class schedule and reservations.
                    </p>
                </div>
            </div>
        </AppLayout>
    );
}
