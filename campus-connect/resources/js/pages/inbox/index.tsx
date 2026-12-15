
import { Head, Link } from '@inertiajs/react';

type Person = {
    id: number;
    name: string;
    student_id: string;
};

type Listing = {
    id: number;
    name: string;
    price: string;
    image: string | null;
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
};

type Conversation = {
    id: number;
    listing: Listing | null;
    lost_found_claim: LostFoundClaim | null;
    buyer: Person;
    seller: Person;
    messages: Message[];
    updated_at: string;
};

type Props = {
    conversations: Conversation[];
    currentUserId: number;
};

export default function InboxIndex({
    conversations = [],
    currentUserId,
}: Props) {
    return (
        <>
            <Head title="My Inbox" />

            <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
                {/* Page Header */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold">My Inbox</h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            All your buyer, seller, and Lost & Found conversations in one place.
                        </p>
                    </div>

                    <Link
                        href="/marketplace"
                        className="rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-muted"
                    >
                        ← Back to Marketplace
                    </Link>
                </div>

                {/* Conversations */}
                <div className="overflow-hidden rounded-2xl border bg-card">
                    {conversations.length === 0 ? (
                        <div className="px-6 py-16 text-center">
                            <div className="text-5xl">💬</div>

                            <h2 className="mt-4 text-lg font-semibold">
                                No conversations yet
                            </h2>

                            <p className="mt-2 text-sm text-muted-foreground">
                                When you message a seller or someone claims your found item, conversations will appear here.
                            </p>

                            <Link
                                href="/marketplace"
                                className="mt-5 inline-block rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-90"
                            >
                                Explore Marketplace
                            </Link>
                        </div>
                    ) : (
                        <div className="divide-y">
                            {conversations.map((conversation) => {
                                const otherPerson =
                                    conversation.buyer.id === currentUserId
                                        ? conversation.seller
                                        : conversation.buyer;

                                const lastMessage =
                                    conversation.messages?.[0];

                                const itemName =
                                    conversation.listing?.name ??
                                    conversation.lost_found_claim?.item?.title ??
                                    'Conversation';

                                const isLostFound =
                                    !conversation.listing &&
                                    !!conversation.lost_found_claim;

                                return (
                                    <Link
                                        key={conversation.id}
                                        href={`/inbox/${conversation.id}`}
                                        className="flex items-center gap-4 p-4 transition hover:bg-muted/50"
                                    >
                                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xl">
                                            {isLostFound ? '🔎' : '💬'}
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <h3 className="font-semibold">
                                                    {otherPerson.name}
                                                </h3>

                                                <span className="text-xs text-muted-foreground">
                                                    {new Date(
                                                        conversation.updated_at,
                                                    ).toLocaleDateString()}
                                                </span>
                                            </div>

                                            <p className="truncate text-sm text-muted-foreground">
                                                {isLostFound
                                                    ? 'Lost & Found: '
                                                    : 'Marketplace: '}
                                                {itemName}
                                            </p>

                                            <p className="mt-1 truncate text-sm">
                                                {lastMessage
                                                    ? lastMessage.body
                                                    : 'Start the conversation...'}
                                            </p>
                                        </div>

                                        <span className="text-muted-foreground">
                                            →
                                        </span>
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}

InboxIndex.layout = {
    breadcrumbs: [{ title: 'My Inbox', href: '/inbox' }],
};
