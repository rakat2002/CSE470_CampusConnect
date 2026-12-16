import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface EditablePost {
    id: number;
    title: string;
    description: string;
    activity_type: string;
    required_skills: string;
    department: string;
    course_code: string | null;
    section: string | null;
    teammates_needed: number;
    accepted_count: number;
}

interface Props {
    post?: EditablePost;
    activityTypes: string[];
    departments: string[];
    sectionRequiredFor: string[];
    maxTeammates: number;
    onDone: () => void;
}

const fieldClass = 'rounded-md border border-input bg-transparent px-3 text-sm shadow-xs';

// One form for creating a new post and for editing an existing one
export default function CollabPostForm({ post, activityTypes, departments, sectionRequiredFor, maxTeammates, onDone }: Props) {
    const form = useForm({
        title: post?.title ?? '',
        description: post?.description ?? '',
        activity_type: post?.activity_type ?? 'Course Project',
        required_skills: post?.required_skills ?? '',
        department: post?.department ?? departments[0],
        course_code: post?.course_code ?? '',
        section: post?.section ?? '',
        teammates_needed: post?.teammates_needed ?? 1,
    });

    const needsSection = sectionRequiredFor.includes(form.data.activity_type);
    // The team size cannot go below the members who already joined
    const minTeammates = Math.max(1, post?.accepted_count ?? 0);

    function submit(event: FormEvent) {
        event.preventDefault();

        const options = { preserveScroll: true, onSuccess: onDone };

        if (post) {
            form.patch(`/collaboration/${post.id}`, options);
        } else {
            form.post('/collaboration', options);
        }
    }

    const error = (field: keyof typeof form.data) => form.errors[field] && <p className="text-sm text-destructive">{form.errors[field]}</p>;

    return (
        <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
            <div className="grid gap-1 md:col-span-2">
                <Label htmlFor="post-title">Post title</Label>
                <Input id="post-title" value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} placeholder="e.g. Looking for a frontend developer for CSE470" />
                {error('title')}
            </div>

            <div className="grid gap-1 md:col-span-2">
                <Label htmlFor="post-description">Description</Label>
                <textarea
                    id="post-description"
                    rows={3}
                    value={form.data.description}
                    onChange={(e) => form.setData('description', e.target.value)}
                    placeholder="What are you working on, and who are you looking for?"
                    className={`${fieldClass} py-2`}
                />
                {error('description')}
            </div>

            <div className="grid gap-1">
                <Label htmlFor="post-activity">Activity type</Label>
                <select id="post-activity" value={form.data.activity_type} onChange={(e) => form.setData('activity_type', e.target.value)} className={`h-9 ${fieldClass}`}>
                    {activityTypes.map((type) => (
                        <option key={type} value={type}>
                            {type}
                        </option>
                    ))}
                </select>
                {error('activity_type')}
            </div>

            <div className="grid gap-1">
                <Label htmlFor="post-department">Department</Label>
                <select id="post-department" value={form.data.department} onChange={(e) => form.setData('department', e.target.value)} className={`h-9 ${fieldClass}`}>
                    {departments.map((department) => (
                        <option key={department} value={department}>
                            {department}
                        </option>
                    ))}
                </select>
                {error('department')}
            </div>

            <div className="grid gap-1 md:col-span-2">
                <Label htmlFor="post-skills">Required skills (separate with commas)</Label>
                <Input id="post-skills" value={form.data.required_skills} onChange={(e) => form.setData('required_skills', e.target.value)} placeholder="e.g. Laravel, React, UI design" />
                {error('required_skills')}
            </div>

            <div className="grid gap-1">
                <Label htmlFor="post-course">Course code (optional)</Label>
                <Input id="post-course" value={form.data.course_code} onChange={(e) => form.setData('course_code', e.target.value)} placeholder="e.g. CSE470" />
                {error('course_code')}
            </div>

            {needsSection && (
                <div className="grid gap-1">
                    <Label htmlFor="post-section">Section</Label>
                    <Input id="post-section" value={form.data.section} onChange={(e) => form.setData('section', e.target.value)} placeholder="e.g. 01" />
                    {error('section')}
                </div>
            )}

            <div className="grid gap-1">
                <Label htmlFor="post-teammates">Teammates needed ({minTeammates} to {maxTeammates})</Label>
                <Input
                    id="post-teammates"
                    type="number"
                    min={minTeammates}
                    max={maxTeammates}
                    value={form.data.teammates_needed}
                    onChange={(e) => form.setData('teammates_needed', Number(e.target.value))}
                />
                <p className="text-xs text-muted-foreground">How many more people should join, not counting you.</p>
                {error('teammates_needed')}
            </div>

            <div className="flex gap-2 md:col-span-2">
                <Button type="submit" disabled={form.processing} className="bg-brand text-brand-foreground hover:bg-brand/90">
                    {form.processing ? 'Saving...' : post ? 'Save changes' : 'Publish post'}
                </Button>
                <Button type="button" variant="outline" onClick={onDone}>
                    Cancel
                </Button>
            </div>
        </form>
    );
}
