
import { Head, router } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
    BookOpen,
    CalendarDays,
    Check,
    Clock3,
    GraduationCap,
    MessageCircle,
    Pencil,
    Plus,
    Search,
    Send,
    Trash2,
    Users,
    X,
} from 'lucide-react';

type StudentUser = {
    id: number;
    name: string;
    student_id?: string | null;
    department?: string | null;
    profile_picture?: string | null;
};

type StudyBuddyPost = {
    id: number;
    user_id: number;
    title: string;
    course: string;
    description: string;
    partner_type: 'one_to_one' | 'group';
    study_preference: 'online' | 'in_person' | 'flexible';
    availability: string | null;
    partners_needed: number;
    status: 'pending' | 'approved' | 'rejected';
    rejection_reason: string | null;
    created_at: string;
    user?: StudentUser;
};

type BuddyRequest = {
    id: number;
    study_buddy_post_id: number | null;
    sender_id: number;
    receiver_id: number;
    status: 'pending' | 'accepted' | 'rejected';
    message: string | null;
    created_at: string;
    post?: {
        id: number;
        user_id: number;
        title: string;
        course: string;
    } | null;
    sender: StudentUser;
    receiver: StudentUser;
};

type BuddyConnection = {
    id: number;
    user_one_id: number;
    user_two_id: number;
    userOne: StudentUser;
    userTwo: StudentUser;
    created_at: string;
};

type Props = {
    posts: StudyBuddyPost[];
    myPosts: StudyBuddyPost[];
    requests: BuddyRequest[];
    connections: BuddyConnection[];
    currentUserId: number;
};

type Tab = 'discover' | 'my-posts' | 'requests' | 'connections';

type PostForm = {
    title: string;
    course: string;
    description: string;
    partner_type: 'one_to_one' | 'group';
    study_preference: 'online' | 'in_person' | 'flexible';
    availability: string;
    partners_needed: number;
};

const emptyForm: PostForm = {
    title: '',
    course: '',
    description: '',
    partner_type: 'one_to_one',
    study_preference: 'flexible',
    availability: '',
    partners_needed: 1,
};

const tabs: { id: Tab; label: string; icon: typeof Search }[] = [
    { id: 'discover', label: 'Discover', icon: Search },
    { id: 'my-posts', label: 'My Posts', icon: BookOpen },
    { id: 'requests', label: 'Requests', icon: Send },
    { id: 'connections', label: 'Connections', icon: Users },
];

function formatDate(value?: string) {
    if (!value) return '';
    return new Date(value).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

function preferenceLabel(value: StudyBuddyPost['study_preference']) {
    if (value === 'online') return 'Online';
    if (value === 'in_person') return 'In person';
    return 'Flexible';
}

function partnerLabel(value: StudyBuddyPost['partner_type']) {
    return value === 'group' ? 'Group study' : 'One-to-one';
}

function StatusBadge({ status }: { status: string }) {
    const styles: Record<string, string> = {
        pending: 'bg-amber-50 text-amber-700 ring-amber-200',
        approved: 'bg-green-50 text-green-700 ring-green-200',
        rejected: 'bg-red-50 text-red-700 ring-red-200',
        accepted: 'bg-green-50 text-green-700 ring-green-200',
    };

    return (
        <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${
                styles[status] ?? 'bg-gray-50 text-gray-600 ring-gray-200'
            }`}
        >
            {status}
        </span>
    );
}

function StudentIdentity({ student }: { student?: StudentUser }) {
    if (!student) return null;

    return (
        <div className="flex min-w-0 items-center gap-3">
            {student.profile_picture ? (
                <img
                    src={student.profile_picture}
                    alt={student.name}
                    className="h-10 w-10 rounded-full object-cover"
                />
            ) : (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                    {student.name?.charAt(0)?.toUpperCase() ?? 'S'}
                </div>
            )}
            <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-gray-900">
                    {student.name}
                </p>
                <p className="truncate text-xs text-gray-500">
                    {[student.student_id, student.department]
                        .filter(Boolean)
                        .join(' · ') || 'BRAC University student'}
                </p>
            </div>
        </div>
    );
}

function EmptyState({
    icon: Icon,
    title,
    description,
    action,
}: {
    icon: typeof Search;
    title: string;
    description: string;
    action?: React.ReactNode;
}) {
    return (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                <Icon size={25} />
            </div>
            <h3 className="mt-4 text-lg font-semibold text-gray-900">{title}</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
                {description}
            </p>
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}

export default function StudyBuddyIndex({
    posts,
    myPosts,
    requests,
    connections,
    currentUserId,
}: Props) {
    const [activeTab, setActiveTab] = useState<Tab>('discover');
    const [search, setSearch] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editingPost, setEditingPost] = useState<number | null>(null);
    const [form, setForm] = useState<PostForm>(emptyForm);
    const [processing, setProcessing] = useState(false);

    const incomingRequests = requests.filter(
        (request) =>
            request.receiver_id === currentUserId &&
            request.status === 'pending',
    );

    const outgoingRequests = requests.filter(
        (request) =>
            request.sender_id === currentUserId &&
            request.status === 'pending',
    );

    const filteredPosts = useMemo(() => {
        const term = search.trim().toLowerCase();
        if (!term) return posts;

        return posts.filter((post) =>
            [
                post.title,
                post.course,
                post.description,
                post.user?.name,
                post.user?.department,
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase()
                .includes(term),
        );
    }, [posts, search]);

    function openCreateForm() {
        setEditingPost(null);
        setForm(emptyForm);
        setShowForm(true);
    }

    function openEditForm(post: StudyBuddyPost) {
        setEditingPost(post.id);
        setForm({
            title: post.title,
            course: post.course,
            description: post.description,
            partner_type: post.partner_type,
            study_preference: post.study_preference,
            availability: post.availability ?? '',
            partners_needed: post.partners_needed,
        });
        setShowForm(true);
    }

    function closeForm() {
        setShowForm(false);
        setEditingPost(null);
        setForm(emptyForm);
    }

    function updateField<K extends keyof PostForm>(
        key: K,
        value: PostForm[K],
    ) {
        setForm((previous) => ({ ...previous, [key]: value }));
    }

    function submitPost(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setProcessing(true);

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                closeForm();
                setProcessing(false);
            },
            onError: () => setProcessing(false),
            onFinish: () => setProcessing(false),
        };

        if (editingPost) {
            router.put(`/study-buddy/posts/${editingPost}`, form, options);
        } else {
            router.post('/study-buddy/posts', form, options);
        }
    }

    function sendBuddyRequest(post: StudyBuddyPost) {
        if (
            !window.confirm(
                `Send a Study Buddy request to ${post.user?.name ?? 'this student'}?`,
            )
        ) {
            return;
        }

        router.post(
            `/study-buddy/posts/${post.id}/requests`,
            { message: '' },
            { preserveScroll: true },
        );
    }

    function changeRequestStatus(
        requestId: number,
        status: 'accepted' | 'rejected',
    ) {
        router.patch(
            `/study-buddy/requests/${requestId}`,
            { status },
            { preserveScroll: true },
        );
    }

    function cancelRequest(requestId: number) {
        if (!window.confirm('Cancel this Study Buddy request?')) return;

        router.delete(`/study-buddy/requests/${requestId}`, {
            preserveScroll: true,
        });
    }

    function deletePost(postId: number) {
        if (
            !window.confirm(
                'Are you sure you want to delete this Study Buddy post?',
            )
        ) {
            return;
        }

        router.delete(`/study-buddy/posts/${postId}`, {
            preserveScroll: true,
        });
    }

    function getConnectionPartner(connection: BuddyConnection) {
        return connection.user_one_id === currentUserId
            ? connection.userTwo
            : connection.userOne;
    }

    return (
        <>
            <Head title="Study Buddy Finder" />

            <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-7xl">
                    {/* Page heading */}
                    <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                        <div>
                            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-blue-600">
                                <GraduationCap size={18} />
                                CampusConnect
                            </div>
                            <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                                Study Buddy Finder
                            </h1>
                            <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500 sm:text-base">
                                Find classmates, form study groups, and learn
                                better together.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={openCreateForm}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                        >
                            <Plus size={18} />
                            Create a Study Post
                        </button>
                    </div>

                    {/* Summary cards */}
                    <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-500">
                                        Discover posts
                                    </p>
                                    <p className="mt-1 text-2xl font-bold text-gray-900">
                                        {posts.length}
                                    </p>
                                </div>
                                <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                                    <BookOpen size={22} />
                                </div>
                            </div>
                        </div>

                        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-500">
                                        My study posts
                                    </p>
                                    <p className="mt-1 text-2xl font-bold text-gray-900">
                                        {myPosts.length}
                                    </p>
                                </div>
                                <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                                    <GraduationCap size={22} />
                                </div>
                            </div>
                        </div>

                        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-500">
                                        Pending requests
                                    </p>
                                    <p className="mt-1 text-2xl font-bold text-gray-900">
                                        {incomingRequests.length +
                                            outgoingRequests.length}
                                    </p>
                                </div>
                                <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                                    <Clock3 size={22} />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Tabs */}
                    <div className="mb-6 overflow-x-auto rounded-2xl border border-gray-100 bg-white p-2 shadow-sm">
                        <div className="flex min-w-max gap-1">
                            {tabs.map((tab) => {
                                const Icon = tab.icon;
                                const active = activeTab === tab.id;

                                return (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => setActiveTab(tab.id)}
                                        className={`inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                                            active
                                                ? 'bg-blue-600 text-white shadow-sm'
                                                : 'text-gray-600 hover:bg-blue-50 hover:text-blue-700'
                                        }`}
                                    >
                                        <Icon size={17} />
                                        {tab.label}
                                        {tab.id === 'requests' &&
                                            incomingRequests.length > 0 && (
                                                <span
                                                    className={`rounded-full px-2 py-0.5 text-xs ${
                                                        active
                                                            ? 'bg-white/20 text-white'
                                                            : 'bg-blue-100 text-blue-700'
                                                    }`}
                                                >
                                                    {incomingRequests.length}
                                                </span>
                                            )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Discover */}
                    {activeTab === 'discover' && (
                        <section>
                            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <h2 className="text-xl font-bold text-gray-900">
                                        Find your study partner
                                    </h2>
                                    <p className="mt-1 text-sm text-gray-500">
                                        Browse posts approved by the admin.
                                    </p>
                                </div>

                                <div className="relative w-full sm:max-w-xs">
                                    <Search
                                        size={18}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                    />
                                    <input
                                        value={search}
                                        onChange={(event) =>
                                            setSearch(event.target.value)
                                        }
                                        placeholder="Search course or topic..."
                                        className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                                    />
                                </div>
                            </div>

                            {filteredPosts.length === 0 ? (
                                <EmptyState
                                    icon={Search}
                                    title={
                                        search
                                            ? 'No matching posts found'
                                            : 'No study posts available yet'
                                    }
                                    description={
                                        search
                                            ? 'Try searching with another course name or keyword.'
                                            : 'Approved Study Buddy posts from other students will appear here. You can also create your own post.'
                                    }
                                    action={
                                        !search ? (
                                            <button
                                                type="button"
                                                onClick={openCreateForm}
                                                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                                            >
                                                Create a study post
                                            </button>
                                        ) : undefined
                                    }
                                />
                            ) : (
                                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                                    {filteredPosts.map((post) => (
                                        <article
                                            key={post.id}
                                            className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-6"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <span className="inline-flex rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
                                                        {post.course}
                                                    </span>
                                                    <h3 className="mt-3 text-lg font-bold text-gray-900">
                                                        {post.title}
                                                    </h3>
                                                </div>
                                                <span className="shrink-0 rounded-lg bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-600">
                                                    {partnerLabel(
                                                        post.partner_type,
                                                    )}
                                                </span>
                                            </div>

                                            <p className="mt-3 whitespace-pre-line text-sm leading-6 text-gray-600">
                                                {post.description}
                                            </p>

                                            <div className="mt-4 flex flex-wrap gap-2">
                                                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-gray-600">
                                                    <Users size={14} />
                                                    {post.partners_needed}{' '}
                                                    {post.partners_needed === 1
                                                        ? 'partner'
                                                        : 'partners'}{' '}
                                                    needed
                                                </span>
                                                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-gray-600">
                                                    <BookOpen size={14} />
                                                    {preferenceLabel(
                                                        post.study_preference,
                                                    )}
                                                </span>
                                                {post.availability && (
                                                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-gray-600">
                                                        <CalendarDays
                                                            size={14}
                                                        />
                                                        {post.availability}
                                                    </span>
                                                )}
                                            </div>

                                            <div className="mt-5 flex flex-col gap-4 border-t border-gray-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                                                <StudentIdentity
                                                    student={post.user}
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        sendBuddyRequest(post)
                                                    }
                                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                                                >
                                                    <Send size={15} />
                                                    Send Request
                                                </button>
                                            </div>
                                        </article>
                                    ))}
                                </div>
                            )}
                        </section>
                    )}

                    {/* My Posts */}
                    {activeTab === 'my-posts' && (
                        <section>
                            <div className="mb-5 flex items-center justify-between gap-3">
                                <div>
                                    <h2 className="text-xl font-bold text-gray-900">
                                        My Study Posts
                                    </h2>
                                    <p className="mt-1 text-sm text-gray-500">
                                        Create and manage your study partner
                                        posts.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={openCreateForm}
                                    className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                                >
                                    <Plus size={17} />
                                    <span className="hidden sm:inline">
                                        New Post
                                    </span>
                                </button>
                            </div>

                            {myPosts.length === 0 ? (
                                <EmptyState
                                    icon={BookOpen}
                                    title="You haven't created a post"
                                    description="Create a study post to let other students know which course you want to study together."
                                    action={
                                        <button
                                            type="button"
                                            onClick={openCreateForm}
                                            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                                        >
                                            Create your first post
                                        </button>
                                    }
                                />
                            ) : (
                                <div className="space-y-4">
                                    {myPosts.map((post) => (
                                        <article
                                            key={post.id}
                                            className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6"
                                        >
                                            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
                                                            {post.course}
                                                        </span>
                                                        <StatusBadge
                                                            status={post.status}
                                                        />
                                                    </div>
                                                    <h3 className="mt-3 text-lg font-bold text-gray-900">
                                                        {post.title}
                                                    </h3>
                                                    <p className="mt-2 whitespace-pre-line text-sm leading-6 text-gray-600">
                                                        {post.description}
                                                    </p>
                                                    <div className="mt-3 flex flex-wrap gap-2 text-xs text-gray-500">
                                                        <span>
                                                            {partnerLabel(
                                                                post.partner_type,
                                                            )}
                                                        </span>
                                                        <span>·</span>
                                                        <span>
                                                            {preferenceLabel(
                                                                post.study_preference,
                                                            )}
                                                        </span>
                                                        <span>·</span>
                                                        <span>
                                                            {post.partners_needed}{' '}
                                                            partner(s) needed
                                                        </span>
                                                    </div>

                                                    {post.availability && (
                                                        <p className="mt-2 text-xs text-gray-500">
                                                            Availability:{' '}
                                                            {post.availability}
                                                        </p>
                                                    )}

                                                    {post.status ===
                                                        'pending' && (
                                                        <p className="mt-3 text-sm text-amber-700">
                                                            Your post is waiting
                                                            for admin approval.
                                                        </p>
                                                    )}

                                                    {post.status ===
                                                        'rejected' && (
                                                        <div className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                                                            <strong>
                                                                Post rejected.
                                                            </strong>
                                                            {post.rejection_reason && (
                                                                <p className="mt-1">
                                                                    Reason:{' '}
                                                                    {post.rejection_reason}
                                                                </p>
                                                            )}
                                                            <p className="mt-1">
                                                                You can edit and
                                                                resubmit this
                                                                post for review.
                                                            </p>
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="flex shrink-0 gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            openEditForm(post)
                                                        }
                                                        className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                                                    >
                                                        <Pencil size={15} />
                                                        Edit
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            deletePost(post.id)
                                                        }
                                                        className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                                                    >
                                                        <Trash2 size={15} />
                                                        <span className="hidden sm:inline">
                                                            Delete
                                                        </span>
                                                    </button>
                                                </div>
                                            </div>
                                        </article>
                                    ))}
                                </div>
                            )}
                        </section>
                    )}

                    {/* Requests */}
                    {activeTab === 'requests' && (
                        <section>
                            <div className="mb-6">
                                <h2 className="text-xl font-bold text-gray-900">
                                    Study Buddy Requests
                                </h2>
                                <p className="mt-1 text-sm text-gray-500">
                                    Review requests you received and track
                                    requests you sent.
                                </p>
                            </div>

                            <div className="mb-8">
                                <h3 className="mb-4 flex items-center gap-2 font-bold text-gray-900">
                                    Incoming Requests
                                    <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-700">
                                        {incomingRequests.length}
                                    </span>
                                </h3>

                                {incomingRequests.length === 0 ? (
                                    <div className="rounded-2xl border border-gray-100 bg-white p-6 text-center text-sm text-gray-500">
                                        You don't have any pending incoming
                                        requests.
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                                        {incomingRequests.map((request) => (
                                            <article
                                                key={request.id}
                                                className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
                                            >
                                                <StudentIdentity
                                                    student={request.sender}
                                                />
                                                <div className="mt-4 rounded-xl bg-blue-50 p-3">
                                                    <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                                                        Request for your post
                                                    </p>
                                                    <p className="mt-1 text-sm font-semibold text-gray-900">
                                                        {request.post?.title ??
                                                            'Study Buddy post'}
                                                    </p>
                                                    {request.post?.course && (
                                                        <p className="mt-1 text-xs text-gray-600">
                                                            {request.post.course}
                                                        </p>
                                                    )}
                                                </div>

                                                {request.message && (
                                                    <p className="mt-3 rounded-xl bg-gray-50 p-3 text-sm text-gray-600">
                                                        “{request.message}”
                                                    </p>
                                                )}

                                                <p className="mt-3 text-xs text-gray-400">
                                                    Received{' '}
                                                    {formatDate(
                                                        request.created_at,
                                                    )}
                                                </p>

                                                <div className="mt-4 flex gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            changeRequestStatus(
                                                                request.id,
                                                                'accepted',
                                                            )
                                                        }
                                                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                                                    >
                                                        <Check size={16} />
                                                        Accept
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            changeRequestStatus(
                                                                request.id,
                                                                'rejected',
                                                            )
                                                        }
                                                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                                                    >
                                                        <X size={16} />
                                                        Reject
                                                    </button>
                                                </div>
                                            </article>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div>
                                <h3 className="mb-4 flex items-center gap-2 font-bold text-gray-900">
                                    Sent Requests
                                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                                        {outgoingRequests.length}
                                    </span>
                                </h3>

                                {outgoingRequests.length === 0 ? (
                                    <div className="rounded-2xl border border-gray-100 bg-white p-6 text-center text-sm text-gray-500">
                                        You haven't sent any pending requests.
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {outgoingRequests.map((request) => (
                                            <div
                                                key={request.id}
                                                className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-100 bg-white p-5 sm:flex-row sm:items-center"
                                            >
                                                <div className="min-w-0">
                                                    <StudentIdentity
                                                        student={
                                                            request.receiver
                                                        }
                                                    />
                                                    <p className="mt-2 text-sm text-gray-600">
                                                        Post:{' '}
                                                        <strong>
                                                            {request.post
                                                                ?.title ??
                                                                'Study Buddy post'}
                                                        </strong>
                                                    </p>
                                                    <p className="mt-1 text-xs text-gray-400">
                                                        Sent{' '}
                                                        {formatDate(
                                                            request.created_at,
                                                        )}
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        cancelRequest(
                                                            request.id,
                                                        )
                                                    }
                                                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50"
                                                >
                                                    <X size={15} />
                                                    Cancel Request
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="mt-8">
                                <h3 className="mb-4 font-bold text-gray-900">
                                    Request History
                                </h3>
                                {requests.filter(
                                    (request) => request.status !== 'pending',
                                ).length === 0 ? (
                                    <div className="rounded-2xl border border-gray-100 bg-white p-6 text-center text-sm text-gray-500">
                                        Your processed requests will appear
                                        here.
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {requests
                                            .filter(
                                                (request) =>
                                                    request.status !==
                                                    'pending',
                                            )
                                            .map((request) => {
                                                const isIncoming =
                                                    request.receiver_id ===
                                                    currentUserId;
                                                const otherStudent =
                                                    isIncoming
                                                        ? request.sender
                                                        : request.receiver;

                                                return (
                                                    <div
                                                        key={request.id}
                                                        className="flex flex-col justify-between gap-3 rounded-2xl border border-gray-100 bg-white p-4 sm:flex-row sm:items-center"
                                                    >
                                                        <div>
                                                            <StudentIdentity
                                                                student={
                                                                    otherStudent
                                                                }
                                                            />
                                                            <p className="mt-2 text-xs text-gray-500">
                                                                {isIncoming
                                                                    ? 'They requested to join your post'
                                                                    : 'You requested to join their post'}
                                                                {request.post
                                                                    ?.title
                                                                    ? ` · ${request.post.title}`
                                                                    : ''}
                                                            </p>
                                                        </div>
                                                        <StatusBadge
                                                            status={
                                                                request.status
                                                            }
                                                        />
                                                    </div>
                                                );
                                            })}
                                    </div>
                                )}
                            </div>
                        </section>
                    )}

                    {/* Connections */}
                    {activeTab === 'connections' && (
                        <section>
                            <div className="mb-5">
                                <h2 className="text-xl font-bold text-gray-900">
                                    My Study Connections
                                </h2>
                                <p className="mt-1 text-sm text-gray-500">
                                    Students whose Study Buddy requests you
                                    accepted. Open a private chat to plan your
                                    study sessions.
                                </p>
                            </div>

                            {connections.length === 0 ? (
                                <EmptyState
                                    icon={Users}
                                    title="No study connections yet"
                                    description="When you accept a Study Buddy request, your connection will appear here."
                                    action={
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setActiveTab('discover')
                                            }
                                            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                                        >
                                            Discover students
                                        </button>
                                    }
                                />
                            ) : (
                                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                                    {connections.map((connection) => {
                                        const partner =
                                            getConnectionPartner(connection);

                                        return (
                                            <article
                                                key={connection.id}
                                                className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
                                            >
                                                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                                                    <div>
                                                        <StudentIdentity
                                                            student={partner}
                                                        />
                                                        <p className="mt-3 text-xs text-gray-400">
                                                            Connected{' '}
                                                            {formatDate(
                                                                connection.created_at,
                                                            )}
                                                        </p>
                                                    </div>
                                                    <a
                                                        href={`/study-buddy/chat/${connection.id}`}
                                                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                                                    >
                                                        <MessageCircle
                                                            size={17}
                                                        />
                                                        Open Chat
                                                    </a>
                                                </div>
                                            </article>
                                        );
                                    })}
                                </div>
                            )}
                        </section>
                    )}
                </div>
            </div>

            {/* Create / Edit Post Modal */}
            {showForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
                    <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
                        <div className="flex items-start justify-between border-b border-gray-100 px-6 py-5">
                            <div>
                                <h2 className="text-xl font-bold text-gray-900">
                                    {editingPost
                                        ? 'Edit Study Post'
                                        : 'Create a Study Post'}
                                </h2>
                                <p className="mt-1 text-sm text-gray-500">
                                    Tell other students what you want to study.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={closeForm}
                                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={submitPost}>
                            <div className="max-h-[65vh] space-y-5 overflow-y-auto px-6 py-5">
                                <div>
                                    <label className="mb-2 block text-sm font-semibold text-gray-700">
                                        Post title *
                                    </label>
                                    <input
                                        required
                                        maxLength={150}
                                        value={form.title}
                                        onChange={(event) =>
                                            updateField(
                                                'title',
                                                event.target.value,
                                            )
                                        }
                                        placeholder="e.g. Looking for CSE470 project study partners"
                                        className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                                    />
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-semibold text-gray-700">
                                        Course / Subject *
                                    </label>
                                    <input
                                        required
                                        maxLength={80}
                                        value={form.course}
                                        onChange={(event) =>
                                            updateField(
                                                'course',
                                                event.target.value,
                                            )
                                        }
                                        placeholder="e.g. CSE470, Data Structures, Mathematics"
                                        className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                                    />
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-semibold text-gray-700">
                                        Description *
                                    </label>
                                    <textarea
                                        required
                                        maxLength={2000}
                                        rows={4}
                                        value={form.description}
                                        onChange={(event) =>
                                            updateField(
                                                'description',
                                                event.target.value,
                                            )
                                        }
                                        placeholder="Describe what you want to study, your goals, and what kind of partner you are looking for..."
                                        className="w-full resize-y rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                                    />
                                </div>

                                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                                    <div>
                                        <label className="mb-2 block text-sm font-semibold text-gray-700">
                                            Partner type *
                                        </label>
                                        <select
                                            value={form.partner_type}
                                            onChange={(event) =>
                                                updateField(
                                                    'partner_type',
                                                    event.target
                                                        .value as PostForm['partner_type'],
                                                )
                                            }
                                            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                                        >
                                            <option value="one_to_one">
                                                One-to-one
                                            </option>
                                            <option value="group">
                                                Group study
                                            </option>
                                        </select>
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-sm font-semibold text-gray-700">
                                            Study preference *
                                        </label>
                                        <select
                                            value={form.study_preference}
                                            onChange={(event) =>
                                                updateField(
                                                    'study_preference',
                                                    event.target
                                                        .value as PostForm['study_preference'],
                                                )
                                            }
                                            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                                        >
                                            <option value="flexible">
                                                Flexible
                                            </option>
                                            <option value="online">
                                                Online
                                            </option>
                                            <option value="in_person">
                                                In person
                                            </option>
                                        </select>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                                    <div>
                                        <label className="mb-2 block text-sm font-semibold text-gray-700">
                                            Number of partners *
                                        </label>
                                        <input
                                            required
                                            type="number"
                                            min={1}
                                            max={10}
                                            value={form.partners_needed}
                                            onChange={(event) =>
                                                updateField(
                                                    'partners_needed',
                                                    Number(event.target.value),
                                                )
                                            }
                                            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-sm font-semibold text-gray-700">
                                            Availability
                                        </label>
                                        <input
                                            maxLength={150}
                                            value={form.availability}
                                            onChange={(event) =>
                                                updateField(
                                                    'availability',
                                                    event.target.value,
                                                )
                                            }
                                            placeholder="e.g. Sunday and Tuesday evenings"
                                            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                                        />
                                    </div>
                                </div>

                                {editingPost && (
                                    <div className="rounded-xl bg-amber-50 p-4 text-sm leading-6 text-amber-800">
                                        Editing this post will send it back to
                                        pending status. It will need admin
                                        approval before appearing in Discover
                                        again.
                                    </div>
                                )}

                                {!editingPost && (
                                    <div className="rounded-xl bg-blue-50 p-4 text-sm leading-6 text-blue-800">
                                        Your post will be submitted for admin
                                        approval. It will appear in Discover
                                        after it is approved.
                                    </div>
                                )}
                            </div>

                            <div className="flex flex-col-reverse gap-3 border-t border-gray-100 px-6 py-5 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={closeForm}
                                    className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {processing ? (
                                        'Submitting...'
                                    ) : (
                                        <>
                                            <Check size={17} />
                                            {editingPost
                                                ? 'Save Changes'
                                                : 'Submit for Approval'}
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}
