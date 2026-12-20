import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    Check,
    FileText,
    Flag,
    Settings,
    ShieldCheck,
    Trash2,
    Upload,
    X,
} from 'lucide-react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface DocRow {
    id: number;
    title: string;
    category: string;
    original_filename?: string | null;
    file_type: string;
    excerpt: string;
    extracted_text: string;
    status: string;
    is_active: boolean;
    uploader: string;
    approver?: string | null;
    approved_at?: string | null;
    created_at: string;
}

interface FlaggedMsg {
    id: number;
    content: string;
    source_titles: string[];
    feedback?: string | null;
    is_reported: boolean;
    report_reason?: string | null;
    user_name: string;
    created_at: string;
}

export default function ChatbotAdmin({
    documents,
    flaggedMessages,
    categories,
    settings,
    hasGeminiKey,
}: {
    documents: DocRow[];
    flaggedMessages: FlaggedMsg[];
    categories: string[];
    settings: { daily_question_limit: number; gemini_model: string; enabled: boolean };
    hasGeminiKey: boolean;
}) {
    const [tab, setTab] = useState<'documents' | 'flagged' | 'settings'>('documents');

    const uploadForm = useForm<{
        title: string;
        category: string;
        document_file: File | null;
        manual_text: string;
    }>({
        title: '',
        category: categories[0] ?? 'General',
        document_file: null,
        manual_text: '',
    });

    const settingsForm = useForm({
        daily_question_limit: settings.daily_question_limit,
        gemini_model: settings.gemini_model,
        enabled: settings.enabled,
    });

    const submitDoc = (e: React.FormEvent) => {
        e.preventDefault();
        uploadForm.post('/admin/chatbot/documents', {
            forceFormData: true,
            onSuccess: () => uploadForm.reset(),
        });
    };

    const setStatus = (id: number, status: 'approved' | 'rejected') => {
        router.patch(`/admin/chatbot/documents/${id}/status`, { status });
    };

    const removeDoc = (id: number) => {
        if (confirm('Delete this document from the knowledge base?')) {
            router.delete(`/admin/chatbot/documents/${id}`);
        }
    };

    const submitSettings = (e: React.FormEvent) => {
        e.preventDefault();
        settingsForm.post('/admin/chatbot/settings');
    };

    return (
        <>
            <Head title="AI Chatbot Knowledge Base Admin" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <div className="flex items-center gap-2">
                            <ShieldCheck className="size-6 text-[var(--brand)]" />
                            <h1 className="text-2xl font-bold">AI Chatbot Admin Console</h1>
                            <Badge variant={hasGeminiKey ? 'default' : 'secondary'}>
                                {hasGeminiKey ? 'GEMINI_API_KEY configured' : 'Keyword Fallback Active'}
                            </Badge>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                            Only approved documents are used to answer student and faculty questions.
                        </p>
                    </div>
                    <Button variant="outline" asChild>
                        <Link href="/chatbot">Open Chatbot</Link>
                    </Button>
                </div>

                {/* Tabs */}
                <div className="flex gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
                    <button
                        type="button"
                        onClick={() => setTab('documents')}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-semibold ${tab === 'documents' ? 'bg-[var(--brand)] text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}
                    >
                        <FileText className="size-4" /> Knowledge Base ({documents.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab('flagged')}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-semibold ${tab === 'flagged' ? 'bg-[var(--brand)] text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}
                    >
                        <Flag className="size-4" /> Flagged Answers ({flaggedMessages.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab('settings')}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-semibold ${tab === 'settings' ? 'bg-[var(--brand)] text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}
                    >
                        <Settings className="size-4" /> Settings
                    </button>
                </div>

                {tab === 'documents' && (
                    <div className="grid gap-6 lg:grid-cols-12">
                        {/* Upload Form */}
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
                            <div className="mb-4 flex items-center gap-2">
                                <Upload className="size-5 text-[var(--brand)]" />
                                <h2 className="font-bold">Upload Document (PDF / TXT)</h2>
                            </div>
                            <form onSubmit={submitDoc} className="space-y-3">
                                <div>
                                    <Label htmlFor="doc-title">Document Title</Label>
                                    <Input
                                        id="doc-title"
                                        value={uploadForm.data.title}
                                        onChange={(e) => uploadForm.setData('title', e.target.value)}
                                        placeholder="e.g., Spring 2027 Advising Handbook"
                                        required
                                    />
                                    <InputError message={uploadForm.errors.title} />
                                </div>

                                <div>
                                    <Label htmlFor="doc-cat">Category</Label>
                                    <select
                                        id="doc-cat"
                                        value={uploadForm.data.category}
                                        onChange={(e) => uploadForm.setData('category', e.target.value)}
                                        className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                                    >
                                        {categories.map((cat) => (
                                            <option key={cat} value={cat}>{cat}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <Label htmlFor="doc-file">File (PDF or TXT, max 10 MB)</Label>
                                    <Input
                                        id="doc-file"
                                        type="file"
                                        accept=".txt,.pdf,text/plain,application/pdf"
                                        onChange={(e) => uploadForm.setData('document_file', e.target.files?.[0] ?? null)}
                                    />
                                    <InputError message={uploadForm.errors.document_file} />
                                </div>

                                <div>
                                    <Label htmlFor="doc-text">Or Paste Document Text Directly</Label>
                                    <textarea
                                        id="doc-text"
                                        rows={5}
                                        value={uploadForm.data.manual_text}
                                        onChange={(e) => uploadForm.setData('manual_text', e.target.value)}
                                        placeholder="Paste official university policy or guide text (English or বাংলা)..."
                                        className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-xs"
                                    />
                                </div>

                                <Button type="submit" disabled={uploadForm.processing} className="w-full">
                                    Upload (Pending Review)
                                </Button>
                            </form>
                        </div>

                        {/* Document List */}
                        <div className="space-y-3 lg:col-span-8">
                            {documents.map((doc) => (
                                <div key={doc.id} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${doc.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : doc.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'}`}>
                                                    {doc.status}
                                                </span>
                                                <Badge variant="outline">{doc.category}</Badge>
                                                <span className="text-[11px] text-slate-400 uppercase">{doc.file_type}</span>
                                            </div>
                                            <h3 className="mt-1 font-bold">{doc.title}</h3>
                                            <p className="mt-1 text-xs text-slate-500">{doc.excerpt}</p>
                                            <p className="mt-2 text-[11px] text-slate-400">
                                                Uploaded by {doc.uploader} on {doc.created_at}
                                                {doc.approver ? ` • Approved by ${doc.approver}` : ''}
                                            </p>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-1.5">
                                            {doc.status !== 'approved' && (
                                                <Button size="sm" onClick={() => setStatus(doc.id, 'approved')} className="bg-emerald-600 text-white hover:bg-emerald-700">
                                                    <Check className="mr-1 size-3.5" /> Approve
                                                </Button>
                                            )}
                                            {doc.status !== 'rejected' && (
                                                <Button size="sm" variant="outline" onClick={() => setStatus(doc.id, 'rejected')}>
                                                    <X className="mr-1 size-3.5" /> Reject
                                                </Button>
                                            )}
                                            <Button size="sm" variant="ghost" onClick={() => removeDoc(doc.id)} className="text-red-500 hover:bg-red-50">
                                                <Trash2 className="size-4" />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {tab === 'flagged' && (
                    <div className="space-y-3">
                        {flaggedMessages.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
                                No reported or unhelpful answers yet.
                            </div>
                        ) : (
                            flaggedMessages.map((m) => (
                                <div key={m.id} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                                    <div className="flex flex-wrap items-center gap-2 text-xs">
                                        {m.is_reported && <Badge variant="destructive">Reported</Badge>}
                                        {m.feedback === 'unhelpful' && <Badge variant="secondary">Unhelpful</Badge>}
                                        <span className="text-slate-500">User: {m.user_name} • {m.created_at}</span>
                                    </div>
                                    {m.report_reason && (
                                        <p className="mt-2 rounded-lg bg-red-50 p-2 text-xs text-red-800 dark:bg-red-950/30 dark:text-red-300">
                                            <strong>Reason:</strong> {m.report_reason}
                                        </p>
                                    )}
                                    <p className="mt-2 text-xs whitespace-pre-line text-slate-700 dark:text-slate-300">
                                        {m.content}
                                    </p>
                                </div>
                            ))
                        )}
                    </div>
                )}

                {tab === 'settings' && (
                    <form onSubmit={submitSettings} className="max-w-lg space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                        <div>
                            <Label htmlFor="limit">Daily Question Limit Per User</Label>
                            <Input
                                id="limit"
                                type="number"
                                min={1}
                                max={500}
                                value={settingsForm.data.daily_question_limit}
                                onChange={(e) => settingsForm.setData('daily_question_limit', Number(e.target.value))}
                            />
                        </div>
                        <div>
                            <Label htmlFor="model">Gemini Model Name</Label>
                            <Input
                                id="model"
                                value={settingsForm.data.gemini_model}
                                onChange={(e) => settingsForm.setData('gemini_model', e.target.value)}
                            />
                            <p className="mt-1 text-[11px] text-slate-500">
                                API key is read securely from server environment (`GEMINI_API_KEY`).
                            </p>
                        </div>
                        <label className="flex items-center gap-2 text-sm">
                            <input
                                type="checkbox"
                                checked={settingsForm.data.enabled}
                                onChange={(e) => settingsForm.setData('enabled', e.target.checked)}
                            />
                            Chatbot Enabled for Users
                        </label>
                        <Button type="submit" disabled={settingsForm.processing}>
                            Save Settings
                        </Button>
                    </form>
                )}
            </div>
        </>
    );
}

ChatbotAdmin.layout = {
    breadcrumbs: [
        { title: 'Admin', href: '/admin' },
        { title: 'AI Chatbot Knowledge Base', href: '/admin/chatbot' },
    ],
};
