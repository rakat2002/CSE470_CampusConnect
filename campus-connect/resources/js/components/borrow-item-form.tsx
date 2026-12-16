import { useForm } from '@inertiajs/react';
import { ImagePlus, X } from 'lucide-react';
import { useRef } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface EditableItem {
    id: number;
    name: string;
    category: string;
    description: string | null;
    total_quantity: number;
    max_borrow_days: number;
}

interface Props {
    item?: EditableItem;
    categories: string[];
    maxDaysLimit: number;
    // University items must allow at least this many days (one week)
    minUniversityDays: number;
    // University items (listed by the admin) can have many units. Student items always have one.
    withQuantity: boolean;
    // Admins are also students: when adding, they choose a university item or their own item
    canChooseOwner?: boolean;
    onDone: () => void;
}

// One form for listing a new item and for editing an existing one
export default function BorrowItemForm({ item, categories, maxDaysLimit, minUniversityDays, withQuantity, canChooseOwner = false, onDone }: Props) {
    const photoInput = useRef<HTMLInputElement>(null);

    const form = useForm<{
        name: string;
        category: string;
        description: string;
        max_borrow_days: number;
        total_quantity: number;
        owner_type: 'university' | 'student';
        image: File | null;
        _method?: string;
    }>({
        name: item?.name ?? '',
        category: item?.category ?? categories[0],
        description: item?.description ?? '',
        max_borrow_days: item?.max_borrow_days ?? minUniversityDays,
        total_quantity: item?.total_quantity ?? 1,
        owner_type: 'university',
        image: null,
        // File uploads must be sent as POST; Laravel reads _method to treat it as PATCH
        ...(item ? { _method: 'patch' } : {}),
    });

    function submit(event: FormEvent) {
        event.preventDefault();

        form.post(item ? `/borrow/items/${item.id}` : '/borrow/items', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: onDone,
        });
    }

    // A new item from an admin follows their choice; otherwise the page decides
    const hasQuantity = canChooseOwner && !item ? form.data.owner_type === 'university' : withQuantity;
    const minDays = hasQuantity ? minUniversityDays : 1;

    const error = (field: keyof typeof form.data) => form.errors[field] && <p className="text-sm text-destructive">{form.errors[field]}</p>;

    return (
        <form onSubmit={submit} className="grid gap-4 rounded-xl border bg-card p-5 shadow-sm md:grid-cols-2">
            <h3 className="text-lg font-semibold md:col-span-2">{item ? `Edit ${item.name}` : hasQuantity ? 'Add a university item' : 'Lend one of your items'}</h3>

            {canChooseOwner && !item && (
                <div className="grid gap-2 md:col-span-2">
                    <Label>Who owns this item?</Label>
                    <div className="flex flex-wrap gap-2">
                        {(
                            [
                                ['university', 'The university (many units)'],
                                ['student', 'Me, as a student (1 unit)'],
                            ] as const
                        ).map(([value, label]) => (
                            <button
                                key={value}
                                type="button"
                                onClick={() => form.setData('owner_type', value)}
                                className={`rounded-md border px-3 py-1.5 text-sm font-medium ${form.data.owner_type === value ? 'border-brand bg-brand text-brand-foreground' : 'hover:bg-brand-soft'}`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            <div className="grid gap-1">
                <Label htmlFor="item-name">Item name</Label>
                <Input id="item-name" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} placeholder="e.g. Casio fx-991EX calculator" />
                {error('name')}
            </div>

            <div className="grid gap-1">
                <Label htmlFor="item-category">Category</Label>
                <select
                    id="item-category"
                    value={form.data.category}
                    onChange={(e) => form.setData('category', e.target.value)}
                    className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
                >
                    {categories.map((category) => (
                        <option key={category} value={category}>
                            {category}
                        </option>
                    ))}
                </select>
                {error('category')}
            </div>

            <div className="grid gap-1 md:col-span-2">
                <Label htmlFor="item-description">Description (optional)</Label>
                <textarea
                    id="item-description"
                    rows={3}
                    value={form.data.description}
                    onChange={(e) => form.setData('description', e.target.value)}
                    placeholder="Condition, what is included, where to collect it"
                    className="rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs"
                />
                {error('description')}
            </div>

            <div className="grid gap-1">
                <Label htmlFor="item-days">
                    Maximum borrowing days ({minDays} to {maxDaysLimit})
                </Label>
                <Input
                    id="item-days"
                    type="number"
                    min={minDays}
                    max={maxDaysLimit}
                    value={form.data.max_borrow_days}
                    onChange={(e) => form.setData('max_borrow_days', Number(e.target.value))}
                />
                {hasQuantity && <p className="text-xs text-muted-foreground">University items can be kept for at least one week.</p>}
                {error('max_borrow_days')}
            </div>

            {hasQuantity ? (
                <div className="grid gap-1">
                    <Label htmlFor="item-quantity">Total units</Label>
                    <Input
                        id="item-quantity"
                        type="number"
                        min={1}
                        max={100}
                        value={form.data.total_quantity}
                        onChange={(e) => form.setData('total_quantity', Number(e.target.value))}
                    />
                    {error('total_quantity')}
                </div>
            ) : (
                <p className="self-end text-sm text-muted-foreground">Student items are lent one at a time (quantity 1).</p>
            )}

            <div className="grid gap-2 md:col-span-2">
                <Label>Photo (optional)</Label>
                <input ref={photoInput} type="file" accept=".jpg,.jpeg,.png,.webp" className="hidden" onChange={(e) => form.setData('image', e.target.files?.[0] ?? null)} />
                <div className="flex flex-wrap items-center gap-3 rounded-lg border border-dashed border-brand/40 p-3">
                    <Button type="button" variant="outline" className="border-brand/40 text-brand hover:bg-brand-soft" onClick={() => photoInput.current?.click()}>
                        <ImagePlus /> {form.data.image ? 'Choose another photo' : 'Choose photo'}
                    </Button>
                    {form.data.image ? (
                        <span className="flex items-center gap-2 text-sm">
                            <span className="font-medium">{form.data.image.name}</span>
                            <button
                                type="button"
                                aria-label="Remove photo"
                                className="text-muted-foreground hover:text-destructive"
                                onClick={() => {
                                    form.setData('image', null);
                                    if (photoInput.current) photoInput.current.value = '';
                                }}
                            >
                                <X className="size-4" />
                            </button>
                        </span>
                    ) : (
                        <span className="text-sm text-muted-foreground">{item ? 'No new photo: the current one is kept' : 'No photo: a category picture is shown'}</span>
                    )}
                </div>
                <p className="text-xs text-muted-foreground">Allowed: JPG, PNG or WEBP · up to 2 MB</p>
                {error('image')}
            </div>

            <div className="flex gap-2 md:col-span-2">
                <Button type="submit" disabled={form.processing} className="bg-brand text-brand-foreground hover:bg-brand/90">
                    {item ? 'Save changes' : 'List item'}
                </Button>
                <Button type="button" variant="outline" onClick={onDone}>
                    Cancel
                </Button>
            </div>
        </form>
    );
}
