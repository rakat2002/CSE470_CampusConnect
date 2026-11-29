import { useForm } from '@inertiajs/react';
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
    // University items (listed by the admin) can have many units. Student items always have one.
    withQuantity: boolean;
    onDone: () => void;
}

// One form for listing a new item and for editing an existing one
export default function BorrowItemForm({ item, categories, maxDaysLimit, withQuantity, onDone }: Props) {
    const form = useForm<{
        name: string;
        category: string;
        description: string;
        max_borrow_days: number;
        total_quantity: number;
        image: File | null;
        _method?: string;
    }>({
        name: item?.name ?? '',
        category: item?.category ?? categories[0],
        description: item?.description ?? '',
        max_borrow_days: item?.max_borrow_days ?? 3,
        total_quantity: item?.total_quantity ?? 1,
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

    const error = (field: keyof typeof form.data) => form.errors[field] && <p className="text-sm text-destructive">{form.errors[field]}</p>;

    return (
        <form onSubmit={submit} className="grid gap-4 rounded-xl border bg-card p-5 shadow-sm md:grid-cols-2">
            <h3 className="text-lg font-semibold md:col-span-2">{item ? `Edit ${item.name}` : withQuantity ? 'Add a university item' : 'Lend one of your items'}</h3>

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
                <Label htmlFor="item-days">Maximum borrowing days (1 to {maxDaysLimit})</Label>
                <Input
                    id="item-days"
                    type="number"
                    min={1}
                    max={maxDaysLimit}
                    value={form.data.max_borrow_days}
                    onChange={(e) => form.setData('max_borrow_days', Number(e.target.value))}
                />
                {error('max_borrow_days')}
            </div>

            {withQuantity ? (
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

            <div className="grid gap-1 md:col-span-2">
                <Label htmlFor="item-image">Photo (optional, JPG, PNG or WEBP, max 2 MB). Without a photo, a category picture is shown.{item ? ' Leave empty to keep the current one.' : ''}</Label>
                <input
                    id="item-image"
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp"
                    onChange={(e) => form.setData('image', e.target.files?.[0] ?? null)}
                    className="text-sm file:mr-3 file:rounded-md file:border-0 file:bg-brand file:px-3 file:py-1.5 file:text-brand-foreground"
                />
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
