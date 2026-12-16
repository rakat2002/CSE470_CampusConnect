import { Head, Link, router, useForm } from '@inertiajs/react';
import { MessageSquare, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { CourseBadge, formatDate, HiddenBadge, HubError, HubHeader, QuestionStatusBadge } from '@/components/resource-hub-ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Question {
    id: number;
    title: string;
    course_code: string;
    topic: string | null;
    status: string;
    is_hidden: boolean;
    replies_count: number;
    created_at: string;
    owner_name: string | null;
    is_mine: boolean;
}

interface Props {
    questions: Question[];
    filters: { search: string; status: string };
    isAdmin: boolean;
    reportCount: number;
}

const selectClass = 'h-9 rounded-md border border-input bg-background px-3 text-sm shadow-xs';

export default function Questions({ questions, filters, isAdmin, reportCount }: Props) {
    const [search, setSearch] = useState(filters.search);
    const [showForm, setShowForm] = useState(false);

    function applyFilters(changes: Partial<Props['filters']>) {
        const next = { ...filters, search, ...changes };
        const query = Object.fromEntries(Object.entries(next).filter(([, value]) => value));

        router.get('/questions', query, { preserveState: true, preserveScroll: true, replace: true });
    }

    function submitSearch(event: FormEvent) {
        event.preventDefault();
        applyFilters({});
    }

    return (
        <>
            <Head title="Q&A Help" />

            <div className="flex flex-col gap-6 p-6">
                <HubHeader active="questions" isAdmin={isAdmin} reportCount={reportCount} />
                <HubError />

                {/* ===== Filters ===== */}
                <div className="flex flex-wrap items-end gap-3 border-b pb-5">
                    <div className="grid gap-1">
                        <Label htmlFor="status">Status</Label>
                        <select id="status" className={selectClass} value={filters.status} onChange={(e) => applyFilters({ status: e.target.value })}>
                            <option value="">All questions</option>
                            <option value="open">Open (needs an answer)</option>
                            <option value="answered">Answered</option>
                        </select>
                    </div>
                    <form onSubmit={submitSearch} className="flex gap-2">
                        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Title, course code, topic or text..." className="w-64" />
                        <Button type="submit" variant="outline">
                            <Search /> Search
                        </Button>
                    </form>

                    <div className="ml-auto flex items-center gap-4">
                        <span className="text-sm text-muted-foreground">Showing {questions.length} questions</span>
                        {!showForm && (
                            <Button onClick={() => setShowForm(true)} className="bg-brand text-brand-foreground hover:bg-brand/90">
                                <Plus /> Ask a question
                            </Button>
                        )}
                    </div>
                </div>

                {showForm && <AskForm onDone={() => setShowForm(false)} />}

                {/* ===== Question list ===== */}
                {questions.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">No questions match your search.</p>
                ) : (
                    <div className="grid gap-3">
                        {questions.map((question) => (
                            <Link
                                key={question.id}
                                href={`/questions/${question.id}`}
                                className={`flex flex-wrap items-center gap-4 rounded-xl border bg-card p-4 shadow-sm transition-shadow hover:shadow-md ${question.is_hidden ? 'border-destructive' : ''}`}
                            >
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <CourseBadge code={question.course_code} />
                                        <QuestionStatusBadge status={question.status} />
                                        {question.is_hidden && <HiddenBadge />}
                                    </div>
                                    <h2 className="mt-1.5 font-semibold">{question.title}</h2>
                                    <p className="text-sm text-muted-foreground">
                                        {question.topic && `${question.topic} · `}asked by {question.is_mine ? 'you' : question.owner_name} · {formatDate(question.created_at)}
                                    </p>
                                </div>
                                <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                                    <MessageSquare className="size-4 text-brand" />
                                    {question.replies_count} {question.replies_count === 1 ? 'reply' : 'replies'}
                                </span>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}

function AskForm({ onDone }: { onDone: () => void }) {
    const form = useForm({ title: '', details: '', course_code: '', topic: '' });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post('/questions');
    }

    const error = (field: keyof typeof form.data) => form.errors[field] && <p className="text-sm text-destructive">{form.errors[field]}</p>;

    return (
        <section className="rounded-xl border bg-card p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold">Ask a question</h2>

            <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
                <div className="grid gap-1 md:col-span-2">
                    <Label htmlFor="question-title">Question</Label>
                    <Input id="question-title" value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} placeholder="e.g. How do I show composition in a class diagram?" />
                    {error('title')}
                </div>
                <div className="grid gap-1 md:col-span-2">
                    <Label htmlFor="question-details">Details</Label>
                    <textarea
                        id="question-details"
                        rows={4}
                        value={form.data.details}
                        onChange={(e) => form.setData('details', e.target.value)}
                        placeholder="Explain what you tried and where you are stuck"
                        className="rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs"
                    />
                    {error('details')}
                </div>
                <div className="grid gap-1">
                    <Label htmlFor="question-course">Course code</Label>
                    <Input id="question-course" value={form.data.course_code} onChange={(e) => form.setData('course_code', e.target.value)} placeholder="e.g. CSE470" />
                    {error('course_code')}
                </div>
                <div className="grid gap-1">
                    <Label htmlFor="question-topic">Topic (optional)</Label>
                    <Input id="question-topic" value={form.data.topic} onChange={(e) => form.setData('topic', e.target.value)} placeholder="e.g. UML" />
                    {error('topic')}
                </div>
                <div className="flex gap-2 md:col-span-2">
                    <Button type="submit" disabled={form.processing} className="bg-brand text-brand-foreground hover:bg-brand/90">
                        {form.processing ? 'Posting...' : 'Post question'}
                    </Button>
                    <Button type="button" variant="outline" onClick={onDone}>
                        Cancel
                    </Button>
                </div>
            </form>
        </section>
    );
}

Questions.layout = {
    breadcrumbs: [{ title: 'Q&A Help', href: '/questions' }],
};
