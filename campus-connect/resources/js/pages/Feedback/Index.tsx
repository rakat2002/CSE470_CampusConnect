
import { Head, useForm, router } from '@inertiajs/react';
import { useState } from 'react';

interface FeedbackTarget {
    id: number;
    category: string;
    name: string;
}

interface FeedbackCategory {
    id: number;
    name: string;
    targets: FeedbackTarget[];
}

interface Feedback {
    id: number;
    user_id: number;
    category: string;
    target: string;
    rating: number;
    comment: string;
    is_anonymous: boolean;
    created_at: string;
    user: {
        id: number;
        name: string;
    } | null;
}

interface Props {
    feedbacks: Feedback[];
    currentUserId: number;
    averageRating: number;
    categories: FeedbackCategory[];
    isAdmin: boolean;
    filters?: {
        category: string;
        target: string;
        rating: string;
    };
}

export default function FeedbackIndex({
    feedbacks,
    currentUserId,
    averageRating,
    categories = [],
    isAdmin,
    filters,
}: Props) {
    const [reportingId, setReportingId] = useState<number | null>(null);
    const [editingId, setEditingId] = useState<number | null>(null);

    const [filterCategory, setFilterCategory] = useState(filters?.category ?? '');
    const [filterTarget, setFilterTarget] = useState(filters?.target ?? '');
    const [filterRating, setFilterRating] = useState(filters?.rating ?? '');

    const firstCategory = categories[0]?.name ?? '';
    const firstTarget = categories[0]?.targets[0]?.name ?? '';

    const feedbackForm = useForm({
        category: firstCategory,
        target: firstTarget,
        rating: 5,
        comment: '',
        is_anonymous: false,
    });

    const editForm = useForm({
        category: firstCategory,
        target: firstTarget,
        rating: 5,
        comment: '',
        is_anonymous: false,
    });

    const reportForm = useForm({
        reason: 'Spam',
        details: '',
    });

    const selectedTargets =
        categories.find((category) => category.name === feedbackForm.data.category)?.targets ?? [];

    const editTargets =
        categories.find((category) => category.name === editForm.data.category)?.targets ?? [];

    const submitFeedback = (e: React.FormEvent) => {
        e.preventDefault();

        feedbackForm.post('/feedback', {
            onSuccess: () => feedbackForm.reset(),
        });
    };

    const startEditing = (feedback: Feedback) => {
        setEditingId(feedback.id);

        editForm.setData({
            category: feedback.category,
            target: feedback.target,
            rating: feedback.rating,
            comment: feedback.comment,
            is_anonymous: feedback.is_anonymous,
        });
    };

    const cancelEditing = () => {
        setEditingId(null);
        editForm.reset();
        editForm.clearErrors();
    };

    const updateFeedback = (e: React.FormEvent, id: number) => {
        e.preventDefault();

        editForm.put(`/feedback/${id}`, {
            onSuccess: () => {
                setEditingId(null);
                editForm.reset();
            },
        });
    };

    const deleteFeedback = (id: number) => {
        if (confirm('Are you sure you want to delete this feedback?')) {
            router.delete(`/feedback/${id}`);
        }
    };

    const applyFilters = (e: React.FormEvent) => {
        e.preventDefault();

        router.get(
            '/feedback',
            {
                category: filterCategory,
                target: filterTarget,
                rating: filterRating,
            },
            {
                preserveState: true,
                replace: true,
            }
        );
    };

    const clearFilters = () => {
        setFilterCategory('');
        setFilterTarget('');
        setFilterRating('');

        router.get('/feedback', {}, {
            preserveState: true,
            replace: true,
        });
    };

    const submitReport = (e: React.FormEvent, id: number) => {
        e.preventDefault();

        reportForm.post(`/feedback/${id}/report`, {
            onSuccess: () => {
                setReportingId(null);
                reportForm.reset();
            },
        });
    };

    const inputClass =
        'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100';

    const labelClass = 'mb-2 block text-sm font-semibold text-slate-700';

    const primaryButton =
        'inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50';

    return (
        <>
            <Head title="Feedback and Rating" />

            <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-7xl space-y-8">

                    {/* Hero Banner */}
                    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-700 via-violet-700 to-purple-700 px-6 py-10 text-white shadow-xl sm:px-10 lg:py-12">
                        <div className="absolute -right-16 -top-20 h-72 w-72 rounded-full bg-white/10" />
                        <div className="absolute -bottom-28 right-1/4 h-64 w-64 rounded-full bg-purple-300/10" />

                        <div className="relative z-10 max-w-3xl">
                            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold tracking-wide text-indigo-100">
                                <span>✦</span>
                                CAMPUS COMMUNITY
                            </div>

                            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
                                Feedback & Rating
                            </h1>

                            <p className="mt-4 max-w-2xl text-sm leading-7 text-indigo-100 sm:text-base">
                                Share your experiences, rate campus services, and help
                                make our university community better.
                            </p>

                            <div className="mt-6 flex flex-wrap gap-3">
                                <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-medium">
                                    ✦ Student Opinions
                                </span>
                                <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-medium">
                                    ★ Ratings & Reviews
                                </span>
                            </div>
                        </div>

                        <div className="absolute right-10 top-1/2 hidden -translate-y-1/2 text-8xl opacity-20 lg:block">
                            ★
                        </div>
                    </section>

                    {/* Average Rating */}
                    <section className="grid gap-5 md:grid-cols-3">
                        <div className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm md:col-span-2">
                            <div className="flex flex-wrap items-center justify-between gap-5">
                                <div>
                                    <p className="text-sm font-semibold text-slate-500">
                                        OVERALL CAMPUS RATING
                                    </p>
                                    <div className="mt-3 flex items-end gap-3">
                                        <span className="text-5xl font-bold tracking-tight text-slate-800">
                                            {Number(averageRating).toFixed(1)}
                                        </span>
                                        <span className="mb-2 text-sm text-slate-400">
                                            / 5.0
                                        </span>
                                    </div>
                                    <div className="mt-2 text-xl tracking-widest text-amber-400">
                                        {'★'.repeat(Math.max(0, Math.min(5, Math.round(Number(averageRating)))))}
                                        <span className="text-slate-200">
                                            {'☆'.repeat(5 - Math.max(0, Math.min(5, Math.round(Number(averageRating)))))}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-100 to-orange-100 text-4xl">
                                    🏆
                                </div>
                            </div>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-2xl">
                                💬
                            </div>
                            <p className="mt-4 text-sm font-medium text-slate-500">
                                Total Feedback
                            </p>
                            <p className="mt-1 text-3xl font-bold text-slate-800">
                                {feedbacks.length}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                                Feedback entries displayed
                            </p>
                        </div>
                    </section>

                    {/* Submit Feedback */}
                    {!isAdmin && (
                        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                            <div className="border-b border-slate-100 bg-gradient-to-r from-indigo-50 to-violet-50 px-6 py-5 sm:px-8">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-xl shadow-sm">
                                        ✍️
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-bold text-slate-800">
                                            Submit Your Feedback
                                        </h2>
                                        <p className="mt-1 text-sm text-slate-500">
                                            Your opinion helps improve campus life.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="p-6 sm:p-8">
                                {categories.length === 0 ? (
                                    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                                        <div className="text-3xl">📋</div>
                                        <p className="mt-3 font-semibold text-slate-700">
                                            No feedback categories available
                                        </p>
                                        <p className="mt-1 text-sm text-slate-500">
                                            Please contact the administrator.
                                        </p>
                                    </div>
                                ) : (
                                    <form onSubmit={submitFeedback} className="space-y-5">
                                        <div className="grid gap-5 md:grid-cols-2">
                                            <div>
                                                <label className={labelClass}>Category</label>
                                                <select
                                                    value={feedbackForm.data.category}
                                                    onChange={(e) => {
                                                        const category = categories.find(
                                                            (item) => item.name === e.target.value
                                                        );

                                                        feedbackForm.setData((data) => ({
                                                            ...data,
                                                            category: e.target.value,
                                                            target: category?.targets[0]?.name ?? '',
                                                        }));
                                                    }}
                                                    className={inputClass}
                                                    required
                                                >
                                                    {categories.map((category) => (
                                                        <option key={category.id} value={category.name}>
                                                            {category.name}
                                                        </option>
                                                    ))}
                                                </select>
                                                {feedbackForm.errors.category && (
                                                    <p className="mt-1 text-sm text-red-600">
                                                        {feedbackForm.errors.category}
                                                    </p>
                                                )}
                                            </div>

                                            <div>
                                                <label className={labelClass}>Target</label>
                                                <select
                                                    value={feedbackForm.data.target}
                                                    onChange={(e) =>
                                                        feedbackForm.setData('target', e.target.value)
                                                    }
                                                    className={inputClass}
                                                    required
                                                >
                                                    <option value="">Select a target</option>
                                                    {selectedTargets.map((target) => (
                                                        <option key={target.id} value={target.name}>
                                                            {target.name}
                                                        </option>
                                                    ))}
                                                </select>
                                                {feedbackForm.errors.target && (
                                                    <p className="mt-1 text-sm text-red-600">
                                                        {feedbackForm.errors.target}
                                                    </p>
                                                )}
                                                {selectedTargets.length === 0 && (
                                                    <p className="mt-1 text-sm text-slate-500">
                                                        No targets available in this category.
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        <div>
                                            <label className={labelClass}>Rating</label>
                                            <select
                                                value={feedbackForm.data.rating}
                                                onChange={(e) =>
                                                    feedbackForm.setData('rating', Number(e.target.value))
                                                }
                                                className={inputClass}
                                            >
                                                <option value={5}>5 - Excellent</option>
                                                <option value={4}>4 - Very Good</option>
                                                <option value={3}>3 - Good</option>
                                                <option value={2}>2 - Fair</option>
                                                <option value={1}>1 - Poor</option>
                                            </select>
                                            {feedbackForm.errors.rating && (
                                                <p className="mt-1 text-sm text-red-600">
                                                    {feedbackForm.errors.rating}
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <label className={labelClass}>Your Comment</label>
                                            <textarea
                                                value={feedbackForm.data.comment}
                                                onChange={(e) =>
                                                    feedbackForm.setData('comment', e.target.value)
                                                }
                                                rows={4}
                                                placeholder="Write your feedback..."
                                                className={inputClass}
                                            />
                                            {feedbackForm.errors.comment && (
                                                <p className="mt-1 text-sm text-red-600">
                                                    {feedbackForm.errors.comment}
                                                </p>
                                            )}
                                        </div>

                                        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 transition hover:bg-indigo-50">
                                            <input
                                                type="checkbox"
                                                checked={feedbackForm.data.is_anonymous}
                                                onChange={(e) =>
                                                    feedbackForm.setData('is_anonymous', e.target.checked)
                                                }
                                                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                            />
                                            <span>
                                                <span className="block font-semibold">
                                                    Submit anonymously
                                                </span>
                                                <span className="mt-1 block text-xs text-slate-500">
                                                    Your name will not be displayed with this feedback.
                                                </span>
                                            </span>
                                        </label>

                                        <div className="flex flex-wrap items-center gap-3">
                                            <button
                                                type="submit"
                                                disabled={feedbackForm.processing || !feedbackForm.data.target}
                                                className={primaryButton}
                                            >
                                                {feedbackForm.processing ? 'Submitting...' : 'Submit Feedback →'}
                                            </button>
                                        </div>
                                    </form>
                                )}
                            </div>
                        </section>
                    )}

                    {/* Filters */}
                    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-xl">
                                    ⚙️
                                </div>
                                <div>
                                    <h2 className="text-lg font-bold text-slate-800">
                                        Filter Feedback
                                    </h2>
                                    <p className="mt-1 text-sm text-slate-500">
                                        Find feedback using the available filters.
                                    </p>
                                </div>
                            </div>
                            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
                                3 FILTERS
                            </span>
                        </div>

                        <form onSubmit={applyFilters} className="space-y-5">
                            <div className="grid gap-5 md:grid-cols-3">
                                <div>
                                    <label className={labelClass}>Category</label>
                                    <select
                                        value={filterCategory}
                                        onChange={(e) => setFilterCategory(e.target.value)}
                                        className={inputClass}
                                    >
                                        <option value="">All Categories</option>
                                        {categories.map((category) => (
                                            <option key={category.id} value={category.name}>
                                                {category.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className={labelClass}>Target</label>
                                    <input
                                        type="text"
                                        value={filterTarget}
                                        onChange={(e) => setFilterTarget(e.target.value)}
                                        placeholder="Search target..."
                                        className={inputClass}
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>Rating</label>
                                    <select
                                        value={filterRating}
                                        onChange={(e) => setFilterRating(e.target.value)}
                                        className={inputClass}
                                    >
                                        <option value="">All Ratings</option>
                                        <option value="5">5 Stars</option>
                                        <option value="4">4 Stars</option>
                                        <option value="3">3 Stars</option>
                                        <option value="2">2 Stars</option>
                                        <option value="1">1 Star</option>
                                    </select>
                                </div>
                            </div>

                            <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
                                <button type="submit" className={primaryButton}>
                                    Apply Filters
                                </button>

                                <button
                                    type="button"
                                    onClick={clearFilters}
                                    className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                                >
                                    ↻ Clear Filters
                                </button>
                            </div>
                        </form>
                    </section>

                    {/* Feedback List */}
                    <section className="space-y-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="text-xl font-bold text-slate-800">
                                    Student Feedback
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    Experiences and opinions shared by the campus community.
                                </p>
                            </div>

                            <span className="rounded-full border border-indigo-100 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700">
                                {feedbacks.length} Feedback
                            </span>
                        </div>

                        {feedbacks.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-sm">
                                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-3xl">
                                    💬
                                </div>
                                <h3 className="mt-5 text-lg font-bold text-slate-800">
                                    No feedback found
                                </h3>
                                <p className="mt-2 text-sm text-slate-500">
                                    There is no feedback available for the selected filters.
                                </p>
                            </div>
                        ) : (
                            <div className="grid gap-5">
                                {feedbacks.map((feedback) => (
                                    <article
                                        key={feedback.id}
                                        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-indigo-200 hover:shadow-md"
                                    >
                                        {!isAdmin && editingId === feedback.id ? (
                                            <form
                                                onSubmit={(e) => updateFeedback(e, feedback.id)}
                                                className="space-y-5 p-6 sm:p-8"
                                            >
                                                <div className="flex items-center gap-3 border-b border-slate-100 pb-5">
                                                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-xl">
                                                        ✏️
                                                    </div>
                                                    <div>
                                                        <h3 className="text-lg font-bold text-slate-800">
                                                            Edit Your Feedback
                                                        </h3>
                                                        <p className="text-sm text-slate-500">
                                                            Update your feedback details.
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="grid gap-5 md:grid-cols-2">
                                                    <div>
                                                        <label className={labelClass}>Category</label>
                                                        <select
                                                            value={editForm.data.category}
                                                            onChange={(e) => {
                                                                const category = categories.find(
                                                                    (item) => item.name === e.target.value
                                                                );

                                                                editForm.setData((data) => ({
                                                                    ...data,
                                                                    category: e.target.value,
                                                                    target: category?.targets[0]?.name ?? '',
                                                                }));
                                                            }}
                                                            className={inputClass}
                                                        >
                                                            {categories.map((category) => (
                                                                <option key={category.id} value={category.name}>
                                                                    {category.name}
                                                                </option>
                                                            ))}
                                                        </select>
                                                        {editForm.errors.category && (
                                                            <p className="mt-1 text-sm text-red-600">
                                                                {editForm.errors.category}
                                                            </p>
                                                        )}
                                                    </div>

                                                    <div>
                                                        <label className={labelClass}>Target</label>
                                                        <select
                                                            value={editForm.data.target}
                                                            onChange={(e) =>
                                                                editForm.setData('target', e.target.value)
                                                            }
                                                            className={inputClass}
                                                        >
                                                            <option value="">Select a target</option>
                                                            {editTargets.map((target) => (
                                                                <option key={target.id} value={target.name}>
                                                                    {target.name}
                                                                </option>
                                                            ))}
                                                            {!editTargets.some(
                                                                (target) => target.name === editForm.data.target
                                                            ) && (
                                                                <option value={editForm.data.target}>
                                                                    {editForm.data.target}
                                                                </option>
                                                            )}
                                                        </select>
                                                        {editForm.errors.target && (
                                                            <p className="mt-1 text-sm text-red-600">
                                                                {editForm.errors.target}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>

                                                <div>
                                                    <label className={labelClass}>Rating</label>
                                                    <select
                                                        value={editForm.data.rating}
                                                        onChange={(e) =>
                                                            editForm.setData('rating', Number(e.target.value))
                                                        }
                                                        className={inputClass}
                                                    >
                                                        <option value={5}>5 - Excellent</option>
                                                        <option value={4}>4 - Very Good</option>
                                                        <option value={3}>3 - Good</option>
                                                        <option value={2}>2 - Fair</option>
                                                        <option value={1}>1 - Poor</option>
                                                    </select>
                                                </div>

                                                <div>
                                                    <label className={labelClass}>Comment</label>
                                                    <textarea
                                                        value={editForm.data.comment}
                                                        onChange={(e) =>
                                                            editForm.setData('comment', e.target.value)
                                                        }
                                                        rows={4}
                                                        className={inputClass}
                                                    />
                                                    {editForm.errors.comment && (
                                                        <p className="mt-1 text-sm text-red-600">
                                                            {editForm.errors.comment}
                                                        </p>
                                                    )}
                                                </div>

                                                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                                                    <input
                                                        type="checkbox"
                                                        checked={editForm.data.is_anonymous}
                                                        onChange={(e) =>
                                                            editForm.setData('is_anonymous', e.target.checked)
                                                        }
                                                        className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                                                    />
                                                    Submit anonymously
                                                </label>

                                                <div className="flex flex-wrap gap-3">
                                                    <button
                                                        type="submit"
                                                        disabled={editForm.processing || !editForm.data.target}
                                                        className={primaryButton}
                                                    >
                                                        {editForm.processing ? 'Saving...' : 'Save Changes'}
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={cancelEditing}
                                                        className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                                                    >
                                                        Cancel
                                                    </button>
                                                </div>
                                            </form>
                                        ) : (
                                            <>
                                                <div className="p-6 sm:p-7">
                                                    <div className="flex flex-wrap items-start justify-between gap-4">
                                                        <div className="flex items-start gap-3">
                                                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-100 to-violet-100 text-lg font-bold text-indigo-700">
                                                                {(isAdmin
                                                                    ? feedback.user?.name ?? 'S'
                                                                    : feedback.is_anonymous
                                                                        ? 'A'
                                                                        : feedback.user?.name ?? 'S'
                                                                ).charAt(0).toUpperCase()}
                                                            </div>

                                                            <div>
                                                                <h3 className="font-bold text-slate-800">
                                                                    {isAdmin
                                                                        ? feedback.user?.name ?? 'Student'
                                                                        : feedback.is_anonymous
                                                                            ? 'Anonymous Student'
                                                                            : feedback.user?.name ?? 'Student'}
                                                                </h3>

                                                                <p className="mt-1 text-sm text-slate-500">
                                                                    {feedback.category} · {feedback.target}
                                                                </p>

                                                                <p className="mt-1 text-xs text-slate-400">
                                                                    {new Date(feedback.created_at).toLocaleDateString()}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <div className="rounded-xl bg-amber-50 px-4 py-2 text-right">
                                                            <p className="text-lg tracking-widest text-amber-500">
                                                                {'★'.repeat(feedback.rating)}
                                                                {'☆'.repeat(5 - feedback.rating)}
                                                            </p>
                                                            <p className="mt-1 text-xs font-semibold text-amber-700">
                                                                {feedback.rating} / 5
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <div className="mt-6 rounded-xl bg-slate-50 p-5">
                                                        <p className="whitespace-pre-wrap text-sm leading-7 text-slate-700">
                                                            {feedback.comment}
                                                        </p>
                                                    </div>

                                                    {!isAdmin && (
                                                        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
                                                            {feedback.user_id === currentUserId ? (
                                                                <>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => startEditing(feedback)}
                                                                        className="rounded-lg bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
                                                                    >
                                                                        ✏️ Edit
                                                                    </button>

                                                                    <button
                                                                        type="button"
                                                                        onClick={() => deleteFeedback(feedback.id)}
                                                                        className="rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-100"
                                                                    >
                                                                        🗑 Delete
                                                                    </button>
                                                                </>
                                                            ) : (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setReportingId(
                                                                            reportingId === feedback.id
                                                                                ? null
                                                                                : feedback.id
                                                                        );
                                                                        reportForm.reset();
                                                                    }}
                                                                    className="rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-100"
                                                                >
                                                                    ⚑ Report Abuse / Spam
                                                                </button>
                                                            )}
                                                        </div>
                                                    )}

                                                    {!isAdmin && reportingId === feedback.id && (
                                                        <form
                                                            onSubmit={(e) => submitReport(e, feedback.id)}
                                                            className="mt-5 space-y-4 rounded-xl border border-red-100 bg-red-50/50 p-5"
                                                        >
                                                            <div>
                                                                <h3 className="font-bold text-slate-800">
                                                                    Report this feedback
                                                                </h3>
                                                                <p className="mt-1 text-sm text-slate-500">
                                                                    Select a reason for reporting this feedback.
                                                                </p>
                                                            </div>

                                                            <div>
                                                                <label className={labelClass}>Reason</label>
                                                                <select
                                                                    value={reportForm.data.reason}
                                                                    onChange={(e) =>
                                                                        reportForm.setData('reason', e.target.value)
                                                                    }
                                                                    className={inputClass}
                                                                >
                                                                    <option value="Abuse">Abuse</option>
                                                                    <option value="Spam">Spam</option>
                                                                    <option value="Inappropriate Content">
                                                                        Inappropriate Content
                                                                    </option>
                                                                </select>
                                                                {reportForm.errors.reason && (
                                                                    <p className="mt-1 text-sm text-red-600">
                                                                        {reportForm.errors.reason}
                                                                    </p>
                                                                )}
                                                            </div>

                                                            <div>
                                                                <label className={labelClass}>
                                                                    Additional Details (Optional)
                                                                </label>
                                                                <textarea
                                                                    value={reportForm.data.details}
                                                                    onChange={(e) =>
                                                                        reportForm.setData('details', e.target.value)
                                                                    }
                                                                    rows={3}
                                                                    className={inputClass}
                                                                    placeholder="Explain why you are reporting..."
                                                                />
                                                                {reportForm.errors.details && (
                                                                    <p className="mt-1 text-sm text-red-600">
                                                                        {reportForm.errors.details}
                                                                    </p>
                                                                )}
                                                            </div>

                                                            <button
                                                                type="submit"
                                                                disabled={reportForm.processing}
                                                                className="rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
                                                            >
                                                                {reportForm.processing
                                                                    ? 'Submitting...'
                                                                    : 'Submit Report'}
                                                            </button>
                                                        </form>
                                                    )}
                                                </div>
                                            </>
                                        )}
                                    </article>
                                ))}
                            </div>
                        )}
                    </section>

                    {/* Footer */}
                    <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 px-6 py-5 text-center">
                        <p className="text-sm font-semibold text-indigo-800">
                            Your Voice Matters ✦
                        </p>
                        <p className="mt-1 text-xs text-indigo-600">
                            Thank you for helping build a better campus community.
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}
