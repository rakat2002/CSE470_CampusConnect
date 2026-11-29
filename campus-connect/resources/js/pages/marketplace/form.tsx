
import { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Listing = {
    id: number;
    name: string;
    description: string;
    price: string;
    category: string;
    condition: string;
    image?: string | null;
};

type Props = {
    listing: Listing | null;
    categories: string[];
    conditions: string[];
};

const selectClass =
    'h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs';

export default function ListingForm({ listing, categories, conditions }: Props) {
    const [imagePreview, setImagePreview] = useState<string | null>(null);

    const { data, setData, transform, post, processing, errors } = useForm({
        name: listing?.name ?? '',
        description: listing?.description ?? '',
        price: listing?.price ?? '',
        category: listing?.category ?? '',
        condition: listing?.condition ?? '',
        image: null as File | null,
    });
function submit(e: FormEvent) {
    e.preventDefault();

    transform((formData) => ({
        ...formData,
        _method: listing ? 'put' : 'post',
    }));

    post(
        listing ? `/marketplace/${listing.id}` : '/marketplace',
        {
            forceFormData: true,
            onSuccess: () => {
                console.log('Listing submitted successfully!');
            },
            onError: (errors) => {
                console.log('Submission errors:', errors);
            },
        },
    );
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

    const currentImage = imagePreview
        ?? (listing?.image ? `/storage/${listing.image}` : null);

    return (
        <>
            <Head title={listing ? 'Edit listing' : 'Sell an item'} />

            <div className="max-w-xl p-4">
                <h1 className="mb-6 text-2xl font-semibold">
                    {listing ? 'Edit listing' : 'Sell an item'}
                </h1>

                <form onSubmit={submit} className="grid gap-5">

                    {/* Item name */}
                    <div className="grid gap-2">
                        <Label htmlFor="name">Item name</Label>
                        <Input
                            id="name"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            placeholder="e.g. Scientific calculator"
                        />
                        <InputError message={errors.name} />
                    </div>

                    {/* Description */}
                    <div className="grid gap-2">
                        <Label htmlFor="description">Description</Label>
                        <textarea
                            id="description"
                            rows={4}
                            className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs"
                            value={data.description}
                            onChange={(e) => setData('description', e.target.value)}
                            placeholder="Condition details, why you're selling, etc."
                        />
                        <InputError message={errors.description} />
                    </div>

                    {/* Price */}
                    <div className="grid gap-2">
                        <Label htmlFor="price">Price (৳)</Label>
                        <Input
                            id="price"
                            type="number"
                            step="0.01"
                            value={data.price}
                            onChange={(e) => setData('price', e.target.value)}
                        />
                        <InputError message={errors.price} />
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
                            <option value="">Select...</option>
                            {categories.map((c) => (
                                <option key={c} value={c}>
                                    {c}
                                </option>
                            ))}
                        </select>
                        <InputError message={errors.category} />
                    </div>

                    {/* Condition */}
                    <div className="grid gap-2">
                        <Label htmlFor="condition">Condition</Label>
                        <select
                            id="condition"
                            className={selectClass}
                            value={data.condition}
                            onChange={(e) => setData('condition', e.target.value)}
                        >
                            <option value="">Select...</option>
                            {conditions.map((c) => (
                                <option key={c} value={c}>
                                    {c}
                                </option>
                            ))}
                        </select>
                        <InputError message={errors.condition} />
                    </div>

                    {/* Product image upload */}
                    <div className="grid gap-2">
                        <Label htmlFor="image">Product photo</Label>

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
                                    alt="Product preview"
                                    className="h-48 w-full rounded-lg border object-cover"
                                />
                            </div>
                        )}
                    </div>

                    {/* Submit */}
                    <Button
                        type="submit"
                        disabled={processing}
                        className="w-fit"
                    >
                        {processing
                            ? 'Saving...'
                            : listing
                                ? 'Save changes'
                                : 'Post listing'}
                    </Button>
                </form>
            </div>
        </>
    );
}

ListingForm.layout = {
    breadcrumbs: [
        { title: 'Sell / Edit item', href: '/marketplace/mine' },
    ],
};
