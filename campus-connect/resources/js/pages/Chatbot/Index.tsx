import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    AlertCircle,
    Bot,
    FileText,
    Flag,
    Loader2,
    MessageSquare,
    PanelLeftClose,
    PanelLeftOpen,
    Plus,
    Send,
    ShieldCheck,
    Sparkles,
    ThumbsDown,
    ThumbsUp,
    Trash2,
    User as UserIcon,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface ConvItem {
    id: number;
    title: string;
    updated_at: string;
}

interface MsgItem {
    id: number;
    role: 'user' | 'assistant';
    content: string;
    source_titles: string[];
    used_fallback: boolean;
    feedback: 'helpful' | 'unhelpful' | null;
    is_reported: boolean;
    created_at: string;
}

interface ActiveConv {
    id: number;
    title: string;
    messages: MsgItem[];
}

const suggestedPrompts = [
    { label: 'Credit limits per semester?', prompt: 'What are the minimum and maximum credits per semester?' },
    { label: 'CSE370 prerequisite', prompt: 'What is the prerequisite for CSE370 Database Systems?' },
    { label: 'অ্যাড/ড্রপ সময়সীমা (বাংলা)', prompt: 'কোর্স অ্যাড বা ড্রপ করার সময়সীমা কত দিন?' },
    { label: 'Library opening hours', prompt: 'What are the central library opening hours?' },
    { label: 'Feeling stressed lately', prompt: "I've been feeling pretty overwhelmed with classes lately." },
];

export default function ChatbotIndex({
    conversations,
    activeConversation,
    quota,
    approvedDocsCount,
    hasGeminiKey,
    enabled,
    isAdmin,
}: {
    conversations: ConvItem[];
    activeConversation: ActiveConv | null;
    quota: { limit: number; used: number; remaining: number };
    approvedDocsCount: number;
    hasGeminiKey: boolean;
    enabled: boolean;
    isAdmin: boolean;
}) {
    const [reportingId, setReportingId] = useState<number | null>(null);
    const [reportReason, setReportReason] = useState('');
    const [pendingMessage, setPendingMessage] = useState<string | null>(null);
    const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
    const [dismissedError, setDismissedError] = useState(false);

    const messagesEndRef = useRef<HTMLDivElement | null>(null);
    const inputRef = useRef<HTMLInputElement | null>(null);

    const form = useForm({
        message: '',
        conversation_id: activeConversation?.id ?? null,
    });

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [activeConversation?.id, activeConversation?.messages.length, pendingMessage, form.processing]);

    const sendMessage = (rawText: string) => {
        const text = rawText.trim();
        if (!text || !enabled || quota.remaining <= 0 || form.processing) return;

        setDismissedError(false);
        setPendingMessage(text);
        form.transform(() => ({
            message: text,
            conversation_id: activeConversation?.id ?? null,
        }));
        form.post('/chatbot/ask', {
            preserveScroll: true,
            onSuccess: () => {
                form.reset('message');
                setPendingMessage(null);
                inputRef.current?.focus();
            },
            onError: () => {
                setPendingMessage(null);
            },
            onFinish: () => {
                setPendingMessage(null);
            },
        });
    };

    const submitAsk = (e: React.FormEvent) => {
        e.preventDefault();
        sendMessage(form.data.message);
    };

    const startNew = () => {
        setMobileDrawerOpen(false);
        router.post('/chatbot/conversations');
    };

    const selectConv = (id: number) => {
        setMobileDrawerOpen(false);
        router.get('/chatbot', { conversation: id });
    };

    const deleteConv = (id: number) => router.delete(`/chatbot/conversations/${id}`);

    const clearAll = () => {
        if (confirm('Clear all your chat history? This removes all conversation context.')) {
            setMobileDrawerOpen(false);
            router.delete('/chatbot/history');
        }
    };

    const sendFeedback = (msgId: number, feedback: 'helpful' | 'unhelpful') => {
        router.post(`/chatbot/messages/${msgId}/feedback`, { feedback }, { preserveScroll: true });
    };

    const submitReport = (msgId: number) => {
        if (reportReason.trim().length < 5) return;
        router.post(
            `/chatbot/messages/${msgId}/report`,
            { reason: reportReason },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setReportingId(null);
                    setReportReason('');
                },
            },
        );
    };

    const messages = activeConversation?.messages ?? [];

    return (
        <>
            <Head title="Campus AI Chatbot" />

            <div className="flex flex-1 flex-col gap-4 p-4 md:p-6">
                {/* Top Bar */}
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="flex size-8 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                                <Bot className="size-5" />
                            </div>
                            <h1 className="text-2xl font-bold tracking-tight">Campus AI Chatbot</h1>
                            <Badge variant="secondary">English & বাংলা</Badge>
                            <Badge variant="outline" className="gap-1">
                                <span
                                    className={`size-1.5 rounded-full ${hasGeminiKey ? 'bg-emerald-500' : 'bg-amber-500'}`}
                                />
                                {hasGeminiKey ? 'Gemini AI Active' : 'KB Search Mode'}
                            </Badge>
                        </div>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Grounded in {approvedDocsCount} admin-approved university document(s). Private student data is never shared with external APIs.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setMobileDrawerOpen((v) => !v)}
                            className="lg:hidden"
                        >
                            {mobileDrawerOpen ? (
                                <PanelLeftClose className="mr-1.5 size-4" />
                            ) : (
                                <PanelLeftOpen className="mr-1.5 size-4" />
                            )}
                            Chats ({conversations.length})
                        </Button>
                        <div className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-900">
                            Quota today: <strong className="text-[var(--brand)]">{quota.remaining}/{quota.limit}</strong> left
                        </div>
                        {isAdmin && (
                            <Button variant="outline" size="sm" asChild>
                                <Link href="/admin/chatbot">
                                    <ShieldCheck className="mr-1.5 size-4" />
                                    Manage KB
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>

                {!enabled && (
                    <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                        <AlertCircle className="size-4 shrink-0" />
                        The chatbot is currently paused by an administrator.
                    </div>
                )}

                {form.errors.message && !dismissedError && (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-800 transition-all dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
                        <div className="flex items-center gap-2">
                            <AlertCircle className="size-4 shrink-0 text-red-600 dark:text-red-400" />
                            <span>{form.errors.message}</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setDismissedError(true)}
                            className="rounded p-0.5 hover:bg-red-100 dark:hover:bg-red-900/50"
                            aria-label="Dismiss error"
                        >
                            <X className="size-3.5" />
                        </button>
                    </div>
                )}

                <div className="grid min-h-[560px] flex-1 gap-4 lg:h-[calc(100vh-13.5rem)] lg:grid-cols-12">
                    {/* Sidebar: Conversations (collapsible on mobile with smooth transition) */}
                    <div
                        className={`flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-300 lg:col-span-3 dark:border-slate-800 dark:bg-slate-900 ${
                            mobileDrawerOpen ? 'max-h-72 p-3 opacity-100' : 'max-h-0 border-0 p-0 opacity-0 lg:max-h-none lg:border lg:p-3 lg:opacity-100'
                        }`}
                    >
                        <Button onClick={startNew} className="mb-3 w-full bg-[var(--brand)] text-white hover:opacity-90">
                            <Plus className="mr-1.5 size-4" />
                            New Chat
                        </Button>

                        <div className="flex-1 space-y-1 overflow-y-auto pr-0.5">
                            {conversations.length === 0 ? (
                                <p className="px-2 py-4 text-center text-xs text-slate-500">
                                    No conversations yet. Start chatting below!
                                </p>
                            ) : (
                                conversations.map((c) => (
                                    <div
                                        key={c.id}
                                        className={`group flex items-center justify-between rounded-xl px-2.5 py-2 text-xs transition ${
                                            activeConversation?.id === c.id
                                                ? 'bg-[var(--brand-soft)] font-semibold text-[var(--brand)]'
                                                : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                                        }`}
                                    >
                                        <button
                                            type="button"
                                            onClick={() => selectConv(c.id)}
                                            className="flex min-w-0 flex-1 items-center gap-2 text-left"
                                        >
                                            <MessageSquare className="size-3.5 shrink-0" />
                                            <span className="truncate">{c.title}</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => deleteConv(c.id)}
                                            className="ml-1 opacity-70 transition hover:text-red-500 group-hover:opacity-100 lg:opacity-0"
                                            title="Delete conversation"
                                        >
                                            <Trash2 className="size-3.5" />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>

                        {conversations.length > 0 && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={clearAll}
                                className="mt-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30"
                            >
                                <Trash2 className="mr-1.5 size-3.5" />
                                Clear Chat History
                            </Button>
                        )}
                    </div>

                    {/* Main Chat Area */}
                    <div className="flex min-h-[520px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white lg:col-span-9 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex-1 space-y-4 overflow-y-auto scroll-smooth p-4 md:p-6">
                            {messages.length === 0 && !pendingMessage ? (
                                <div className="flex h-full flex-col items-center justify-center py-8 text-center animate-in fade-in duration-300">
                                    <div className="mb-4 rounded-2xl bg-gradient-to-br from-amber-100 to-orange-100 p-4 text-amber-600 shadow-sm dark:from-amber-950/70 dark:to-orange-950/50 dark:text-amber-400">
                                        <Sparkles className="size-9" />
                                    </div>
                                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                                        Hi there, how can I help today?
                                    </h2>
                                    <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                                        Ask about university policies, course prerequisites, or campus hours in English or বাংলা — or just talk through what&apos;s on your mind.
                                    </p>

                                    <div className="mt-6 flex max-w-2xl flex-wrap justify-center gap-2">
                                        {suggestedPrompts.map((item) => (
                                            <button
                                                key={item.label}
                                                type="button"
                                                disabled={!enabled || quota.remaining <= 0 || form.processing}
                                                onClick={() => sendMessage(item.prompt)}
                                                className="rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-medium text-slate-700 transition hover:-translate-y-0.5 hover:border-[var(--brand)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand)] disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                            >
                                                {item.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <>
                                    {messages.map((msg) => (
                                        <div
                                            key={msg.id}
                                            className={`flex items-end gap-2.5 animate-in fade-in slide-in-from-bottom-2 duration-200 ${
                                                msg.role === 'user' ? 'justify-end' : 'justify-start'
                                            }`}
                                        >
                                            {msg.role === 'assistant' && (
                                                <div className="mb-1 hidden size-7 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600 sm:flex dark:bg-amber-950/60 dark:text-amber-400">
                                                    <Bot className="size-4" />
                                                </div>
                                            )}

                                            <div
                                                className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-xs sm:max-w-[78%] ${
                                                    msg.role === 'user'
                                                        ? 'rounded-br-sm bg-[var(--brand)] text-white'
                                                        : 'rounded-bl-sm border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100'
                                                }`}
                                            >
                                                <div className="whitespace-pre-line">{msg.content}</div>

                                                {/* Sources */}
                                                {msg.role === 'assistant' && msg.source_titles.length > 0 && (
                                                    <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-200/80 pt-2 dark:border-slate-700">
                                                        <FileText className="size-3.5 text-slate-400" />
                                                        <span className="text-[11px] font-semibold text-slate-500">Sources:</span>
                                                        {msg.source_titles.map((title) => (
                                                            <span
                                                                key={title}
                                                                className="rounded-md bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 shadow-xs dark:bg-slate-900 dark:text-slate-300"
                                                            >
                                                                {title}
                                                            </span>
                                                        ))}
                                                        {msg.used_fallback && (
                                                            <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                                                Direct KB Match
                                                            </span>
                                                        )}
                                                    </div>
                                                )}

                                                {/* Feedback & Report */}
                                                {msg.role === 'assistant' && (
                                                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                                                        <div className="flex items-center gap-1.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => sendFeedback(msg.id, 'helpful')}
                                                                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 transition hover:bg-emerald-50 hover:text-emerald-600 ${
                                                                    msg.feedback === 'helpful' ? 'bg-emerald-100 font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : ''
                                                                }`}
                                                            >
                                                                <ThumbsUp className="size-3" /> Helpful
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => sendFeedback(msg.id, 'unhelpful')}
                                                                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 transition hover:bg-red-50 hover:text-red-600 ${
                                                                    msg.feedback === 'unhelpful' ? 'bg-red-100 font-semibold text-red-700 dark:bg-red-950 dark:text-red-300' : ''
                                                                }`}
                                                            >
                                                                <ThumbsDown className="size-3" /> Unhelpful
                                                            </button>
                                                            {msg.is_reported ? (
                                                                <span className="text-amber-600">Reported</span>
                                                            ) : (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setReportingId(reportingId === msg.id ? null : msg.id)}
                                                                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 transition hover:bg-amber-50 hover:text-amber-700"
                                                                >
                                                                    <Flag className="size-3" /> Report
                                                                </button>
                                                            )}
                                                        </div>
                                                        <span>{msg.created_at}</span>
                                                    </div>
                                                )}

                                                {reportingId === msg.id && (
                                                    <div className="mt-2 flex gap-2 animate-in fade-in duration-150">
                                                        <Input
                                                            className="h-7 bg-white text-xs dark:bg-slate-900"
                                                            placeholder="What is wrong or misleading?"
                                                            value={reportReason}
                                                            onChange={(e) => setReportReason(e.target.value)}
                                                        />
                                                        <Button size="sm" className="h-7 text-xs" onClick={() => submitReport(msg.id)}>
                                                            Send
                                                        </Button>
                                                    </div>
                                                )}
                                            </div>

                                            {msg.role === 'user' && (
                                                <div className="mb-1 hidden size-7 shrink-0 items-center justify-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)] sm:flex">
                                                    <UserIcon className="size-4" />
                                                </div>
                                            )}
                                        </div>
                                    ))}

                                    {/* Optimistic User Bubble + Typing Animation while awaiting Gemini */}
                                    {pendingMessage && (
                                        <div className="flex items-end justify-end gap-2.5 animate-in fade-in duration-150">
                                            <div className="max-w-[88%] rounded-2xl rounded-br-sm bg-[var(--brand)]/90 px-4 py-3 text-sm leading-relaxed text-white sm:max-w-[78%]">
                                                <div className="whitespace-pre-line">{pendingMessage}</div>
                                            </div>
                                            <div className="mb-1 hidden size-7 shrink-0 items-center justify-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)] sm:flex">
                                                <UserIcon className="size-4" />
                                            </div>
                                        </div>
                                    )}

                                    {form.processing && (
                                        <div className="flex items-end justify-start gap-2.5 animate-in fade-in duration-200">
                                            <div className="mb-1 hidden size-7 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600 sm:flex dark:bg-amber-950/60 dark:text-amber-400">
                                                <Bot className="size-4" />
                                            </div>
                                            <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
                                                <span className="size-2 animate-bounce rounded-full bg-amber-500 [animation-delay:-0.3s]" />
                                                <span className="size-2 animate-bounce rounded-full bg-amber-500 [animation-delay:-0.15s]" />
                                                <span className="size-2 animate-bounce rounded-full bg-amber-500" />
                                                <span className="ml-1.5 text-[11px] font-medium">Campus AI is thinking...</span>
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input Form */}
                        <form onSubmit={submitAsk} className="border-t border-slate-200 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-900/60">
                            <div className="flex gap-2">
                                <Input
                                    ref={inputRef}
                                    value={form.data.message}
                                    onChange={(e) => {
                                        setDismissedError(false);
                                        form.setData('message', e.target.value);
                                    }}
                                    placeholder={
                                        quota.remaining <= 0
                                            ? 'Daily quota reached. Please try again tomorrow.'
                                            : 'Ask a question or share what is on your mind (EN / বাংলা)...'
                                    }
                                    disabled={!enabled || quota.remaining <= 0 || form.processing}
                                    maxLength={1500}
                                    className="flex-1 bg-white dark:bg-slate-950"
                                />
                                <Button
                                    type="submit"
                                    disabled={!enabled || quota.remaining <= 0 || form.processing || !form.data.message.trim()}
                                    className="bg-[var(--brand)] text-white hover:opacity-90"
                                >
                                    {form.processing ? (
                                        <Loader2 className="mr-1.5 size-4 animate-spin" />
                                    ) : (
                                        <Send className="mr-1.5 size-4" />
                                    )}
                                    {form.processing ? 'Sending' : 'Send'}
                                </Button>
                            </div>
                            <InputError message={form.errors.message} />
                            <p className="mt-1.5 text-center text-[10px] text-slate-400">
                                Campus AI answers university policies strictly from approved documents and does not replace professional counseling or official advising.
                            </p>
                        </form>
                    </div>
                </div>
            </div>
        </>
    );
}

ChatbotIndex.layout = {
    breadcrumbs: [
        { title: 'Campus AI Chatbot', href: '/chatbot' },
    ],
};
