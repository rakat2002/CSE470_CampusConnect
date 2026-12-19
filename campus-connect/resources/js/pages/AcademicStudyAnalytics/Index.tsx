import { Head } from '@inertiajs/react';
import {
    Activity,
    AlertCircle,
    ArrowDown,
    ArrowUp,
    BarChart3,
    BookOpen,
    CalendarDays,
    CheckCircle2,
    ClipboardList,
    Clock,
    GraduationCap,
    Lightbulb,
    Target,
    TrendingUp,
} from 'lucide-react';

type Summary = {
    created: number;
    completed: number;
    overdue: number;
};

type CourseStat = {
    course: string;
    total: number;
    completed: number;
    pending: number;
    completion_rate: number;
};

type WorkloadWeek = {
    week: number;
    start_date: string;
    end_date: string;
    personal_tasks: number;
    official_deadlines: number;
    total: number;
};

type Props = {
    weeklySummary: Summary;
    monthlySummary: Summary;
    courseStats: CourseStat[];
    totalTasks: number;
    completedTasks: number;
    overallCompletionRate: number;
    completedThisWeek: number;
    completedLastWeek: number;
    courseWithMostPending: CourseStat | null;
    workload: WorkloadWeek[];
    busiestWeek: number;
    insights: string[];
};

function formatDate(date: string) {
    return new Date(date + 'T00:00:00').toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

function SummaryCard({
    title,
    value,
    icon: Icon,
    color,
}: {
    title: string;
    value: number;
    icon: React.ElementType;
    color: string;
}) {
    return (
        <div className="group rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
            <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-500">{title}</p>
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${color}`}>
                    <Icon size={21} />
                </div>
            </div>
            <p className="mt-4 text-3xl font-bold tracking-tight text-gray-900">
                {value}
            </p>
        </div>
    );
}

function SectionHeading({
    title,
    description,
    icon: Icon,
}: {
    title: string;
    description?: string;
    icon: React.ElementType;
}) {
    return (
        <div className="mb-5 flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Icon size={21} />
            </div>
            <div>
                <h2 className="text-lg font-bold text-gray-900 sm:text-xl">
                    {title}
                </h2>
                {description && (
                    <p className="mt-0.5 text-sm text-gray-500">
                        {description}
                    </p>
                )}
            </div>
        </div>
    );
}

export default function Index({
    weeklySummary,
    monthlySummary,
    courseStats,
    totalTasks,
    completedTasks,
    overallCompletionRate,
    completedThisWeek,
    completedLastWeek,
    courseWithMostPending,
    workload,
    busiestWeek,
    insights,
}: Props) {
    const weeklyDifference = completedThisWeek - completedLastWeek;

    return (
        <>
            <Head title="Academic Study Analytics" />

            <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-7xl space-y-8">

                    {/* Hero Banner */}
                    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-700 via-violet-700 to-purple-700 px-6 py-9 text-white shadow-xl sm:px-9 sm:py-11">
                        <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-white/10" />
                        <div className="absolute -bottom-28 right-40 h-64 w-64 rounded-full bg-purple-300/10" />

                        <div className="relative z-10 flex flex-col items-start justify-between gap-7 md:flex-row md:items-center">
                            <div className="max-w-2xl">
                                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-indigo-100">
                                    <GraduationCap size={15} />
                                    ACADEMIC PERFORMANCE CENTER
                                </div>

                                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                                    Academic Study Analytics
                                </h1>

                                <p className="mt-3 max-w-xl text-sm leading-7 text-indigo-100 sm:text-base">
                                    Track your study progress, monitor your academic workload,
                                    and understand how you are performing throughout the semester.
                                </p>

                                <div className="mt-5 flex flex-wrap gap-2">
                                    <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium">
                                        Study Progress
                                    </span>
                                    <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium">
                                        Course Statistics
                                    </span>
                                    <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium">
                                        Workload Tracking
                                    </span>
                                </div>
                            </div>

                            <div className="hidden h-32 w-32 shrink-0 items-center justify-center rounded-3xl border border-white/20 bg-white/10 md:flex">
                                <BarChart3 size={65} strokeWidth={1.4} className="text-white" />
                            </div>
                        </div>
                    </section>

                    {/* Overall Progress */}
                    <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
                        <SectionHeading
                            title="Overall Study Progress"
                            description="Your overall academic task completion performance."
                            icon={Target}
                        />

                        <div className="rounded-2xl bg-gradient-to-r from-indigo-50 to-violet-50 p-5 sm:p-6">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                <span className="text-sm font-semibold text-gray-700">
                                    Overall Completion Rate
                                </span>
                                <span className="text-2xl font-bold text-indigo-700">
                                    {overallCompletionRate}%
                                </span>
                            </div>

                            <div className="h-4 w-full overflow-hidden rounded-full bg-white">
                                <div
                                    className="h-4 rounded-full bg-gradient-to-r from-indigo-600 to-violet-500 transition-all duration-500"
                                    style={{
                                        width: `${overallCompletionRate}%`,
                                    }}
                                />
                            </div>

                            <div className="mt-3 flex items-center justify-between text-xs text-gray-500">
                                <span>Completed tasks</span>
                                <span>{completedTasks} of {totalTasks} tasks</span>
                            </div>
                        </div>

                        <div className="mt-5 grid gap-4 sm:grid-cols-2">
                            <SummaryCard
                                title="Total Tasks"
                                value={totalTasks}
                                icon={ClipboardList}
                                color="bg-blue-50 text-blue-600"
                            />
                            <SummaryCard
                                title="Completed Tasks"
                                value={completedTasks}
                                icon={CheckCircle2}
                                color="bg-emerald-50 text-emerald-600"
                            />
                        </div>
                    </section>

                    {/* Weekly Summary */}
                    <section>
                        <SectionHeading
                            title="Weekly Summary"
                            description="A quick overview of your activity this week."
                            icon={CalendarDays}
                        />

                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <SummaryCard
                                title="Tasks Created"
                                value={weeklySummary.created}
                                icon={ClipboardList}
                                color="bg-blue-50 text-blue-600"
                            />
                            <SummaryCard
                                title="Tasks Completed"
                                value={weeklySummary.completed}
                                icon={CheckCircle2}
                                color="bg-emerald-50 text-emerald-600"
                            />
                            <SummaryCard
                                title="Overdue Tasks"
                                value={weeklySummary.overdue}
                                icon={AlertCircle}
                                color="bg-rose-50 text-rose-600"
                            />
                        </div>
                    </section>

                    {/* Monthly Summary */}
                    <section>
                        <SectionHeading
                            title="Monthly Summary"
                            description="Your academic task activity throughout this month."
                            icon={CalendarDays}
                        />

                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <SummaryCard
                                title="Tasks Created"
                                value={monthlySummary.created}
                                icon={ClipboardList}
                                color="bg-blue-50 text-blue-600"
                            />
                            <SummaryCard
                                title="Tasks Completed"
                                value={monthlySummary.completed}
                                icon={CheckCircle2}
                                color="bg-emerald-50 text-emerald-600"
                            />
                            <SummaryCard
                                title="Overdue Tasks"
                                value={monthlySummary.overdue}
                                icon={AlertCircle}
                                color="bg-rose-50 text-rose-600"
                            />
                        </div>
                    </section>

                    {/* Weekly Comparison */}
                    <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
                        <SectionHeading
                            title="Weekly Completion Comparison"
                            description="Compare your completed tasks with the previous week."
                            icon={TrendingUp}
                        />

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-5">
                                <div className="flex items-center gap-2 text-sm font-medium text-indigo-700">
                                    <CalendarDays size={17} />
                                    This Week
                                </div>
                                <p className="mt-3 text-3xl font-bold text-indigo-800">
                                    {completedThisWeek}
                                </p>
                                <p className="mt-1 text-xs text-indigo-600">
                                    Tasks completed
                                </p>
                            </div>

                            <div className="rounded-2xl border border-gray-100 bg-gray-50 p-5">
                                <div className="flex items-center gap-2 text-sm font-medium text-gray-600">
                                    <Clock size={17} />
                                    Last Week
                                </div>
                                <p className="mt-3 text-3xl font-bold text-gray-800">
                                    {completedLastWeek}
                                </p>
                                <p className="mt-1 text-xs text-gray-500">
                                    Tasks completed
                                </p>
                            </div>
                        </div>

                        <div className="mt-5 flex items-start gap-3 rounded-xl border border-gray-100 bg-slate-50 p-4">
                            {weeklyDifference > 0 ? (
                                <ArrowUp size={20} className="mt-0.5 shrink-0 text-emerald-600" />
                            ) : weeklyDifference < 0 ? (
                                <ArrowDown size={20} className="mt-0.5 shrink-0 text-orange-600" />
                            ) : (
                                <Activity size={20} className="mt-0.5 shrink-0 text-indigo-600" />
                            )}

                            <p className="text-sm leading-6 text-gray-700">
                                {weeklyDifference > 0
                                    ? `You completed ${weeklyDifference} more tasks than last week.`
                                    : weeklyDifference < 0
                                      ? `You completed ${Math.abs(weeklyDifference)} fewer tasks than last week.`
                                      : 'You completed the same number of tasks as last week.'}
                            </p>
                        </div>
                    </section>

                    {/* Course-wise Progress */}
                    <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
                        <SectionHeading
                            title="Course-wise Progress"
                            description="Monitor task completion separately for each course."
                            icon={BookOpen}
                        />

                        {courseStats.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 px-5 py-10 text-center">
                                <BookOpen size={35} className="mx-auto text-gray-400" />
                                <p className="mt-3 font-semibold text-gray-700">
                                    No course task data available yet.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-6">
                                {courseStats.map((course) => (
                                    <div
                                        key={course.course}
                                        className="rounded-xl border border-gray-100 p-5 transition hover:border-indigo-100 hover:bg-slate-50/50"
                                    >
                                        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                                            <div>
                                                <h3 className="font-bold text-gray-900">
                                                    {course.course}
                                                </h3>
                                                <p className="mt-1 text-xs text-gray-500">
                                                    {course.completed} completed / {course.pending} pending
                                                </p>
                                            </div>

                                            <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-bold text-emerald-700">
                                                {course.completion_rate}%
                                            </span>
                                        </div>

                                        <div className="h-3 w-full overflow-hidden rounded-full bg-gray-100">
                                            <div
                                                className="h-3 rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                                                style={{
                                                    width: `${course.completion_rate}%`,
                                                }}
                                            />
                                        </div>

                                        <p className="mt-2 text-right text-xs font-medium text-gray-500">
                                            {course.completion_rate}% completed
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    {/* Most Pending Tasks */}
                    <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
                        <SectionHeading
                            title="Course with Most Pending Tasks"
                            description="Identify the course that needs more attention."
                            icon={AlertCircle}
                        />

                        {courseWithMostPending && courseWithMostPending.pending > 0 ? (
                            <div className="flex flex-col gap-3 rounded-2xl border border-orange-100 bg-orange-50 p-5 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider text-orange-600">
                                        Needs Attention
                                    </p>
                                    <p className="mt-2 text-xl font-bold text-gray-900">
                                        {courseWithMostPending.course}
                                    </p>
                                    <p className="mt-1 text-sm text-gray-600">
                                        Pending tasks in this course
                                    </p>
                                </div>

                                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-100 text-2xl font-bold text-orange-700">
                                    {courseWithMostPending.pending}
                                </div>
                            </div>
                        ) : (
                            <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 p-6 text-center">
                                <CheckCircle2 size={30} className="mx-auto text-emerald-500" />
                                <p className="mt-2 font-medium text-gray-600">
                                    No pending course tasks.
                                </p>
                            </div>
                        )}
                    </section>

                    {/* Upcoming Workload */}
                    <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
                        <SectionHeading
                            title="Upcoming Workload"
                            description="Personal tasks and official academic deadlines for the coming four weeks."
                            icon={CalendarDays}
                        />

                        <div className="space-y-4">
                            {workload.map((week) => (
                                <div
                                    key={week.week}
                                    className={`rounded-2xl border p-5 transition ${
                                        busiestWeek > 0 && week.total === busiestWeek
                                            ? 'border-orange-200 bg-orange-50/70'
                                            : 'border-gray-100 bg-slate-50/70'
                                    }`}
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div>
                                            <h3 className="font-bold text-gray-900">
                                                {week.week === 1 ? 'This Week' : `Week ${week.week}`}
                                            </h3>
                                            <p className="mt-1 text-sm text-gray-500">
                                                {formatDate(week.start_date)} - {formatDate(week.end_date)}
                                            </p>
                                        </div>

                                        {busiestWeek > 0 && week.total === busiestWeek && (
                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1.5 text-xs font-bold text-orange-700">
                                                <AlertCircle size={13} />
                                                Busiest Week
                                            </span>
                                        )}
                                    </div>

                                    <div className="mt-5 grid gap-3 sm:grid-cols-3">
                                        <div className="rounded-xl border border-gray-100 bg-white p-4">
                                            <p className="text-xs font-medium text-gray-500">
                                                Personal Tasks
                                            </p>
                                            <p className="mt-2 text-2xl font-bold text-indigo-700">
                                                {week.personal_tasks}
                                            </p>
                                        </div>

                                        <div className="rounded-xl border border-gray-100 bg-white p-4">
                                            <p className="text-xs font-medium text-gray-500">
                                                Official Deadlines
                                            </p>
                                            <p className="mt-2 text-2xl font-bold text-orange-600">
                                                {week.official_deadlines}
                                            </p>
                                        </div>

                                        <div className="rounded-xl border border-gray-100 bg-white p-4">
                                            <p className="text-xs font-medium text-gray-500">
                                                Total Workload
                                            </p>
                                            <p className="mt-2 text-2xl font-bold text-gray-900">
                                                {week.total}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Progress Insights */}
                    <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
                        <SectionHeading
                            title="Progress Insights"
                            description="Your academic progress highlights and observations."
                            icon={Lightbulb}
                        />

                        {insights.length > 0 ? (
                            <ul className="space-y-3">
                                {insights.map((insight, index) => (
                                    <li
                                        key={index}
                                        className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4"
                                    >
                                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                                            <Lightbulb size={17} />
                                        </div>
                                        <span className="text-sm leading-7 text-gray-700">
                                            {insight}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 px-5 py-10 text-center">
                                <Lightbulb size={35} className="mx-auto text-gray-400" />
                                <p className="mt-3 font-semibold text-gray-700">
                                    No new progress insights available.
                                </p>
                            </div>
                        )}
                    </section>

                    {/* Footer */}
                    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-gray-100 bg-white px-5 py-6 text-center shadow-sm">
                        <GraduationCap size={25} className="text-indigo-600" />
                        <p className="font-semibold text-gray-800">
                            Keep Track of Your Academic Journey
                        </p>
                        <p className="text-sm text-gray-500">
                            Consistent progress starts with understanding your study habits.
                        </p>
                    </div>

                </div>
            </div>
        </>
    );
}
