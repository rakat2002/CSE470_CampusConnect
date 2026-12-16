import { Link, router, usePage } from '@inertiajs/react';
import { File, FileImage, FileText, Presentation, Upload, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useRef } from 'react';
import { Button } from '@/components/ui/button';

// Shared pieces for the Academic Resource and Help Hub pages (Member 2)

export type HubTab = 'resources' | 'questions' | 'reports';

export function HubHeader({ active, isAdmin, reportCount = 0 }: { active: HubTab; isAdmin: boolean; reportCount?: number }) {
    const tabs: { key: HubTab; label: string; href: string; count: number }[] = [
        { key: 'resources', label: 'Study resources', href: '/resources', count: 0 },
        { key: 'questions', label: 'Q&A help', href: '/questions', count: 0 },
        ...(isAdmin ? [{ key: 'reports' as const, label: 'Reports (admin)', href: '/content-reports', count: reportCount }] : []),
    ];

    return (
        <div>
            <div className="rounded-xl bg-brand px-6 py-6 text-brand-foreground">
                <h1 className="text-2xl font-bold tracking-tight">Academic Resource and Help Hub</h1>
                <div className="mt-2 h-1 w-16 rounded-full bg-gold" />
                <p className="mt-3 max-w-2xl text-sm opacity-90">Share notes and slides, and help each other with course questions.</p>
            </div>

            <nav className="mt-4 flex gap-1 overflow-x-auto border-b">
                {tabs.map((tab) => (
                    <Link
                        key={tab.key}
                        href={tab.href}
                        className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
                            active === tab.key ? 'border-brand text-brand' : 'border-transparent text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        {tab.label}
                        {tab.count > 0 && <span className="rounded-full bg-gold px-2 text-xs font-semibold text-gold-foreground">{tab.count}</span>}
                    </Link>
                ))}
            </nav>
        </div>
    );
}

// Shows errors sent back with the "hub" key, and report errors
export function HubError() {
    const { errors } = usePage().props as unknown as { errors: Record<string, string> };
    const message = errors.hub ?? errors.report;

    if (!message) return null;

    return <div className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive dark:text-destructive-foreground">{message}</div>;
}

export function HiddenBadge() {
    return <span className="inline-flex rounded-full bg-destructive px-2.5 py-0.5 text-xs font-semibold text-white">Hidden by admin</span>;
}

export function QuestionStatusBadge({ status }: { status: string }) {
    return status === 'answered' ? (
        <span className="inline-flex rounded-full bg-gold px-2.5 py-0.5 text-xs font-semibold text-gold-foreground">Answered</span>
    ) : (
        <span className="inline-flex rounded-full border border-brand/40 px-2.5 py-0.5 text-xs font-semibold text-brand">Open</span>
    );
}

export function CourseBadge({ code }: { code: string }) {
    return <span className="inline-flex rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">{code}</span>;
}

const fileIcons: Record<string, LucideIcon> = {
    pdf: FileText,
    docx: FileText,
    pptx: Presentation,
    jpg: FileImage,
    jpeg: FileImage,
    png: FileImage,
};

// A file-type tile, like the item pictures in the Borrowing Hub
export function FileTile({ type, className = '' }: { type: string; className?: string }) {
    const Icon = fileIcons[type] ?? File;

    return (
        <div className={`flex flex-col items-center justify-center gap-1 rounded-lg bg-brand-soft ${className}`}>
            <div className="flex size-11 items-center justify-center rounded-full bg-card shadow-sm ring-2 ring-gold/70">
                <Icon className="size-5 text-brand" strokeWidth={1.5} />
            </div>
            <span className="text-[11px] font-semibold tracking-wide text-brand uppercase">{type}</span>
        </div>
    );
}

export function formatSize(kb: number) {
    return kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
}

export function formatDate(date: string) {
    return new Date(date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function reportContent(type: 'resource' | 'question' | 'reply', id: number) {
    const reason = window.prompt('Why are you reporting this? (at least 5 characters)');

    if (!reason || reason.trim().length < 5) return;

    router.post('/content-reports', { type, id, reason: reason.trim() }, { preserveScroll: true, onSuccess: () => window.alert('Thank you. The admin will review your report.') });
}

export const ACCEPTED_FILES = '.pdf,.docx,.pptx,.jpg,.jpeg,.png';

// A clear upload button instead of the browser's "Choose file / No file chosen" box
export function FilePicker({ file, onChange, maxSizeMb, error }: { file: File | null; onChange: (file: File | null) => void; maxSizeMb: number; error?: string }) {
    const input = useRef<HTMLInputElement>(null);
    const tooBig = file !== null && file.size > maxSizeMb * 1024 * 1024;

    function clear() {
        onChange(null);

        if (input.current) input.current.value = '';
    }

    return (
        <div className="grid gap-2">
            <input ref={input} type="file" accept={ACCEPTED_FILES} className="hidden" onChange={(e) => onChange(e.target.files?.[0] ?? null)} />

            <div className={`flex flex-wrap items-center gap-3 rounded-lg border border-dashed p-4 ${error || tooBig ? 'border-destructive' : 'border-brand/40'}`}>
                <Button type="button" variant="outline" className="border-brand/40 text-brand hover:bg-brand-soft" onClick={() => input.current?.click()}>
                    <Upload /> {file ? 'Choose another file' : 'Choose file'}
                </Button>

                {file ? (
                    <span className="flex items-center gap-2 text-sm">
                        <span className="font-medium">{file.name}</span>
                        <span className="text-muted-foreground">{formatSize(Math.ceil(file.size / 1024))}</span>
                        <button type="button" onClick={clear} className="text-muted-foreground hover:text-destructive" aria-label="Remove file">
                            <X className="size-4" />
                        </button>
                    </span>
                ) : (
                    <span className="text-sm text-muted-foreground">No file selected yet</span>
                )}
            </div>

            <p className="text-xs text-muted-foreground">Allowed: PDF, DOCX, PPTX, JPG or PNG · up to {maxSizeMb} MB</p>
            {tooBig && <p className="text-sm text-destructive">This file is larger than {maxSizeMb} MB. Choose a smaller file.</p>}
            {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
    );
}
