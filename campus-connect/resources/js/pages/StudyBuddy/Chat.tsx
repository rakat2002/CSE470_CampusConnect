
import { Head, router, useForm } from '@inertiajs/react';
import { useEffect, useRef } from 'react';
import type { FormEvent } from 'react';
import { ArrowLeft, Send } from 'lucide-react';

type ChatUser = {
    id: number;
    name: string;
    student_id: string | null;
    department: string | null;
    profile_picture: string | null;
};

type ChatMessage = {
    id: number;
    connection_id: number;
    sender_id: number;
    body: string;
    created_at: string;
    sender: {
        id: number;
        name: string;
        profile_picture: string | null;
    };
};

type Props = {
    connection: number;
    currentUserId: number;
    otherUser: ChatUser;
    messages: ChatMessage[];
};

export default function Chat({
    connection,
    currentUserId,
    otherUser,
    messages,
}: Props) {
    const bottomRef = useRef<HTMLDivElement>(null);

    const { data, setData, post, processing, reset } = useForm({
        body: '',
    });

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    function sendMessage(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();

        if (!data.body.trim()) return;

        post(`/study-buddy/chat/${connection}/messages`, {
            preserveScroll: true,
            onSuccess: () => reset('body'),
        });
    }

    function formatTime(date: string) {
        return new Date(date).toLocaleString([], {
            dateStyle: 'medium',
            timeStyle: 'short',
        });
    }

    return (
        <>
            <Head title={`Chat with ${otherUser.name}`} />

            <div className="mx-auto flex h-[calc(100vh-8rem)] max-w-5xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white text-gray-900 shadow-sm">

                {/* Chat Header */}
                <div className="flex items-center gap-3 border-b border-gray-200 bg-white p-4">
                    <button
                        type="button"
                        onClick={() => router.visit('/study-buddy')}
                        className="rounded-lg p-2 text-gray-700 transition hover:bg-gray-100"
                    >
                        <ArrowLeft size={20} />
                    </button>

                    <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-blue-100 font-bold text-blue-700">
                        {otherUser.profile_picture ? (
                            <img
                                src={otherUser.profile_picture}
                                alt={otherUser.name}
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            otherUser.name
                                .split(' ')
                                .map((part) => part[0])
                                .join('')
                                .slice(0, 2)
                                .toUpperCase()
                        )}
                    </div>

                    <div>
                        <h1 className="font-semibold text-gray-900">
                            {otherUser.name}
                        </h1>
                        <p className="text-xs font-medium text-green-700">
                            Connected Study Buddy
                        </p>
                    </div>
                </div>

                {/* Messages */}
                <div className="flex-1 space-y-4 overflow-y-auto bg-gray-50 p-4 sm:p-6">
                    {messages.length === 0 ? (
                        <div className="flex h-full flex-col items-center justify-center text-center">
                            <div className="mb-3 rounded-full bg-blue-100 p-4 text-blue-600">
                                <Send size={25} />
                            </div>

                            <h2 className="font-semibold text-gray-900">
                                Start your study conversation
                            </h2>

                            <p className="mt-1 text-sm text-gray-600">
                                Send your first message to {otherUser.name}.
                            </p>
                        </div>
                    ) : (
                        messages.map((message) => {
                            const isMine =
                                message.sender_id === currentUserId;

                            return (
                                <div
                                    key={message.id}
                                    className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                                >
                                    <div
                                        className={`max-w-[80%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[65%] ${
                                            isMine
                                                ? 'rounded-br-md bg-blue-600 text-white'
                                                : 'rounded-bl-md border border-gray-200 bg-white text-gray-900'
                                        }`}
                                    >
                                        <p className={`whitespace-pre-wrap break-words text-sm ${
                                            isMine ? 'text-white' : 'text-gray-900'
                                        }`}>
                                            {message.body}
                                        </p>

                                        <p
                                            className={`mt-2 text-right text-[10px] font-medium ${
                                                isMine
                                                    ? 'text-blue-100'
                                                    : 'text-gray-600'
                                            }`}
                                        >
                                            {formatTime(message.created_at)}
                                        </p>
                                    </div>
                                </div>
                            );
                        })
                    )}

                    <div ref={bottomRef} />
                </div>

                {/* Message Input */}
                <form
                    onSubmit={sendMessage}
                    className="flex items-end gap-3 border-t border-gray-200 bg-white p-4"
                >
                    <textarea
                        value={data.body}
                        onChange={(e) => setData('body', e.target.value)}
                        placeholder="Write a message..."
                        rows={1}
                        maxLength={5000}
                        className="max-h-32 min-h-11 flex-1 resize-y rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder:text-gray-500 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />

                    <button
                        type="submit"
                        disabled={processing || !data.body.trim()}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Send size={18} />
                    </button>
                </form>
            </div>
        </>
    );
}
