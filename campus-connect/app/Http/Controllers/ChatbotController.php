<?php

namespace App\Http\Controllers;

use App\Models\ChatbotConversation;
use App\Models\ChatbotDocument;
use App\Models\ChatbotMessage;
use App\Models\ChatbotSetting;
use App\Services\DocumentTextExtractor;
use App\Services\GeminiChatbotService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class ChatbotController extends Controller
{
    public function __construct(private readonly GeminiChatbotService $chatbot) {}

    public function index(Request $request)
    {
        $user = $request->user();
        $activeId = $request->query('conversation');

        $conversations = ChatbotConversation::where('user_id', $user->id)
            ->latest('updated_at')
            ->get(['id', 'title', 'updated_at']);

        $activeConversation = $activeId
            ? ChatbotConversation::where('user_id', $user->id)->with('messages')->find($activeId)
            : $conversations->first()?->load('messages');

        $dailyLimit = (int) ChatbotSetting::getValue('daily_question_limit', '20');
        $usedToday = ChatbotMessage::where('role', 'user')
            ->whereHas('conversation', fn ($q) => $q->where('user_id', $user->id))
            ->whereDate('created_at', today())
            ->count();

        $approvedDocsCount = ChatbotDocument::where('status', 'approved')->where('is_active', true)->count();

        return Inertia::render('Chatbot/Index', [
            'conversations' => $conversations->map(fn ($c) => [
                'id' => $c->id,
                'title' => $c->title,
                'updated_at' => $c->updated_at?->diffForHumans(),
            ]),
            'activeConversation' => $activeConversation ? [
                'id' => $activeConversation->id,
                'title' => $activeConversation->title,
                'messages' => $activeConversation->messages->map(fn (ChatbotMessage $m) => [
                    'id' => $m->id,
                    'role' => $m->role,
                    'content' => $m->content,
                    'source_titles' => $m->source_titles ?? [],
                    'used_fallback' => $m->used_fallback,
                    'feedback' => $m->feedback,
                    'is_reported' => $m->is_reported,
                    'created_at' => $m->created_at?->format('h:i A'),
                ]),
            ] : null,
            'quota' => [
                'limit' => $dailyLimit,
                'used' => $usedToday,
                'remaining' => max(0, $dailyLimit - $usedToday),
            ],
            'approvedDocsCount' => $approvedDocsCount,
            'hasGeminiKey' => $this->chatbot->hasApiKey(),
            'enabled' => ChatbotSetting::getValue('enabled', '1') === '1',
            'isAdmin' => $user->role === 'admin',
        ]);
    }

    public function newConversation(Request $request)
    {
        $conv = ChatbotConversation::create([
            'user_id' => $request->user()->id,
            'title' => 'New Conversation',
        ]);

        return redirect()->route('chatbot.index', ['conversation' => $conv->id]);
    }

    public function ask(Request $request)
    {
        $user = $request->user();

        if (ChatbotSetting::getValue('enabled', '1') !== '1') {
            return back()->withErrors(['message' => 'The Campus AI Chatbot is currently paused by an administrator.']);
        }

        $validated = $request->validate([
            'message' => 'required|string|min:2|max:1500',
            'conversation_id' => 'nullable|integer',
        ]);

        $rateKey = "chatbot-ask:{$user->id}";
        if (RateLimiter::tooManyAttempts($rateKey, 15)) {
            $seconds = RateLimiter::availableIn($rateKey);

            return back()->withErrors([
                'message' => "You're sending messages a bit too fast. Please wait {$seconds} seconds before trying again.",
            ]);
        }
        RateLimiter::hit($rateKey, 60);

        $dailyLimit = (int) ChatbotSetting::getValue('daily_question_limit', '20');
        $usedToday = ChatbotMessage::where('role', 'user')
            ->whereHas('conversation', fn ($q) => $q->where('user_id', $user->id))
            ->whereDate('created_at', today())
            ->count();

        if ($usedToday >= $dailyLimit) {
            return back()->withErrors([
                'message' => "Daily question limit reached ({$dailyLimit}/day). Please try again tomorrow.",
            ]);
        }

        $conversation = null;
        if (! empty($validated['conversation_id'])) {
            $conversation = ChatbotConversation::where('user_id', $user->id)->find($validated['conversation_id']);
        }

        if (! $conversation) {
            $conversation = ChatbotConversation::create([
                'user_id' => $user->id,
                'title' => Str::limit($validated['message'], 48),
            ]);
        } elseif ($conversation->title === 'New Conversation') {
            $conversation->update(['title' => Str::limit($validated['message'], 48)]);
        }

        // Load bounded recent history BEFORE inserting the current message (no private student metadata sent)
        $history = $conversation->messages()
            ->latest('id')
            ->limit(10)
            ->get()
            ->reverse()
            ->map(fn (ChatbotMessage $m) => ['role' => $m->role, 'content' => $m->content])
            ->values()
            ->all();

        ChatbotMessage::create([
            'conversation_id' => $conversation->id,
            'role' => 'user',
            'content' => $validated['message'],
        ]);

        $reply = $this->chatbot->answer($validated['message'], $history);

        ChatbotMessage::create([
            'conversation_id' => $conversation->id,
            'role' => 'assistant',
            'content' => $reply['content'],
            'source_document_ids' => $reply['source_document_ids'],
            'source_titles' => $reply['source_titles'],
            'used_fallback' => $reply['used_fallback'],
        ]);

        $conversation->touch();

        return redirect()->route('chatbot.index', ['conversation' => $conversation->id]);
    }

    public function destroyConversation(Request $request, ChatbotConversation $conversation)
    {
        abort_if((int) $conversation->user_id !== (int) $request->user()->id, 403);
        $conversation->messages()->delete();
        $conversation->delete();

        return redirect()->route('chatbot.index')->with('success', 'Conversation deleted.');
    }

    public function clearHistory(Request $request)
    {
        $convIds = ChatbotConversation::where('user_id', $request->user()->id)->pluck('id');
        if ($convIds->isNotEmpty()) {
            ChatbotMessage::whereIn('conversation_id', $convIds)->delete();
            ChatbotConversation::whereIn('id', $convIds)->delete();
        }

        return redirect()->route('chatbot.index')->with('success', 'All chat history cleared.');
    }

    public function feedback(Request $request, ChatbotMessage $message)
    {
        abort_if((int) $message->conversation?->user_id !== (int) $request->user()->id, 403);
        abort_if($message->role !== 'assistant', 422);

        $validated = $request->validate([
            'feedback' => ['required', Rule::in(['helpful', 'unhelpful'])],
        ]);

        $message->update(['feedback' => $validated['feedback']]);

        return back();
    }

    public function report(Request $request, ChatbotMessage $message)
    {
        abort_if((int) $message->conversation?->user_id !== (int) $request->user()->id, 403);
        abort_if($message->role !== 'assistant', 422);

        $validated = $request->validate([
            'reason' => 'required|string|min:5|max:500',
        ]);

        $message->update([
            'is_reported' => true,
            'report_reason' => $validated['reason'],
            'reported_at' => now(),
        ]);

        return back()->with('success', 'Answer reported for admin review.');
    }

    // --- Admin Knowledge Base & Review ---

    public function adminIndex()
    {
        $documents = ChatbotDocument::with(['uploader:id,name', 'approver:id,name'])
            ->latest()
            ->get()
            ->map(fn (ChatbotDocument $d) => [
                'id' => $d->id,
                'title' => $d->title,
                'category' => $d->category,
                'original_filename' => $d->original_filename,
                'file_type' => $d->file_type,
                'excerpt' => Str::limit($d->extracted_text, 220),
                'extracted_text' => $d->extracted_text,
                'status' => $d->status,
                'is_active' => $d->is_active,
                'uploader' => $d->uploader?->name ?? 'Admin',
                'approver' => $d->approver?->name,
                'approved_at' => $d->approved_at?->format('M d, Y'),
                'created_at' => $d->created_at?->format('M d, Y'),
            ]);

        $flaggedMessages = ChatbotMessage::with('conversation.user:id,name,student_id')
            ->where(function ($q) {
                $q->where('is_reported', true)->orWhere('feedback', 'unhelpful');
            })
            ->latest()
            ->limit(100)
            ->get()
            ->map(fn (ChatbotMessage $m) => [
                'id' => $m->id,
                'content' => $m->content,
                'source_titles' => $m->source_titles ?? [],
                'feedback' => $m->feedback,
                'is_reported' => $m->is_reported,
                'report_reason' => $m->report_reason,
                'user_name' => $m->conversation?->user?->name ?? 'Student',
                'created_at' => $m->created_at?->format('M d, Y H:i'),
            ]);

        $settings = [
            'daily_question_limit' => (int) ChatbotSetting::getValue('daily_question_limit', '20'),
            'gemini_model' => ChatbotSetting::getValue('gemini_model', config('services.gemini.model', 'gemini-3.5-flash-lite')),
            'enabled' => ChatbotSetting::getValue('enabled', '1') === '1',
        ];

        return Inertia::render('Chatbot/Admin', [
            'documents' => $documents,
            'flaggedMessages' => $flaggedMessages,
            'categories' => ChatbotDocument::CATEGORIES,
            'settings' => $settings,
            'hasGeminiKey' => $this->chatbot->hasApiKey(),
        ]);
    }

    public function storeDocument(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:200',
            'category' => ['required', Rule::in(ChatbotDocument::CATEGORIES)],
            'document_file' => 'nullable|file|mimes:txt,pdf|max:10240',
            'manual_text' => 'nullable|string|max:50000',
        ]);

        if (! $request->hasFile('document_file') && empty(trim((string) ($validated['manual_text'] ?? '')))) {
            return back()->withErrors(['document_file' => 'Please upload a PDF/TXT file or enter document text.']);
        }

        $filePath = null;
        $origName = null;
        $fileType = 'txt';
        $extractedText = trim((string) ($validated['manual_text'] ?? ''));

        if ($request->hasFile('document_file')) {
            $file = $request->file('document_file');
            $origName = $file->getClientOriginalName();
            $fileType = strtolower($file->getClientOriginalExtension()) === 'pdf' ? 'pdf' : 'txt';
            $filePath = $file->store('chatbot-docs', 'local');

            $extracted = DocumentTextExtractor::extract(Storage::disk('local')->path($filePath), $fileType);
            if ($extracted !== '') {
                $extractedText = $extracted;
            }
        }

        if ($extractedText === '') {
            return back()->withErrors([
                'document_file' => 'Could not extract readable text from this file (scanned image PDFs need text pasted manually).',
            ]);
        }

        ChatbotDocument::create([
            'uploaded_by' => $request->user()->id,
            'title' => $validated['title'],
            'category' => $validated['category'],
            'file_path' => $filePath,
            'original_filename' => $origName,
            'file_type' => $fileType,
            'extracted_text' => $extractedText,
            'status' => 'pending',
            'is_active' => true,
        ]);

        return back()->with('success', 'Document uploaded and awaiting approval before chatbot use.');
    }

    public function updateDocumentStatus(Request $request, ChatbotDocument $document)
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(['approved', 'rejected', 'pending'])],
        ]);

        $document->update([
            'status' => $validated['status'],
            'approved_by' => $validated['status'] === 'approved' ? $request->user()->id : null,
            'approved_at' => $validated['status'] === 'approved' ? now() : null,
        ]);

        return back()->with('success', "Document marked as {$validated['status']}.");
    }

    public function updateDocument(Request $request, ChatbotDocument $document)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:200',
            'category' => ['required', Rule::in(ChatbotDocument::CATEGORIES)],
            'extracted_text' => 'required|string|min:10|max:50000',
            'is_active' => 'required|boolean',
        ]);

        $document->update($validated);

        return back()->with('success', 'Document updated.');
    }

    public function destroyDocument(ChatbotDocument $document)
    {
        if ($document->file_path) {
            Storage::disk('local')->delete($document->file_path);
        }
        $document->delete();

        return back()->with('success', 'Document removed from knowledge base.');
    }

    public function updateSettings(Request $request)
    {
        $validated = $request->validate([
            'daily_question_limit' => 'required|integer|min:1|max:500',
            'gemini_model' => 'required|string|max:80',
            'enabled' => 'required|boolean',
        ]);

        ChatbotSetting::setValue('daily_question_limit', (string) $validated['daily_question_limit']);
        ChatbotSetting::setValue('gemini_model', $validated['gemini_model']);
        ChatbotSetting::setValue('enabled', $validated['enabled'] ? '1' : '0');

        return back()->with('success', 'Chatbot settings saved.');
    }
}
