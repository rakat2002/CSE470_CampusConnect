import { Head, router, useForm } from '@inertiajs/react';
import { Download, Flag, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { CourseBadge, FilePicker, FileTile, formatDate, formatSize, HiddenBadge, HubError, HubHeader, reportContent } from '@/components/resource-hub-ui';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface StudyResource {
    id: number;
    title: string;
    course_code: string;
    topic: string;
    description: string | null;
    original_name: string;
    file_type: string;
    file_size_kb: number;
    is_hidden: boolean;
    created_at: string;
    owner_name: string | null;
    owner_department: string | null;
    is_mine: boolean;
}

interface Props {
    resources: StudyResource[];
    filters: { search: string };
    isAdmin: boolean;
    reportCount: number;
    maxSizeMb: number;
}

const textareaClass = 'rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs';

export default function Resources({ resources, filters, isAdmin, reportCount, maxSizeMb }: Props) {
    const [search, setSearch] = useState(filters.search);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const editing = resources.find((resource) => resource.id === editingId) ?? null;

    function submitSearch(event: FormEvent) {
        event.preventDefault();
        router.get('/resources', search.trim() ? { search: search.trim() } : {}, { preserveState: true, preserveScroll: true, replace: true });
    }

    function clearSearch() {
        setSearch('');
        router.get('/resources', {}, { preserveState: true, preserveScroll: true, replace: true });
    }

    function remove(resource: StudyResource) {
        if (!window.confirm(`Delete "${resource.title}"? This cannot be undone.`)) return;

        router.delete(`/resources/${resource.id}`, { preserveScroll: true });
    }

    function toggleHidden(resource: StudyResource) {
        router.patch(`/resources/${resource.id}/toggle-hidden`, {}, { preserveScroll: true });
    }

    return (
        <>
            <Head title="Study Resources" />

            <div className="flex flex-col gap-6 p-6">
                <HubHeader active="resources" isAdmin={isAdmin} reportCount={reportCount} />
                <HubError />

                {/* ===== Search ===== */}
                <div className="flex flex-wrap items-center gap-3 border-b pb-5">
                    <form onSubmit={submitSearch} className="flex gap-2">
                        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by title, course code or topic..." className="w-80" />
                        <Button type="submit" variant="outline">
                            <Search /> Search
                        </Button>
                        {filters.search && (
                            <Button type="button" variant="ghost" onClick={clearSearch}>
                                Clear
                            </Button>
                        )}
                    </form>

                    <div className="ml-auto flex items-center gap-4">
                        <span className="text-sm text-muted-foreground">Showing {resources.length} resources</span>
                        {!showForm && (
                            <Button onClick={() => setShowForm(true)} className="bg-brand text-brand-foreground hover:bg-brand/90">
                                <Plus /> Share a resource
                            </Button>
                        )}
                    </div>
                </div>

                {showForm && <UploadForm maxSizeMb={maxSizeMb} onDone={() => setShowForm(false)} />}

                {/* ===== Resource cards ===== */}
                {resources.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">No resources match your search.</p>
                ) : (
                    <div className="grid gap-6 lg:grid-cols-2">
                        {resources.map((resource) => (
                            <article key={resource.id} className={`flex gap-4 rounded-xl border bg-card p-4 shadow-sm ${resource.is_hidden ? 'border-destructive' : ''}`}>
                                <FileTile type={resource.file_type} className="size-24 shrink-0" />

                                <div className="flex min-w-0 flex-1 flex-col gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <CourseBadge code={resource.course_code} />
                                        {resource.is_mine && <span className="rounded-full bg-gold px-2.5 py-0.5 text-xs font-semibold text-gold-foreground">Yours</span>}
                                        {resource.is_hidden && <HiddenBadge />}
                                    </div>

                                    <div>
                                        <h2 className="leading-snug font-semibold">{resource.title}</h2>
                                        <p className="text-sm text-muted-foreground">{resource.topic}</p>
                                    </div>

                                    {resource.description && <p className="line-clamp-2 text-sm">{resource.description}</p>}

                                    <p className="text-xs text-muted-foreground">
                                        {formatSize(resource.file_size_kb)} · shared by {resource.owner_name} ({resource.owner_department}) · {formatDate(resource.created_at)}
                                    </p>

                                    <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                                        {/* Your own upload needs no download button */}
                                        {!resource.is_mine && (
                                            <Button size="sm" asChild className="bg-brand text-brand-foreground hover:bg-brand/90">
                                                <a href={`/resources/${resource.id}/download`}>
                                                    <Download /> Download
                                                </a>
                                            </Button>
                                        )}

                                        {resource.is_mine && (
                                            <>
                                                <Button size="sm" variant="outline" onClick={() => setEditingId(resource.id)}>
                                                    Edit
                                                </Button>
                                                <Button size="sm" variant="destructive" onClick={() => remove(resource)}>
                                                    Delete
                                                </Button>
                                            </>
                                        )}

                                        {/* Admin tools, never for their own resource */}
                                        {isAdmin && !resource.is_mine && (
                                            <>
                                                {resource.is_hidden ? (
                                                    <Button size="sm" variant="outline" onClick={() => toggleHidden(resource)}>
                                                        Show again
                                                    </Button>
                                                ) : (
                                                    <Button size="sm" variant="destructive" onClick={() => toggleHidden(resource)}>
                                                        Hide
                                                    </Button>
                                                )}
                                                <Button size="sm" variant="destructive" onClick={() => remove(resource)}>
                                                    Remove
                                                </Button>
                                            </>
                                        )}

                                        {!resource.is_mine && (
                                            <button type="button" onClick={() => reportContent('resource', resource.id)} className="ml-auto flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive">
                                                <Flag className="size-3" /> Report
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>

            {/* ===== Edit details ===== */}
            <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditingId(null)}>
                {editing && (
                    <DialogContent className="sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle>Edit resource</DialogTitle>
                            <DialogDescription>You can change the details. To change the file, delete this resource and upload it again.</DialogDescription>
                        </DialogHeader>
                        <EditForm resource={editing} onDone={() => setEditingId(null)} />
                    </DialogContent>
                )}
            </Dialog>
        </>
    );
}

function UploadForm({ maxSizeMb, onDone }: { maxSizeMb: number; onDone: () => void }) {
    const form = useForm<{ title: string; course_code: string; topic: string; description: string; file: File | null }>({
        title: '',
        course_code: '',
        topic: '',
        description: '',
        file: null,
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post('/resources', { preserveScroll: true, forceFormData: true, onSuccess: onDone });
    }

    return (
        <section className="rounded-xl border bg-card p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold">Share a study resource</h2>

            <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
                <DetailFields form={form} />

                <div className="grid gap-1 md:col-span-2">
                    <Label>File</Label>
                    <FilePicker file={form.data.file} onChange={(file) => form.setData('file', file)} maxSizeMb={maxSizeMb} error={form.errors.file} />
                </div>

                <div className="flex gap-2 md:col-span-2">
                    <Button type="submit" disabled={form.processing} className="bg-brand text-brand-foreground hover:bg-brand/90">
                        {form.processing ? 'Uploading...' : 'Upload resource'}
                    </Button>
                    <Button type="button" variant="outline" onClick={onDone}>
                        Cancel
                    </Button>
                </div>
            </form>
        </section>
    );
}

function EditForm({ resource, onDone }: { resource: StudyResource; onDone: () => void }) {
    const form = useForm({
        title: resource.title,
        course_code: resource.course_code,
        topic: resource.topic,
        description: resource.description ?? '',
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.patch(`/resources/${resource.id}`, { preserveScroll: true, onSuccess: onDone });
    }

    return (
        <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
            <DetailFields form={form} />
            <div className="flex gap-2 md:col-span-2">
                <Button type="submit" disabled={form.processing} className="bg-brand text-brand-foreground hover:bg-brand/90">
                    {form.processing ? 'Saving...' : 'Save changes'}
                </Button>
                <Button type="button" variant="outline" onClick={onDone}>
                    Cancel
                </Button>
            </div>
        </form>
    );
}

type DetailForm = {
    data: { title: string; course_code: string; topic: string; description: string };
    errors: Partial<Record<'title' | 'course_code' | 'topic' | 'description', string>>;
    setData: (key: 'title' | 'course_code' | 'topic' | 'description', value: string) => void;
};

// Title, course code, topic and description: the same fields for upload and edit
function DetailFields({ form }: { form: DetailForm }) {
    const error = (field: keyof DetailForm['errors']) => form.errors[field] && <p className="text-sm text-destructive">{form.errors[field]}</p>;

    return (
        <>
            <div className="grid gap-1 md:col-span-2">
                <Label htmlFor="resource-title">Title</Label>
                <Input id="resource-title" value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} placeholder="e.g. CSE470 midterm notes" />
                {error('title')}
            </div>
            <div className="grid gap-1">
                <Label htmlFor="resource-course">Course code</Label>
                <Input id="resource-course" value={form.data.course_code} onChange={(e) => form.setData('course_code', e.target.value)} placeholder="e.g. CSE470" />
                {error('course_code')}
            </div>
            <div className="grid gap-1">
                <Label htmlFor="resource-topic">Topic</Label>
                <Input id="resource-topic" value={form.data.topic} onChange={(e) => form.setData('topic', e.target.value)} placeholder="e.g. UML class diagrams" />
                {error('topic')}
            </div>
            <div className="grid gap-1 md:col-span-2">
                <Label htmlFor="resource-description">Short description (optional)</Label>
                <textarea
                    id="resource-description"
                    rows={2}
                    value={form.data.description}
                    onChange={(e) => form.setData('description', e.target.value)}
                    placeholder="What is inside, and who it helps"
                    className={textareaClass}
                />
                {error('description')}
            </div>
        </>
    );
}

Resources.layout = {
    breadcrumbs: [{ title: 'Study Resources', href: '/resources' }],
};
