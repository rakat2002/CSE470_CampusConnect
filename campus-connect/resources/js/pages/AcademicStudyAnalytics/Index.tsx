
import { Head } from '@inertiajs/react';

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
}: {
    title: string;
    value: number;
}) {
    return (
        <div className="rounded-lg bg-white p-5 shadow">
            <p className="text-sm text-gray-500">{title}</p>
            <p className="mt-2 text-3xl font-bold text-gray-800">
                {value}
            </p>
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

            <div className="min-h-screen bg-gray-100 p-6">
                <div className="mx-auto max-w-6xl space-y-8">

                    <div>
                        <h1 className="text-3xl font-bold text-gray-800">
                            Academic Study Analytics
                        </h1>
                        <p className="mt-2 text-gray-600">
                            Track your study progress and academic workload.
                        </p>
                    </div>

                    <section className="rounded-lg bg-white p-6 shadow">
                        <h2 className="mb-5 text-xl font-semibold text-gray-800">
                            Overall Study Progress
                        </h2>

                        <div className="mb-3 flex items-center justify-between">
                            <span className="text-gray-600">
                                Completion Rate
                            </span>
                            <span className="font-bold text-blue-600">
                                {overallCompletionRate}%
                            </span>
                        </div>

                        <div className="h-4 w-full rounded-full bg-gray-200">
                            <div
                                className="h-4 rounded-full bg-blue-600"
                                style={{
                                    width: `${overallCompletionRate}%`,
                                }}
                            />
                        </div>

                        <div className="mt-5 grid gap-4 sm:grid-cols-2">
                            <SummaryCard title="Total Tasks" value={totalTasks} />
                            <SummaryCard title="Completed Tasks" value={completedTasks} />
                        </div>
                    </section>

                    <section>
                        <h2 className="mb-4 text-xl font-semibold text-gray-800">
                            Weekly Summary
                        </h2>

                        <div className="grid gap-4 sm:grid-cols-3">
                            <SummaryCard title="Tasks Created" value={weeklySummary.created} />
                            <SummaryCard title="Tasks Completed" value={weeklySummary.completed} />
                            <SummaryCard title="Overdue Tasks" value={weeklySummary.overdue} />
                        </div>
                    </section>

                    <section>
                        <h2 className="mb-4 text-xl font-semibold text-gray-800">
                            Monthly Summary
                        </h2>

                        <div className="grid gap-4 sm:grid-cols-3">
                            <SummaryCard title="Tasks Created" value={monthlySummary.created} />
                            <SummaryCard title="Tasks Completed" value={monthlySummary.completed} />
                            <SummaryCard title="Overdue Tasks" value={monthlySummary.overdue} />
                        </div>
                    </section>

                    <section className="rounded-lg bg-white p-6 shadow">
                        <h2 className="mb-4 text-xl font-semibold text-gray-800">
                            Weekly Completion Comparison
                        </h2>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="rounded-lg bg-gray-50 p-4">
                                <p className="text-sm text-gray-500">This Week</p>
                                <p className="mt-2 text-2xl font-bold text-blue-600">
                                    {completedThisWeek}
                                </p>
                            </div>

                            <div className="rounded-lg bg-gray-50 p-4">
                                <p className="text-sm text-gray-500">Last Week</p>
                                <p className="mt-2 text-2xl font-bold text-gray-800">
                                    {completedLastWeek}
                                </p>
                            </div>
                        </div>

                        <p className="mt-4 text-gray-700">
                            {weeklyDifference > 0
                                ? `You completed ${weeklyDifference} more tasks than last week.`
                                : weeklyDifference < 0
                                  ? `You completed ${Math.abs(weeklyDifference)} fewer tasks than last week.`
                                  : 'You completed the same number of tasks as last week.'}
                        </p>
                    </section>

                    <section className="rounded-lg bg-white p-6 shadow">
                        <h2 className="mb-5 text-xl font-semibold text-gray-800">
                            Course-wise Progress
                        </h2>

                        {courseStats.length === 0 ? (
                            <p className="text-gray-500">
                                No course task data available yet.
                            </p>
                        ) : (
                            <div className="space-y-6">
                                {courseStats.map((course) => (
                                    <div key={course.course}>
                                        <div className="mb-2 flex flex-wrap justify-between gap-2">
                                            <span className="font-semibold text-gray-800">
                                                {course.course}
                                            </span>
                                            <span className="text-sm text-gray-600">
                                                {course.completed} completed / {course.pending} pending
                                            </span>
                                        </div>

                                        <div className="h-3 w-full rounded-full bg-gray-200">
                                            <div
                                                className="h-3 rounded-full bg-green-500"
                                                style={{
                                                    width: `${course.completion_rate}%`,
                                                }}
                                            />
                                        </div>

                                        <p className="mt-1 text-right text-sm text-gray-500">
                                            {course.completion_rate}% completed
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    <section className="rounded-lg bg-white p-6 shadow">
                        <h2 className="mb-3 text-xl font-semibold text-gray-800">
                            Course with Most Pending Tasks
                        </h2>

                        {courseWithMostPending && courseWithMostPending.pending > 0 ? (
                            <div>
                                <p className="text-lg font-bold text-orange-600">
                                    {courseWithMostPending.course}
                                </p>
                                <p className="mt-1 text-gray-600">
                                    {courseWithMostPending.pending} pending tasks
                                </p>
                            </div>
                        ) : (
                            <p className="text-gray-500">
                                No pending course tasks.
                            </p>
                        )}
                    </section>

                    <section className="rounded-lg bg-white p-6 shadow">
                        <h2 className="mb-5 text-xl font-semibold text-gray-800">
                            Upcoming Workload
                        </h2>

                        <p className="mb-4 text-sm text-gray-500">
                            Personal tasks and official academic deadlines for the coming four weeks.
                        </p>

                        <div className="space-y-4">
                            {workload.map((week) => (
                                <div
                                    key={week.week}
                                    className={`rounded-lg border p-4 ${
                                        busiestWeek > 0 && week.total === busiestWeek
                                            ? 'border-orange-400 bg-orange-50'
                                            : 'border-gray-200 bg-gray-50'
                                    }`}
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h3 className="font-semibold text-gray-800">
                                            {week.week === 1 ? 'This Week' : `Week ${week.week}`}
                                        </h3>

                                        {busiestWeek > 0 && week.total === busiestWeek && (
                                            <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-700">
                                                Busiest Week
                                            </span>
                                        )}
                                    </div>

                                    <p className="mt-1 text-sm text-gray-500">
                                        {formatDate(week.start_date)} - {formatDate(week.end_date)}
                                    </p>

                                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
                                        <div>
                                            <p className="text-sm text-gray-500">Personal Tasks</p>
                                            <p className="text-xl font-bold text-gray-800">
                                                {week.personal_tasks}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-sm text-gray-500">Official Deadlines</p>
                                            <p className="text-xl font-bold text-gray-800">
                                                {week.official_deadlines}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-sm text-gray-500">Total Workload</p>
                                            <p className="text-xl font-bold text-blue-600">
                                                {week.total}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>

                    <section className="rounded-lg bg-white p-6 shadow">
                        <h2 className="mb-4 text-xl font-semibold text-gray-800">
                            Progress Insights
                        </h2>

                        {insights.length > 0 ? (
                            <ul className="space-y-3">
                                {insights.map((insight, index) => (
                                    <li
                                        key={index}
                                        className="rounded-lg bg-blue-50 p-4 text-gray-700"
                                    >
                                        {insight}
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-gray-500">
                                No new progress insights available.
                            </p>
                        )}
                    </section>

                </div>
            </div>
        </>
    );
}
