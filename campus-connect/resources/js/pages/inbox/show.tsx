
import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import type { FormEvent } from 'react';

type Person = {
    id: number;
    name: string;
    student_id: string;
};

type Listing = {
    id: number;
    name: string;
    price: string;
    status: string;
};

type LostFoundItem = {
    id: number;
    title: string;
    type: string;
};

type LostFoundClaim = {
    id: number;
    item: LostFoundItem;
};

type Message = {
    id: number;
    body: string;
    sender_id: number;
    created_at: string;
    sender: {
        id: number;
        name: string;
    };
};

type Conversation = {
    id: number;
    listing: Listing | null;
    lost_found_claim: LostFoundClaim | null;
    buyer: Person;
    seller: Person;
    messages: Message[];
};

type Props = {
    conversation: Conversation;
    currentUserId: number;
};

export default function ConversationShow({
    conversation,
    currentUserId,
}: Props) {
    const [body, setBody] = useState('');

    const otherPerson =
        conversation.buyer.id === currentUserId
            ? conversation.seller
            : conversation.buyer;

    const isLostFound =
        !conversation.listing && !!conversation.lost_found_claim;

    const itemTitle =
        conversation.listing?.name ??
        conversation.lost_found_claim?.item?.title ??
        'Conversation';

    function sendMessage(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();

        if (!body.trim()) return;

        router.post(
            `/inbox/${conversation.id}/messages`,
            { body: body.trim() },
            {
                preserveScroll: true,
                onSuccess: () => setBody(''),
            },
        );
    }

    return (
        <>
            <Head title={`Chat with ${otherPerson.name}`} />

            <div className="mx-auto flex max-w-4xl flex-col gap-4 p-4 sm:p-6">
                {/* Navigation */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                        type="button"
                        onClick={() => router.visit('/inbox')}
                        className="text-sm font-medium text-muted-foreground transition hover:text-primary"
                    >
                        ← Back to Inbox
                    </button>

                    <Link
                        href="/marketplace"
                        className="rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-muted"
                    >
                        Marketplace
                    </Link>
                </div>

                {/* Chat Header */}
                <div className="rounded-2xl border bg-card p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-xl font-bold">
                                {otherPerson.name}
                            </h1>

                            <p className="text-xs text-muted-foreground">
                                {otherPerson.student_id}
                            </p>
                        </div>

                        <div className="text-right">
                            <p className="text-sm font-medium">
                                {itemTitle}
                            </p>

                            {conversation.listing ? (
                                <p className="text-sm font-bold text-emerald-600">
                                    ৳{conversation.listing.price}
                                </p>
                            ) : (
                                <span className="text-xs font-medium text-primary">
                                    Lost & Found
                                </span>
                            )}

                            {isLostFound && (
                                <p className="text-xs text-muted-foreground">
                                    {conversation.lost_found_claim?.item?.type}
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Messages */}
                <div className="min-h-[400px] space-y-4 rounded-2xl border bg-muted/20 p-4">
                    {conversation.messages.length === 0 ? (
                        <div className="py-24 text-center">
                            <div className="text-4xl">💬</div>

                            <p className="mt-3 font-medium">
                                Start your conversation
                            </p>

                            <p className="mt-1 text-sm text-muted-foreground">
                                {isLostFound
                                    ? 'Discuss the found item and verify ownership with each other.'
                                    : 'Discuss the item and arrange a campus meeting.'}
                            </p>
                        </div>
                    ) : (
                        conversation.messages.map((message) => {
                            const isMine =
                                message.sender_id === currentUserId;

                            return (
                                <div
                                    key={message.id}
                                    className={`flex ${
                                        isMine
                                            ? 'justify-end'
                                            : 'justify-start'
                                    }`}
                                >
                                    <div
                                        className={`max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[70%] ${
                                            isMine
                                                ? 'bg-primary text-primary-foreground'
                                                : 'border bg-card'
                                        }`}
                                    >
                                        <p className="mb-1 text-xs font-semibold opacity-75">
                                            {isMine
                                                ? 'You'
                                                : message.sender.name}
                                        </p>

                                        <p className="break-words text-sm">
                                            {message.body}
                                        </p>

                                        <p className="mt-2 text-right text-[10px] opacity-70">
                                            {new Date(
                                                message.created_at,
                                            ).toLocaleString()}
                                        </p>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* Send Message */}
                <form
                    onSubmit={sendMessage}
                    className="flex items-end gap-2 rounded-2xl border bg-card p-3"
                >
                    <textarea
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        placeholder="Write a message..."
                        rows={2}
                        maxLength={2000}
                        className="min-h-[48px] flex-1 resize-none rounded-lg border bg-background p-3 text-sm outline-none focus:ring-2 focus:ring-primary"
                    />

                    <button
                        type="submit"
                        disabled={!body.trim()}
                        className="rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        Send
                    </button>
                </form>

                <p className="text-center text-xs text-muted-foreground">
                    {isLostFound
                        ? 'Communicate with the other student to verify ownership and arrange a safe item handover.'
                        : 'Arrange a safe in-person meeting on campus. Payment is made directly between buyer and seller.'}
                </p>
            </div>
        </>
    );
}

ConversationShow.layout = {
    breadcrumbs: [{ title: 'My Inbox', href: '/inbox' }],
};
