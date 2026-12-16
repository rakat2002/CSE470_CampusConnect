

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

    return (
        <AppLayout>
            <Head title="Find a Free Classroom" />

            <div className="space-y-6 p-4 md:p-6">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">
                        Find a Free Classroom
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Find available classrooms, labs and lecture theatres
                        for studying or group discussions.
                    </p>
                </div>

                <form
                    onSubmit={searchRooms}
                    className="grid gap-4 rounded-xl border bg-card p-5 md:grid-cols-2 lg:grid-cols-5"
                >
                    <div>
                        <label className="mb-2 block text-sm font-medium">
                            Date
                        </label>
                        <input
                            type="date"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            className="w-full rounded-md border bg-background p-2 text-sm"
                        />
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium">
                            Time Slot
                        </label>
                        <select
                            value={timeSlotId}
                            onChange={(e) => setTimeSlotId(e.target.value)}
                            className="w-full rounded-md border bg-background p-2 text-sm"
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
                        <label className="mb-2 block text-sm font-medium">
                            Building
                        </label>
                        <select
                            value={building}
                            onChange={(e) => setBuilding(e.target.value)}
                            className="w-full rounded-md border bg-background p-2 text-sm"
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
                        <label className="mb-2 block text-sm font-medium">
                            Floor
                        </label>
                        <select
                            value={floor}
                            onChange={(e) => setFloor(e.target.value)}
                            className="w-full rounded-md border bg-background p-2 text-sm"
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
                        <label className="mb-2 block text-sm font-medium">
                            Room Type
                        </label>
                        <select
                            value={roomType}
                            onChange={(e) => setRoomType(e.target.value)}
                            className="w-full rounded-md border bg-background p-2 text-sm"
                        >
                            <option value="">All Types</option>
                            <option value="classroom">Classroom</option>
                            <option value="lab">Lab</option>
                            <option value="lecture_theatre">Lecture Theatre</option>
                        </select>
                    </div>

                    <div className="md:col-span-2 lg:col-span-5">
                        <button
                            type="submit"
                            className="rounded-md bg-primary px-5 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
                        >
                            Search Available Rooms
                        </button>
                    </div>
                </form>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border bg-card p-5">
                        <p className="text-sm text-muted-foreground">
                            Available Rooms
                        </p>
                        <p className="mt-2 text-3xl font-bold text-green-600">
                            {availableRooms.length}
                        </p>
                    </div>

                    <div className="rounded-xl border bg-card p-5">
                        <p className="text-sm text-muted-foreground">
                            Occupied Rooms
                        </p>
                        <p className="mt-2 text-3xl font-bold text-red-600">
                            {occupiedRooms.length}
                        </p>
                    </div>
                </div>

                {!timeSlotId && (
                    <div className="rounded-lg border border-yellow-500/40 bg-yellow-50 p-4 text-sm text-yellow-800 dark:bg-yellow-950 dark:text-yellow-200">
                        Please select a time slot to check room availability.
                    </div>
                )}

                <div className="space-y-4">
                    <h2 className="text-xl font-semibold">
                        Classroom and Lab Results
                    </h2>

                    {rooms.length === 0 ? (
                        <div className="rounded-xl border p-8 text-center text-muted-foreground">
                            No rooms found. Upload the class routine first or
                            change your filters.
                        </div>
                    ) : (
                        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                            {rooms.map((room) => (
                                <div
                                    key={room.id}
                                    className="rounded-xl border bg-card p-5"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <h3 className="text-lg font-semibold">
                                                Room Number: {room.room_number}
                                            </h3>

                                            <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                                                <p>
                                                    <span className="font-medium">Building:</span>{' '}
                                                    {room.building ?? 'Not specified'}
                                                </p>
                                                <p>
                                                    <span className="font-medium">Floor:</span>{' '}
                                                    {room.floor ?? 'Not specified'}
                                                </p>
                                                {room.block && (
                                                    <p>
                                                        <span className="font-medium">Block:</span>{' '}
                                                        {room.block}
                                                    </p>
                                                )}
                                                <p>
                                                    <span className="font-medium">Type:</span>{' '}
                                                    {roomTypeLabel(room.room_type)}
                                                </p>
                                            </div>
                                        </div>

                                        <span
                                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                                room.is_available
                                                    ? 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300'
                                                    : 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                                            }`}
                                        >
                                            {room.is_available ? 'Available' : 'Occupied'}
                                        </span>
                                    </div>

                                    <div className="mt-4 space-y-2 text-sm">
                                        <p>
                                            <span className="font-medium">Capacity:</span>{' '}
                                            {room.capacity ?? 'Not specified'}
                                        </p>

                                        <p>
                                            <span className="font-medium">Next class:</span>{' '}
                                            {room.next_class_start
                                                ? room.next_class_start
                                                : 'No upcoming class'}
                                        </p>
                                    </div>

                                    <div className="mt-5 border-t pt-4">
                                        <h4 className="mb-3 font-semibold">
                                            Daily Schedule
                                        </h4>

                                        {room.daily_schedule.length === 0 &&
                                        room.daily_reservations.length === 0 ? (
                                            <p className="text-sm text-muted-foreground">
                                                No classes or reservations scheduled.
                                            </p>
                                        ) : (
                                            <div className="space-y-3">
                                                {room.daily_schedule.map((schedule, index) => (
                                                    <div
                                                        key={index}
                                                        className="rounded-md bg-muted p-3 text-sm"
                                                    >
                                                        <p className="font-medium">
                                                            {schedule.course_code ?? 'Course'}
                                                            {schedule.section
                                                                ? ` - Section ${schedule.section}`
                                                                : ''}
                                                        </p>

                                                        {schedule.course_title && (
                                                            <p className="text-muted-foreground">
                                                                {schedule.course_title}
                                                            </p>
                                                        )}

                                                        <p className="mt-1 text-xs text-muted-foreground">
                                                            {schedule.start_time ?? '--:--'} - {schedule.end_time ?? '--:--'}
                                                        </p>
                                                    </div>
                                                ))}

                                                {room.daily_reservations.map((reservation, index) => (
                                                    <div
                                                        key={`reservation-${index}`}
                                                        className="rounded-md bg-orange-100 p-3 text-sm text-orange-900 dark:bg-orange-950 dark:text-orange-200"
                                                    >
                                                        <p className="font-medium">
                                                            {reservation.title}
                                                        </p>
                                                        <p>
                                                            {reservation.reservation_type}
                                                        </p>
                                                        <p className="mt-1 text-xs">
                                                            {reservation.start_time ?? '--:--'} - {reservation.end_time ?? '--:--'}
                                                        </p>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
