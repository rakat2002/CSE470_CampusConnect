
import { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import type React from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type LostFoundItem = {
    id: number;
    type: string;
    title: string;
    description: string;
    category: string;
    location: string;
    event_date: string;
    image?: string | null;
};

type Props = {
    item: LostFoundItem | null;
    categories: string[];
};

const selectClass =
    'h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs';

export default function LostFoundForm({ item, categories }: Props) {
    const [imagePreview, setImagePreview] = useState<string | null>(null);

    const { data, setData, transform, post, processing, errors } = useForm({
        type: item?.type ?? 'lost',
        title: item?.title ?? '',
        description: item?.description ?? '',
        category: item?.category ?? '',
        location: item?.location ?? '',
        event_date: item?.event_date ?? '',
        image: null as File | null,
    });

    function submit(e: FormEvent) {
        e.preventDefault();

        transform((formData) => ({
            ...formData,
            _method: item ? 'put' : 'post',
        }));

        post(item ? `/lost-found/${item.id}` : '/lost-found', {
            forceFormData: true,
        });
    }

    function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0] ?? null;

        setData('image', file);

        if (file) {
            setImagePreview(URL.createObjectURL(file));
        } else {
            setImagePreview(null);
        }
    }

    const currentImage =
        imagePreview ?? (item?.image ? `/storage/${item.image}` : null);

    return (
        <>
            <Head title={item ? 'Edit report' : 'Report lost or found item'} />

            <div className="mx-auto max-w-xl p-4">
                <h1 className="mb-2 text-2xl font-semibold">
                    {item ? 'Edit report' : 'Report a lost or found item'}
                </h1>

                <p className="mb-6 text-sm text-muted-foreground">
                    Your report will be reviewed by an admin before appearing
                    publicly.
                </p>

                <form onSubmit={submit} className="grid gap-5">
                    {/* Report type */}
                    <div className="grid gap-2">
                        <Label htmlFor="type">Report type</Label>
                        <select
                            id="type"
                            className={selectClass}
                            value={data.type}
                            onChange={(e) => setData('type', e.target.value)}
                        >
                            <option value="lost">I lost something</option>
                            <option value="found">I found something</option>
                        </select>
                        <InputError message={errors.type} />
                    </div>

                    {/* Item title */}
                    <div className="grid gap-2">
                        <Label htmlFor="title">Item name</Label>
                        <Input
                            id="title"
                            value={data.title}
                            onChange={(e) => setData('title', e.target.value)}
                            placeholder="e.g. Black wallet, Student ID card"
                        />
                        <InputError message={errors.title} />
                    </div>

                    {/* Description */}
                    <div className="grid gap-2">
                        <Label htmlFor="description">Description</Label>
                        <textarea
                            id="description"
                            rows={4}
                            className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs"
                            value={data.description}
                            onChange={(e) =>
                                setData('description', e.target.value)
                            }
                            placeholder="Describe the item. Include identifying details if possible."
                        />
                        <InputError message={errors.description} />
                    </div>

                    {/* Category */}
                    <div className="grid gap-2">
                        <Label htmlFor="category">Category</Label>
                        <select
                            id="category"
                            className={selectClass}
                            value={data.category}
                            onChange={(e) => setData('category', e.target.value)}
                        >
                            <option value="">Select a category...</option>
                            {categories.map((category) => (
                                <option key={category} value={category}>
                                    {category}
                                </option>
                            ))}
                        </select>
                        <InputError message={errors.category} />
                    </div>

                    {/* Location */}
                    <div className="grid gap-2">
                        <Label htmlFor="location">
                            {data.type === 'lost'
                                ? 'Where did you lose it?'
                                : 'Where did you find it?'}
                        </Label>
                        <Input
                            id="location"
                            value={data.location}
                            onChange={(e) =>
                                setData('location', e.target.value)
                            }
                            placeholder="e.g. BRACU Library, UB3"
                        />
                        <InputError message={errors.location} />
                    </div>

                    {/* Date */}
                    <div className="grid gap-2">
                        <Label htmlFor="event_date">
                            {data.type === 'lost'
                                ? 'Date lost'
                                : 'Date found'}
                        </Label>
                        <Input
                            id="event_date"
                            type="date"
                            max={new Date().toISOString().split('T')[0]}
                            value={data.event_date}
                            onChange={(e) =>
                                setData('event_date', e.target.value)
                            }
                        />
                        <InputError message={errors.event_date} />
                    </div>

                    {/* Optional image */}
                    <div className="grid gap-2">
                        <Label htmlFor="image">Item photo (optional)</Label>

                        <Input
                            id="image"
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={handleImageChange}
                        />

                        <p className="text-sm text-muted-foreground">
                            Upload JPG, JPEG, PNG, or WEBP. Maximum size: 5 MB.
                        </p>

                        <InputError message={errors.image} />

                        {currentImage && (
                            <div className="mt-2">
                                <p className="mb-2 text-sm font-medium">
                                    Image preview
                                </p>
                                <img
                                    src={currentImage}
                                    alt="Item preview"
                                    className="h-48 w-full rounded-lg border object-cover"
                                />
                            </div>
                        )}
                    </div>

                    <Button
                        type="submit"
                        disabled={processing}
                        className="w-fit"
                    >
                        {processing
                            ? 'Submitting...'
                            : item
                              ? 'Save changes'
                              : 'Submit report'}
                    </Button>
                </form>
            </div>
        </>
    );
}

LostFoundForm.layout = {
    breadcrumbs: [
        { title: 'Lost & Found', href: '/lost-found' },
        { title: 'Report item', href: '/lost-found/create' },
    ],
};
