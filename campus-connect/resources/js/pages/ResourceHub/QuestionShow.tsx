import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, Flag } from 'lucide-react';
import type { FormEvent } from 'react';
import { CourseBadge, formatDate, HiddenBadge, HubError, HubHeader, QuestionStatusBadge, reportContent } from '@/components/resource-hub-ui';
import { Button } from '@/components/ui/button';

interface Reply {
    id: number;
    content: string;
    is_accepted: boolean;
    is_hidden: boolean;
    created_at: string;
    author_name: string | null;
    author_department: string | null;
    is_mine: boolean;
    can_accept: boolean;
}

interface Props {
    question: {
        id: number;
        title: string;
        details: string;
        course_code: string;
        topic: string | null;
        status: string;
        is_hidden: boolean;
        created_at: string;
        owner_name: string | null;
        owner_department: string | null;
        is_mine: boolean;
    };
    replies: Reply[];
    isAdmin: boolean;
    reportCount: number;
}

export default function QuestionShow({ question, replies, isAdmin, reportCount }: Props) {
    const replyForm = useForm({ content: '' });

    function sendReply(event: FormEvent) {
        event.preventDefault();
        replyForm.post(`/questions/${question.id}/replies`, { preserveScroll: true, onSuccess: () => replyForm.reset() });
    }

    function accept(replyId: number) {
        if (!window.confirm('Mark this reply as the accepted answer? This cannot be changed.')) return;

        router.patch(`/replies/${replyId}/accept`, {}, { preserveScroll: true });
    }

    function toggleQuestion() {
        router.patch(`/questions/${question.id}/toggle-hidden`, {}, { preserveScroll: true });
    }

    function toggleReply(replyId: number) {
        router.patch(`/replies/${replyId}/toggle-hidden`, {}, { preserveScroll: true });
    }

    return (
        <>
            <Head title={question.title} />

            <div className="flex flex-col gap-6 p-6">
                <HubHeader active="questions" isAdmin={isAdmin} reportCount={reportCount} />
                <HubError />

                <Link href="/questions" className="flex items-center gap-1 self-start text-sm text-brand hover:underline">
                    <ArrowLeft className="size-4" /> All questions
                </Link>

                {/* ===== Question ===== */}
                <section className={`grid gap-3 rounded-xl border bg-card p-5 shadow-sm ${question.is_hidden ? 'border-destructive' : ''}`}>
                    <div className="flex flex-wrap items-center gap-2">
                        <CourseBadge code={question.course_code} />
                        <QuestionStatusBadge status={question.status} />
                        {question.is_hidden && <HiddenBadge />}
                    </div>
                    <h2 className="text-xl font-semibold">{question.title}</h2>
                    <p className="text-sm text-muted-foreground">
                        {question.topic && `${question.topic} · `}asked by {question.owner_name} ({question.owner_department}) · {formatDate(question.created_at)}
                    </p>
                    <p className="whitespace-pre-line">{question.details}</p>

                    {!question.is_mine && (
                    <div className="flex flex-wrap items-center gap-2 border-t pt-3">
                        {isAdmin &&
                            (question.is_hidden ? (
                                <Button size="sm" variant="outline" onClick={toggleQuestion}>
                                    Show question again
                                </Button>
                            ) : (
                                <Button size="sm" variant="destructive" onClick={toggleQuestion}>
                                    Hide question
                                </Button>
                            ))}
                        <button type="button" onClick={() => reportContent('question', question.id)} className="ml-auto flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive">
                            <Flag className="size-3" /> Report question
                        </button>
                    </div>
                    )}
                </section>

                {/* ===== Replies ===== */}
                <section className="grid gap-3">
                    <h3 className="text-lg font-semibold">
                        {replies.length} {replies.length === 1 ? 'reply' : 'replies'}
                    </h3>

                    {replies.length === 0 && <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">No replies yet. Be the first to help.</p>}

                    {replies.map((reply) => (
                        <article
                            key={reply.id}
                            className={`grid gap-2 rounded-xl border bg-card p-4 shadow-sm ${reply.is_accepted ? 'border-2 border-gold' : ''} ${reply.is_hidden ? 'border-destructive' : ''}`}
                        >
                            {(reply.is_accepted || reply.is_hidden) && (
                                <div className="flex flex-wrap gap-2">
                                    {reply.is_accepted && (
                                        <span className="flex items-center gap-1 rounded-full bg-gold px-2.5 py-0.5 text-xs font-semibold text-gold-foreground">
                                            <CheckCircle2 className="size-3.5" /> Accepted answer
                                        </span>
                                    )}
                                    {reply.is_hidden && <HiddenBadge />}
                                </div>
                            )}

                            <p className="whitespace-pre-line">{reply.content}</p>
                            <p className="text-xs text-muted-foreground">
                                {reply.is_mine ? 'You' : reply.author_name} ({reply.author_department}) · {formatDate(reply.created_at)}
                            </p>

                            <div className="flex flex-wrap items-center gap-2">
                                {reply.can_accept && (
                                    <Button size="sm" onClick={() => accept(reply.id)} className="bg-brand text-brand-foreground hover:bg-brand/90">
                                        <CheckCircle2 /> Accept as answer
                                    </Button>
                                )}
                                {isAdmin && !reply.is_mine &&
                                    (reply.is_hidden ? (
                                        <Button size="sm" variant="outline" onClick={() => toggleReply(reply.id)}>
                                            Show again
                                        </Button>
                                    ) : (
                                        <Button size="sm" variant="destructive" onClick={() => toggleReply(reply.id)}>
                                            Hide
                                        </Button>
                                    ))}
                                {!reply.is_mine && (
                                    <button type="button" onClick={() => reportContent('reply', reply.id)} className="ml-auto flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive">
                                        <Flag className="size-3" /> Report
                                    </button>
                                )}
                            </div>
                        </article>
                    ))}
                </section>

                {/* ===== Write a reply ===== */}
                {!question.is_hidden && (
                    <form onSubmit={sendReply} className="grid gap-3 rounded-xl border bg-card p-5 shadow-sm">
                        <h3 className="font-semibold">Your reply</h3>
                        <textarea
                            rows={4}
                            value={replyForm.data.content}
                            onChange={(e) => replyForm.setData('content', e.target.value)}
                            placeholder="Write a helpful answer..."
                            className="rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs"
                        />
                        {replyForm.errors.content && <p className="text-sm text-destructive">{replyForm.errors.content}</p>}
                        <div>
                            <Button type="submit" disabled={replyForm.processing} className="bg-brand text-brand-foreground hover:bg-brand/90">
                                {replyForm.processing ? 'Posting...' : 'Post reply'}
                            </Button>
                        </div>
                    </form>
                )}
            </div>
        </>
    );
}

QuestionShow.layout = {
    breadcrumbs: [{ title: 'Q&A Help', href: '/questions' }],
};
