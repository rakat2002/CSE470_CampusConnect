import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, HandHeart } from 'lucide-react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Club {
    id: number;
    name: string;
    code: string;
}

export default function CrowdfundingCreate({
    categories,
    representedClubs,
}: {
    categories: string[];
    representedClubs: Club[];
}) {
    const form = useForm<{
        title: string;
        category: string;
        target_amount: string;
        deadline: string;
        beneficiary_info: string;
        description: string;
        club_id: string;
        cover_image: File | null;
    }>({
        title: '',
        category: categories[0] ?? 'Charity',
        target_amount: '10000',
        deadline: '',
        beneficiary_info: '',
        description: '',
        club_id: '',
        cover_image: null,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/crowdfunding', { forceFormData: true });
    };

    return (
        <>
            <Head title="Start a Campaign" />

            <div className="mx-auto w-full max-w-3xl p-4 md:p-6">
                <Link
                    href="/crowdfunding"
                    className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[var(--brand)] dark:text-slate-300"
                >
                    <ArrowLeft className="size-4" />
                    Back to Crowdfunding Hub
                </Link>

                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="mb-6 flex items-center gap-3">
                        <div className="rounded-xl bg-rose-100 p-2.5 text-rose-600 dark:bg-rose-950 dark:text-rose-400">
                            <HandHeart className="size-6" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold">Start a Fundraising Campaign</h1>
                            <p className="text-xs text-slate-500">
                                All new campaigns start as Pending and require Admin approval before publication.
                            </p>
                        </div>
                    </div>

                    <form onSubmit={submit} className="space-y-4">
                        <div>
                            <Label htmlFor="title">Campaign Title</Label>
                            <Input
                                id="title"
                                value={form.data.title}
                                onChange={(e) => form.setData('title', e.target.value)}
                                placeholder="e.g., Emergency Medical Aid for CSE Student"
                                required
                            />
                            <InputError message={form.errors.title} />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <Label htmlFor="category">Category</Label>
                                <select
                                    id="category"
                                    value={form.data.category}
                                    onChange={(e) => form.setData('category', e.target.value)}
                                    className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                                >
                                    {categories.map((cat) => (
                                        <option key={cat} value={cat}>{cat}</option>
                                    ))}
                                </select>
                                <InputError message={form.errors.category} />
                            </div>

                            {representedClubs.length > 0 && (
                                <div>
                                    <Label htmlFor="club_id">Campaign Organizer</Label>
                                    <select
                                        id="club_id"
                                        value={form.data.club_id}
                                        onChange={(e) => form.setData('club_id', e.target.value)}
                                        className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                                    >
                                        <option value="">Personal Student Campaign</option>
                                        {representedClubs.map((club) => (
                                            <option key={club.id} value={club.id}>
                                                Club: {club.name} ({club.code})
                                            </option>
                                        ))}
                                    </select>
                                    <InputError message={form.errors.club_id} />
                                </div>
                            )}
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <Label htmlFor="target_amount">Target Amount (BDT)</Label>
                                <Input
                                    id="target_amount"
                                    type="number"
                                    min={100}
                                    value={form.data.target_amount}
                                    onChange={(e) => form.setData('target_amount', e.target.value)}
                                    required
                                />
                                <InputError message={form.errors.target_amount} />
                            </div>

                            <div>
                                <Label htmlFor="deadline">Campaign Deadline</Label>
                                <Input
                                    id="deadline"
                                    type="date"
                                    value={form.data.deadline}
                                    onChange={(e) => form.setData('deadline', e.target.value)}
                                    required
                                />
                                <InputError message={form.errors.deadline} />
                            </div>
                        </div>

                        <div>
                            <Label htmlFor="beneficiary_info">Beneficiary Information</Label>
                            <Input
                                id="beneficiary_info"
                                value={form.data.beneficiary_info}
                                onChange={(e) => form.setData('beneficiary_info', e.target.value)}
                                placeholder="Who will benefit and how it can be verified"
                                required
                            />
                            <InputError message={form.errors.beneficiary_info} />
                        </div>

                        <div>
                            <Label htmlFor="description">Description & Purpose</Label>
                            <textarea
                                id="description"
                                rows={5}
                                value={form.data.description}
                                onChange={(e) => form.setData('description', e.target.value)}
                                placeholder="Explain the situation, purpose, and planned use of funds..."
                                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                required
                            />
                            <InputError message={form.errors.description} />
                        </div>

                        <div>
                            <Label htmlFor="cover_image">Cover Image (optional, JPG/PNG/WebP max 4MB)</Label>
                            <Input
                                id="cover_image"
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={(e) => form.setData('cover_image', e.target.files?.[0] ?? null)}
                            />
                            <InputError message={form.errors.cover_image} />
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <Button variant="outline" asChild>
                                <Link href="/crowdfunding">Cancel</Link>
                            </Button>
                            <Button
                                type="submit"
                                disabled={form.processing}
                                className="bg-rose-600 text-white hover:bg-rose-700"
                            >
                                Submit for Approval
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </>
    );
}

CrowdfundingCreate.layout = {
    breadcrumbs: [
        { title: 'Crowdfunding Hub', href: '/crowdfunding' },
        { title: 'Start Campaign', href: '/crowdfunding/create' },
    ],
};
