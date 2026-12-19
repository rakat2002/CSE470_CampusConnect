

import { Head, useForm, router } from '@inertiajs/react';
import { useState } from 'react';
import {
    BookOpen,
    CalendarDays,
    CheckCircle2,
    ClipboardList,
    Clock,
    FileText,
    GraduationCap,
    ListTodo,
    Pencil,
    Search,
    Sparkles,
    Trash2,
    AlertCircle,
    BellRing,
    RotateCcw,
    Plus,
    ExternalLink,
} from 'lucide-react';

type PlannerItem = {
    id: number;
    type: 'note' | 'task';
    title: string;
    description: string | null;
    course_code: string | null;
    priority: 'low' | 'medium' | 'high' | null;
    due_date: string | null;
    is_completed: boolean;
};

const officialDeadlines = [
    { date: 'January 21, 2027', title: 'Self-registration' },
    { date: 'January 23, 2027', title: 'Self-registration' },
    { date: 'January 26, 2027', title: 'Spring classes begin' },
    { date: 'January 30, 2027', title: 'RS Spring classes begin' },
];

export default function Index({ items }: { items: PlannerItem[] }) {
    const [editingId, setEditingId] = useState<number | null>(null);
    const [search, setSearch] = useState('');
    const [filterType, setFilterType] = useState('all');
    const [filterStatus, setFilterStatus] = useState('all');
    const [filterCourse, setFilterCourse] = useState('all');
    const [filterPriority, setFilterPriority] = useState('all');
    const [filterDueDate, setFilterDueDate] = useState('');

    const { data, setData, post, put, processing, reset } = useForm({
        type: 'note' as 'note' | 'task',
        title: '',
        description: '',
        course_code: '',
        priority: 'medium' as 'low' | 'medium' | 'high',
        due_date: '',
    });

    function submit(e: React.FormEvent) {
        e.preventDefault();

        if (editingId !== null) {
            put(`/study-planner/${editingId}`, {
                onSuccess: () => {
                    reset();
                    setEditingId(null);
                },
            });
        } else {
            post('/study-planner', {
                onSuccess: () => reset(),
            });
        }
    }

    function editItem(item: PlannerItem) {
        setEditingId(item.id);
        setData({
            type: item.type,
            title: item.title,
            description: item.description ?? '',
            course_code: item.course_code ?? '',
            priority: item.priority ?? 'medium',
            due_date: item.due_date ? item.due_date.slice(0, 10) : '',
        });
    }

    function cancelEdit() {
        reset();
        setEditingId(null);
    }

    function deleteItem(id: number) {
        if (confirm('Are you sure you want to delete this item?')) {
            router.delete(`/study-planner/${id}`);
        }
    }

    function clearCompleted() {
        if (confirm('Are you sure you want to delete all completed tasks?')) {
            router.delete('/study-planner/clear-completed');
        }
    }

    function toggleTask(item: PlannerItem) {
        router.put(`/study-planner/${item.id}`, {
            title: item.title,
            description: item.description ?? '',
            course_code: item.course_code ?? '',
            priority: item.priority,
            due_date: item.due_date ? item.due_date.slice(0, 10) : null,
            is_completed: !item.is_completed,
        });
    }

    // Local date strings for reminders and overdue checking
    function getLocalDateString(date: Date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');

        return `${year}-${month}-${day}`;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayString = getLocalDateString(today);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const tomorrowString = getLocalDateString(tomorrow);

    function isOverdue(item: PlannerItem) {
        if (
            item.type !== 'task' ||
            item.is_completed ||
            !item.due_date
        ) {
            return false;
        }

        return item.due_date.slice(0, 10) < todayString;
    }

    // In-app reminders for pending tasks due today or tomorrow
    const reminderTasks = items.filter((item) => {
        if (
            item.type !== 'task' ||
            item.is_completed ||
            !item.due_date
        ) {
            return false;
        }

        const dueDate = item.due_date.slice(0, 10);

        return dueDate === todayString || dueDate === tomorrowString;
    });

    const completedTasks = items.filter(
        (item) => item.type === 'task' && item.is_completed
    );

    const courses = Array.from(
        new Set(
            items
                .map((item) => item.course_code?.trim())
                .filter((course): course is string => Boolean(course))
        )
    ).sort();

    const filteredItems = items.filter((item) => {
        const searchText = search.toLowerCase();

        const matchesSearch =
            item.title.toLowerCase().includes(searchText) ||
            (item.course_code ?? '').toLowerCase().includes(searchText) ||
            (item.description ?? '').toLowerCase().includes(searchText);

        const matchesType =
            filterType === 'all' || item.type === filterType;

        const matchesStatus =
            filterStatus === 'all' ||
            (filterStatus === 'completed' && item.is_completed) ||
            (filterStatus === 'pending' && !item.is_completed);

        const matchesCourse =
            filterCourse === 'all' ||
            item.course_code?.trim() === filterCourse;

        const matchesPriority =
            filterPriority === 'all' ||
            (item.type === 'task' && item.priority === filterPriority);

        const matchesDueDate =
            filterDueDate === '' ||
            (item.type === 'task' &&
                item.due_date?.slice(0, 10) === filterDueDate);

        return (
            matchesSearch &&
            matchesType &&
            matchesStatus &&
            matchesCourse &&
            matchesPriority &&
            matchesDueDate
        );
    });

    return (
        <>
            <Head title="Personal Study Planner" />

            <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-7xl space-y-7">

                    {/* Hero Section */}
                    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-700 via-violet-700 to-purple-700 p-7 text-white shadow-lg sm:p-10">
                        <div className="absolute -right-12 -top-16 h-64 w-64 rounded-full bg-white/10" />
                        <div className="absolute -bottom-24 right-40 h-56 w-56 rounded-full bg-purple-300/10" />

                        <div className="relative z-10 flex flex-col justify-between gap-7 md:flex-row md:items-center">
                            <div className="max-w-2xl">
                                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-indigo-50">
                                    <GraduationCap size={17} />
                                    MY ACADEMIC WORKSPACE
                                </div>

                                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                                    Personal Study Planner
                                </h1>

                                <p className="mt-3 max-w-xl text-sm leading-7 text-indigo-100 sm:text-base">
                                    Keep your academic notes organized and stay on top of your tasks, deadlines, and study responsibilities.
                                </p>

                                <div className="mt-6 flex flex-wrap gap-3">
                                    <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm">
                                        <BookOpen size={16} />
                                        Personal Notes
                                    </span>
                                    <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm">
                                        <ListTodo size={16} />
                                        To-Do Tasks
                                    </span>
                                    <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm">
                                        <CalendarDays size={16} />
                                        Deadline Tracking
                                    </span>
                                </div>
                            </div>

                            <div className="hidden h-36 w-36 shrink-0 items-center justify-center rounded-3xl border border-white/20 bg-white/10 md:flex">
                                <ClipboardList size={76} strokeWidth={1.3} className="text-white/90" />
                            </div>
                        </div>
                    </section>

                    {/* Official Academic Deadlines */}
                    <section className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm">
                        <div className="flex flex-col justify-between gap-3 border-b border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50 p-5 sm:flex-row sm:items-center sm:p-6">
                            <div className="flex items-center gap-3">
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                                    <CalendarDays size={23} />
                                </div>
                                <div>
                                    <h2 className="text-lg font-bold text-slate-800 sm:text-xl">
                                        Official Academic Deadlines
                                    </h2>
                                    <p className="mt-1 text-sm text-slate-500">
                                        BRAC University Spring 2027
                                    </p>
                                </div>
                            </div>

                            <span className="w-fit rounded-full border border-blue-200 bg-white px-3 py-1.5 text-xs font-bold tracking-wide text-blue-700">
                                READ ONLY
                            </span>
                        </div>

                        <div className="grid gap-3 p-5 sm:grid-cols-2 sm:p-6">
                            {officialDeadlines.map((deadline, index) => (
                                <div
                                    key={index}
                                    className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 transition hover:border-blue-200 hover:bg-blue-50/50"
                                >
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
                                        <CalendarDays size={19} />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="font-semibold text-slate-800">
                                            {deadline.title}
                                        </p>
                                        <p className="mt-1 text-sm text-blue-700">
                                            {deadline.date}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="border-t border-slate-100 px-5 py-4 sm:px-6">
                            <a
                                href="https://www.bracu.ac.bd/academic-dates"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 transition hover:text-blue-900"
                            >
                                Visit BRACU Academic Dates
                                <ExternalLink size={15} />
                            </a>
                        </div>
                    </section>

                    {/* In-app Reminders */}
                    <section className="overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-sm">
                        <div className="flex items-center gap-3 border-b border-orange-100 bg-gradient-to-r from-orange-50 to-amber-50 p-5 sm:p-6">
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
                                <BellRing size={22} />
                            </div>
                            <div>
                                <h2 className="text-lg font-bold text-slate-800 sm:text-xl">
                                    In-app Reminders
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    Keep track of tasks due today or tomorrow.
                                </p>
                            </div>
                            <span className="ml-auto rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-orange-700">
                                {reminderTasks.length} REMINDERS
                            </span>
                        </div>

                        <div className="p-5 sm:p-6">
                            {reminderTasks.length === 0 ? (
                                <div className="rounded-xl border border-dashed border-orange-200 bg-orange-50/50 px-4 py-8 text-center">
                                    <CheckCircle2 size={30} className="mx-auto text-orange-400" />
                                    <p className="mt-3 font-semibold text-slate-700">
                                        No upcoming task deadlines
                                    </p>
                                    <p className="mt-1 text-sm text-slate-500">
                                        You have no pending tasks due today or tomorrow.
                                    </p>
                                </div>
                            ) : (
                                <div className="grid gap-3 md:grid-cols-2">
                                    {reminderTasks.map((item) => {
                                        const dueDate = item.due_date?.slice(0, 10);
                                        const isDueToday = dueDate === todayString;

                                        return (
                                            <div
                                                key={item.id}
                                                className="rounded-xl border border-slate-100 bg-slate-50 p-4 transition hover:border-orange-200"
                                            >
                                                <div className="flex flex-wrap items-start justify-between gap-2">
                                                    <h3 className="font-semibold text-slate-800">
                                                        {item.title}
                                                    </h3>

                                                    <span
                                                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                                                            isDueToday
                                                                ? 'bg-red-100 text-red-700'
                                                                : 'bg-orange-100 text-orange-700'
                                                        }`}
                                                    >
                                                        {isDueToday ? 'DUE TODAY' : 'DUE TOMORROW'}
                                                    </span>
                                                </div>

                                                {item.course_code && (
                                                    <p className="mt-3 text-sm text-slate-600">
                                                        Course: {item.course_code}
                                                    </p>
                                                )}

                                                <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                                                    <Clock size={15} />
                                                    Due date: {dueDate}
                                                </p>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </section>

                    {/* Add or Edit Form */}
                    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                        <div className="flex items-center gap-3 border-b border-slate-100 bg-gradient-to-r from-indigo-50 to-violet-50 p-5 sm:p-6">
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                                {editingId !== null ? <Pencil size={21} /> : <Plus size={22} />}
                            </div>
                            <div>
                                <h2 className="text-lg font-bold text-slate-800 sm:text-xl">
                                    {editingId !== null ? 'Edit Item' : 'Add New Item'}
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    {editingId !== null
                                        ? 'Update your note or task details.'
                                        : 'Create a personal note or add a new academic task.'}
                                </p>
                            </div>
                        </div>

                        <form onSubmit={submit} className="space-y-5 p-5 sm:p-6">
                            <div>
                                <label className="mb-2 block text-sm font-semibold text-slate-700">
                                    Item Type
                                </label>
                                <select
                                    value={data.type}
                                    disabled={editingId !== null}
                                    onChange={(e) =>
                                        setData('type', e.target.value as 'note' | 'task')
                                    }
                                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 disabled:bg-slate-100"
                                >
                                    <option value="note">Personal Note</option>
                                    <option value="task">To-Do Task</option>
                                </select>
                            </div>

                            <div className="grid gap-5 md:grid-cols-2">
                                <div>
                                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                                        Title
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Enter a title"
                                        value={data.title}
                                        onChange={(e) => setData('title', e.target.value)}
                                        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                                        Course Code <span className="font-normal text-slate-400">(optional)</span>
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="e.g. CSE470"
                                        value={data.course_code}
                                        onChange={(e) => setData('course_code', e.target.value)}
                                        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-semibold text-slate-700">
                                    Description
                                </label>
                                <textarea
                                    placeholder="Write your notes or task details..."
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                    className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                                    rows={3}
                                />
                            </div>

                            {data.type === 'task' && (
                                <div className="grid gap-5 md:grid-cols-2">
                                    <div>
                                        <label className="mb-2 block text-sm font-semibold text-slate-700">
                                            Priority
                                        </label>
                                        <select
                                            value={data.priority}
                                            onChange={(e) =>
                                                setData(
                                                    'priority',
                                                    e.target.value as 'low' | 'medium' | 'high'
                                                )
                                            }
                                            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                                        >
                                            <option value="low">Low Priority</option>
                                            <option value="medium">Medium Priority</option>
                                            <option value="high">High Priority</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-sm font-semibold text-slate-700">
                                            Due Date
                                        </label>
                                        <input
                                            type="date"
                                            value={data.due_date}
                                            onChange={(e) => setData('due_date', e.target.value)}
                                            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                                        />
                                    </div>
                                </div>
                            )}

                            <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {processing ? (
                                        'Saving...'
                                    ) : (
                                        <>
                                            {editingId !== null ? <Pencil size={17} /> : <Plus size={18} />}
                                            {editingId !== null ? 'Save Changes' : 'Add Item'}
                                        </>
                                    )}
                                </button>

                                {editingId !== null && (
                                    <button
                                        type="button"
                                        onClick={cancelEdit}
                                        className="rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                                    >
                                        Cancel
                                    </button>
                                )}
                            </div>
                        </form>
                    </section>

                    {/* My Notes and Tasks Heading */}
                    <section>
                        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <div className="flex items-center gap-3">
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                                    <BookOpen size={22} />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold text-slate-800 sm:text-2xl">
                                        My Notes & Tasks
                                    </h2>
                                    <p className="mt-1 text-sm text-slate-500">
                                        Manage your personal study materials and tasks.
                                    </p>
                                </div>
                            </div>

                            {completedTasks.length > 0 && (
                                <button
                                    type="button"
                                    onClick={clearCompleted}
                                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                                >
                                    <Trash2 size={16} />
                                    Clear Completed ({completedTasks.length})
                                </button>
                            )}
                        </div>

                        {/* Search and Filters */}
                        <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                            <div className="mb-4 flex items-center gap-2">
                                <Search size={18} className="text-indigo-600" />
                                <h3 className="font-semibold text-slate-800">
                                    Search & Filter
                                </h3>
                            </div>

                            <div className="mb-4">
                                <input
                                    type="text"
                                    placeholder="Search title, course or description..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                <select
                                    value={filterType}
                                    onChange={(e) => setFilterType(e.target.value)}
                                    className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                                >
                                    <option value="all">All Items</option>
                                    <option value="note">Notes Only</option>
                                    <option value="task">Tasks Only</option>
                                </select>

                                <select
                                    value={filterStatus}
                                    onChange={(e) => setFilterStatus(e.target.value)}
                                    className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                                >
                                    <option value="all">All Status</option>
                                    <option value="pending">Pending Tasks</option>
                                    <option value="completed">Completed Tasks</option>
                                </select>

                                <select
                                    value={filterCourse}
                                    onChange={(e) => setFilterCourse(e.target.value)}
                                    className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                                >
                                    <option value="all">All Courses</option>
                                    {courses.map((course) => (
                                        <option key={course} value={course}>
                                            {course}
                                        </option>
                                    ))}
                                </select>

                                <select
                                    value={filterPriority}
                                    onChange={(e) => setFilterPriority(e.target.value)}
                                    className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                                >
                                    <option value="all">All Priorities</option>
                                    <option value="high">High Priority</option>
                                    <option value="medium">Medium Priority</option>
                                    <option value="low">Low Priority</option>
                                </select>

                                <input
                                    type="date"
                                    value={filterDueDate}
                                    onChange={(e) => setFilterDueDate(e.target.value)}
                                    className="rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                                    title="Filter by due date"
                                />

                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearch('');
                                        setFilterType('all');
                                        setFilterStatus('all');
                                        setFilterCourse('all');
                                        setFilterPriority('all');
                                        setFilterDueDate('');
                                    }}
                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-200"
                                >
                                    <RotateCcw size={16} />
                                    Clear Filters
                                </button>
                            </div>
                        </div>

                        <div className="mb-4 flex items-center justify-between">
                            <p className="text-sm text-slate-500">
                                Showing <span className="font-bold text-slate-800">{filteredItems.length}</span> of{' '}
                                <span className="font-bold text-slate-800">{items.length}</span> items
                            </p>
                        </div>

                        {/* Notes and Tasks List */}
                        <div className="grid gap-4 lg:grid-cols-2">
                            {filteredItems.length === 0 && (
                                <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
                                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                                        <FileText size={28} />
                                    </div>
                                    <h3 className="mt-4 font-semibold text-slate-800">
                                        No matching notes or tasks found
                                    </h3>
                                    <p className="mt-1 text-sm text-slate-500">
                                        Try adjusting your search or filters.
                                    </p>
                                </div>
                            )}

                            {filteredItems.map((item) => {
                                const overdue = isOverdue(item);

                                return (
                                    <article
                                        key={item.id}
                                        className={`rounded-2xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
                                            overdue
                                                ? 'border-red-300 ring-1 ring-red-100'
                                                : 'border-slate-200 hover:border-indigo-200'
                                        }`}
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <span
                                                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
                                                    item.type === 'note'
                                                        ? 'bg-blue-100 text-blue-700'
                                                        : 'bg-violet-100 text-violet-700'
                                                }`}
                                            >
                                                {item.type === 'note' ? (
                                                    <FileText size={14} />
                                                ) : (
                                                    <ListTodo size={14} />
                                                )}
                                                {item.type === 'note' ? 'PERSONAL NOTE' : 'TASK'}
                                            </span>

                                            {item.type === 'task' && (
                                                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-600">
                                                    <input
                                                        type="checkbox"
                                                        checked={item.is_completed}
                                                        onChange={() => toggleTask(item)}
                                                        className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                                    />
                                                    Completed
                                                </label>
                                            )}
                                        </div>

                                        {overdue && (
                                            <div className="mt-4 inline-flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
                                                <AlertCircle size={15} />
                                                OVERDUE
                                            </div>
                                        )}

                                        <h3
                                            className={`mt-4 text-lg font-bold ${
                                                item.is_completed
                                                    ? 'text-slate-400 line-through'
                                                    : overdue
                                                        ? 'text-red-800'
                                                        : 'text-slate-800'
                                            }`}
                                        >
                                            {item.title}
                                        </h3>

                                        {item.course_code && (
                                            <p className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-slate-500">
                                                <GraduationCap size={15} />
                                                {item.course_code}
                                            </p>
                                        )}

                                        {item.description && (
                                            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                                                {item.description}
                                            </p>
                                        )}

                                        {item.type === 'task' && (
                                            <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                                                <span
                                                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                                                        item.priority === 'high'
                                                            ? 'bg-red-50 text-red-700'
                                                            : item.priority === 'medium'
                                                                ? 'bg-amber-50 text-amber-700'
                                                                : 'bg-emerald-50 text-emerald-700'
                                                    }`}
                                                >
                                                    {item.priority ?? 'Not set'} Priority
                                                </span>

                                                <span
                                                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                                                        overdue
                                                            ? 'bg-red-50 text-red-700'
                                                            : 'bg-slate-100 text-slate-600'
                                                    }`}
                                                >
                                                    <CalendarDays size={13} />
                                                    {item.due_date
                                                        ? item.due_date.slice(0, 10)
                                                        : 'No deadline'}
                                                </span>
                                            </div>
                                        )}

                                        <div className="mt-5 flex items-center gap-4 border-t border-slate-100 pt-4">
                                            <button
                                                onClick={() => editItem(item)}
                                                className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 transition hover:text-indigo-800"
                                            >
                                                <Pencil size={15} />
                                                Edit
                                            </button>

                                            <button
                                                onClick={() => deleteItem(item.id)}
                                                className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-600 transition hover:text-red-800"
                                            >
                                                <Trash2 size={15} />
                                                Delete
                                            </button>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    </section>

                    {/* Footer */}
                    <div className="flex items-center justify-center gap-2 pb-3 text-center text-xs text-slate-400">
                        <Sparkles size={14} />
                        Your personal space to plan, organize, and stay on track.
                    </div>
                </div>
            </div>
        </>
    );
}
