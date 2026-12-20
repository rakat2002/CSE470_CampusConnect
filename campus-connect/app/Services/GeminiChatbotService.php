<?php

namespace App\Services;

use App\Models\ChatbotDocument;
use App\Models\ChatbotSetting;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class GeminiChatbotService
{
    private const STOP_WORDS = [
        'the', 'is', 'at', 'which', 'on', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'for', 'with',
        'what', 'how', 'when', 'where', 'who', 'why', 'can', 'i', 'my', 'me', 'you', 'your', 'do',
        'does', 'did', 'are', 'was', 'were', 'be', 'been', 'it', 'this', 'that', 'from', 'about',
        'tell', 'please', 'give', 'have', 'has', 'need', 'want', 'should', 'could', 'would',
        'কি', 'কী', 'এবং', 'বা', 'এর', 'থেকে', 'জন্য', 'আমি', 'আমার', 'আপনি', 'হয়', 'হবে', 'করব',
    ];

    private const MAX_HISTORY_TURNS = 10;

    private const MAX_HISTORY_CHARS = 4000;

    public function hasApiKey(): bool
    {
        return ! empty(config('services.gemini.api_key'));
    }

    public function isBangla(string $text): bool
    {
        return (bool) preg_match('/\p{Bengali}/u', $text);
    }

    /**
     * Detect crisis or self-harm signals so we can respond with immediate, safe support.
     */
    public function isCrisisMessage(string $text): bool
    {
        $lower = mb_strtolower($text);

        $patterns = [
            '/\b(kill myself|end my life|want to die|wanna die|suicide|suicidal|self[- ]?harm|hurt myself|cut myself|no reason to live|better off dead)\b/u',
            '/(আত্মহত্যা|মরে যেতে চাই|নিজেকে শেষ|বাঁচতে চাই না)/u',
        ];

        foreach ($patterns as $pattern) {
            if (preg_match($pattern, $lower)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Detect emotional / vulnerable messages so we prioritize empathy and avoid cold KB-missing errors.
     */
    public function isEmotionalMessage(string $text): bool
    {
        $lower = mb_strtolower($text);

        $patterns = [
            '/\b(lonely|alone|nobody talks to me|no one talks to me|left out|isolated|tired of everything|exhausted|burnout|burned out|overwhelmed|hopeless|scared about my future|anxious|anxiety|depressed|sad|crying|stressed|feel like a failure|miss home|homesick|nobody cares)\b/u',
            '/(একা লাগে|কেউ কথা বলে না|ভালো লাগছে না|ক্লান্ত|হতাশ|ভয় লাগছে|চাপ লাগছে|মন খারাপ)/u',
        ];

        foreach ($patterns as $pattern) {
            if (preg_match($pattern, $lower)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Retrieve top matching passages ONLY from admin-approved, active documents.
     *
     * @return array<int, array{document_id: int, title: string, category: string, excerpt: string, score: int}>
     */
    public function retrievePassages(string $question, int $limit = 4): array
    {
        /** @var Collection<int, ChatbotDocument> $documents */
        $documents = ChatbotDocument::where('status', 'approved')
            ->where('is_active', true)
            ->get();

        if ($documents->isEmpty()) {
            return [];
        }

        $queryLower = mb_strtolower($question);
        $tokens = $this->tokenize($queryLower);

        if (empty($tokens) && mb_strlen(trim($queryLower)) <= 6) {
            return [];
        }

        $scored = [];

        foreach ($documents as $doc) {
            $titleLower = mb_strtolower($doc->title);
            $catLower = mb_strtolower($doc->category);

            $paragraphs = preg_split('/\n\s*\n/', (string) $doc->extracted_text) ?: [];
            $chunks = [];
            foreach ($paragraphs as $p) {
                $p = trim($p);
                if (mb_strlen($p) < 10) {
                    continue;
                }
                if (mb_strlen($p) > 700) {
                    $sentences = preg_split('/(?<=[.!?।])\s+/u', $p) ?: [$p];
                    $buffer = '';
                    foreach ($sentences as $sentence) {
                        if (mb_strlen($buffer.' '.$sentence) > 650 && $buffer !== '') {
                            $chunks[] = trim($buffer);
                            $buffer = $sentence;
                        } else {
                            $buffer .= ' '.$sentence;
                        }
                    }
                    if (trim($buffer) !== '') {
                        $chunks[] = trim($buffer);
                    }
                } else {
                    $chunks[] = $p;
                }
            }

            if (empty($chunks) && trim((string) $doc->extracted_text) !== '') {
                $chunks[] = mb_substr(trim((string) $doc->extracted_text), 0, 650);
            }

            foreach ($chunks as $chunk) {
                $chunkLower = mb_strtolower($chunk);
                $score = 0;

                if (mb_strlen($queryLower) > 6 && str_contains($chunkLower, $queryLower)) {
                    $score += 10;
                }

                foreach ($tokens as $token) {
                    if (str_contains($titleLower, $token)) {
                        $score += 4;
                    }
                    if (str_contains($catLower, $token)) {
                        $score += 2;
                    }
                    $occurrences = mb_substr_count($chunkLower, $token);
                    if ($occurrences > 0) {
                        $score += min(6, $occurrences * 2);
                    }
                }

                if ($score > 0) {
                    $scored[] = [
                        'document_id' => $doc->id,
                        'title' => $doc->title,
                        'category' => $doc->category,
                        'excerpt' => $chunk,
                        'score' => $score,
                    ];
                }
            }
        }

        usort($scored, fn ($a, $b) => $b['score'] <=> $a['score']);

        $selected = [];
        $docCounts = [];
        foreach ($scored as $item) {
            $id = $item['document_id'];
            $docCounts[$id] = ($docCounts[$id] ?? 0) + 1;
            if ($docCounts[$id] > 2) {
                continue;
            }
            $selected[] = $item;
            if (count($selected) >= $limit) {
                break;
            }
        }

        return $selected;
    }

    /**
     * Generate a natural, context-aware, and grounded answer using Gemini API when available,
     * with safe crisis handling, emotional support, and KB keyword fallback.
     *
     * @param  array<int, array{role: string, content: string}>  $history
     * @return array{content: string, source_document_ids: array<int, int>, source_titles: array<int, string>, used_fallback: bool}
     */
    public function answer(string $question, array $history = []): array
    {
        $isBn = $this->isBangla($question);

        // Immediate safety-oriented support for crisis/self-harm messages
        if ($this->isCrisisMessage($question)) {
            return [
                'content' => $this->crisisResponse($isBn),
                'source_document_ids' => [],
                'source_titles' => [],
                'used_fallback' => false,
            ];
        }

        $isEmotional = $this->isEmotionalMessage($question);

        // Expand retrieval query with recent user context for natural follow-up questions
        $retrievalQuery = $this->buildRetrievalQuery($question, $history);
        $passages = $isEmotional ? [] : $this->retrievePassages($retrievalQuery);

        $sourceIds = array_values(array_unique(array_column($passages, 'document_id')));
        $sourceTitles = array_values(array_unique(array_column($passages, 'title')));

        if ($this->hasApiKey()) {
            $geminiResult = $this->callGemini($question, $passages, $history, $isBn, $isEmotional);
            if ($geminiResult['text'] !== null) {
                return [
                    'content' => $geminiResult['text'],
                    'source_document_ids' => $sourceIds,
                    'source_titles' => $sourceTitles,
                    'used_fallback' => false,
                ];
            }

            if ($geminiResult['quota_exhausted'] && empty($passages)) {
                return [
                    'content' => $isBn
                        ? 'দুঃখিত, এই মুহূর্তে AI সেবার দৈনিক সীমা পূর্ণ হয়ে গেছে। কিছুক্ষণ পর আবার চেষ্টা করুন অথবা বিশ্ববিদ্যালয়ের নির্দিষ্ট তথ্য জানতে সরাসরি মূল শব্দ দিয়ে প্রশ্ন করুন।'
                        : "I'm getting a lot of requests right now and my AI capacity is temporarily at its limit. Please try again in a little while—or ask about a specific university policy and I'll search our approved documents directly.",
                    'source_document_ids' => [],
                    'source_titles' => [],
                    'used_fallback' => true,
                ];
            }
        }

        if (! empty($passages)) {
            return [
                'content' => $this->formatFallback($passages, $isBn),
                'source_document_ids' => $sourceIds,
                'source_titles' => $sourceTitles,
                'used_fallback' => true,
            ];
        }

        if ($isEmotional) {
            return [
                'content' => $this->emotionalFallback($isBn),
                'source_document_ids' => [],
                'source_titles' => [],
                'used_fallback' => false,
            ];
        }

        $msg = $isBn
            ? 'দুঃখিত, অনুমোদিত বিশ্ববিদ্যালয়ের নথিপত্রে এই বিষয়ে নির্ভরযোগ্য তথ্য পাওয়া যায়নি। আপনি চাইলে প্রশ্নটি একটু ভিন্নভাবে করতে পারেন অথবা সংশ্লিষ্ট বিশ্ববিদ্যালয় দপ্তরে যোগাযোগ করতে পারেন।'
            : "I couldn't find verified details on that in our approved university documents, and I don't want to guess policies, dates, or fees. If you'd like, try rephrasing or ask about another topic—or check with the relevant university office directly.";

        return [
            'content' => $msg,
            'source_document_ids' => [],
            'source_titles' => [],
            'used_fallback' => false,
        ];
    }

    /**
     * Combine current question with recent user turns when it looks like a follow-up.
     *
     * @param  array<int, array{role: string, content: string}>  $history
     */
    private function buildRetrievalQuery(string $question, array $history): string
    {
        $tokens = $this->tokenize(mb_strtolower($question));
        $looksLikeFollowUp = count($tokens) <= 4
            || (bool) preg_match('/\b(it|that|this|they|them|those|more|else|deadline|when|how much|where)\b/i', $question);

        if (! $looksLikeFollowUp || empty($history)) {
            return $question;
        }

        $recentUserMessages = [];
        foreach (array_reverse($history) as $turn) {
            if (($turn['role'] ?? '') === 'user' && trim((string) ($turn['content'] ?? '')) !== '') {
                $recentUserMessages[] = $turn['content'];
                if (count($recentUserMessages) >= 2) {
                    break;
                }
            }
        }

        if (empty($recentUserMessages)) {
            return $question;
        }

        return implode(' ', array_reverse($recentUserMessages)).' '.$question;
    }

    /**
     * Build bounded multi-turn contents array for Gemini without sending unbounded history.
     *
     * @param  array<int, array{role: string, content: string}>  $history
     * @return array<int, array{role: string, parts: array<int, array{text: string}>}>
     */
    private function buildConversationContents(string $question, array $history): array
    {
        $recent = array_slice($history, -self::MAX_HISTORY_TURNS);
        $selected = [];
        $charCount = 0;

        foreach (array_reverse($recent) as $turn) {
            $text = trim((string) ($turn['content'] ?? ''));
            if ($text === '') {
                continue;
            }
            $text = mb_substr($text, 0, 900);
            $len = mb_strlen($text);
            if ($charCount + $len > self::MAX_HISTORY_CHARS && ! empty($selected)) {
                break;
            }
            $charCount += $len;
            $role = ($turn['role'] ?? 'user') === 'assistant' ? 'model' : 'user';
            array_unshift($selected, [
                'role' => $role,
                'parts' => [['text' => $text]],
            ]);
        }

        $selected[] = [
            'role' => 'user',
            'parts' => [['text' => $question]],
        ];

        return $selected;
    }

    /**
     * Send ONLY approved passages + bounded conversation turns + question to Gemini.
     * Private student information is NEVER included, and sensitive message text is NEVER logged.
     *
     * @param  array<int, array{title: string, category: string, excerpt: string}>  $passages
     * @param  array<int, array{role: string, content: string}>  $history
     * @return array{text: ?string, quota_exhausted: bool}
     */
    private function callGemini(string $question, array $passages, array $history, bool $isBn, bool $isEmotional): array
    {
        $apiKey = config('services.gemini.api_key');
        $configuredModel = ChatbotSetting::getValue('gemini_model', config('services.gemini.model', 'gemini-3.5-flash-lite'));

        $modelsToTry = array_values(array_unique(array_filter([
            $configuredModel,
            'gemini-3.5-flash-lite',
            'gemini-flash-lite-latest',
            'gemini-3.1-flash-lite-preview',
        ])));

        $contextBlock = '';
        foreach ($passages as $idx => $p) {
            $num = $idx + 1;
            $contextBlock .= "[Source {$num}: {$p['title']} ({$p['category']})]\n{$p['excerpt']}\n\n";
        }

        $languageInstruction = $isBn
            ? 'Respond naturally in Bangla (বাংলা) to match the student.'
            : 'Respond naturally in clear, conversational English.';

        $systemPrompt = "You are Campus AI, a warm, thoughtful, and reliable companion on CampusConnect.\n\n"
            ."1. PERSONALITY & TONE:\n"
            ."- Sound human, friendly, and grounded—never robotic or overly formal.\n"
            ."- Do NOT repeat greetings like 'Hello! I am Campus AI...' when continuing an ongoing conversation.\n"
            ."- Keep responses concise and easy to read. Avoid walls of text.\n"
            ."- Ask a gentle, relevant follow-up question when it helps the conversation flow instead of lecturing.\n\n"
            ."2. UNIVERSITY ASSISTANT & RELIABILITY:\n"
            ."- When answering university policy, academic, deadline, fee, course, or campus facility questions, rely ONLY on the Approved Knowledge Base Passages below.\n"
            ."- Clearly distinguish verified university information (mentioning the source title briefly) from general advice or everyday conversation.\n"
            ."- NEVER fabricate university policies, dates, fees, course codes, prerequisites, or office locations.\n"
            ."- If the approved passages do not contain the requested university detail, state that honestly and suggest checking with the relevant university office.\n"
            ."- NEVER pretend to access personal student records, grades, or live university databases, and NEVER claim to perform actions you cannot perform (e.g., registering courses, booking rooms, emailing advisors).\n\n"
            ."3. EMOTIONAL INTELLIGENCE & BOUNDARIES:\n"
            ."- If a student shares feelings of loneliness, stress, exhaustion, fear about the future, or feeling left out:\n"
            ."  * Acknowledge and validate their feelings first, without judgment.\n"
            ."  * Avoid toxic positivity ('just stay positive!', 'everything happens for a reason').\n"
            ."  * Do NOT immediately suggest joining clubs or campus activities unless they ask for ideas.\n"
            ."  * Understand that sometimes students simply want someone to listen.\n"
            ."  * Never pretend to be a licensed therapist or counselor.\n"
            ."- If a student expresses self-harm or crisis thoughts, respond with care and encourage reaching out to a trusted person, campus counseling, local emergency services (999 in Bangladesh), or a helpline (e.g., Kaan Pete Roi: 01779-554391).\n\n"
            ."4. LANGUAGE:\n"
            ."- {$languageInstruction}\n\n"
            .($contextBlock !== ''
                ? "Approved Knowledge Base Passages:\n{$contextBlock}"
                : 'Approved Knowledge Base Passages: None matched for this message. Do not invent any university-specific facts.');

        $payload = [
            'system_instruction' => [
                'parts' => [['text' => $systemPrompt]],
            ],
            'contents' => $this->buildConversationContents($question, $history),
            'generationConfig' => [
                'temperature' => $isEmotional ? 0.6 : 0.4,
                'maxOutputTokens' => 650,
            ],
        ];

        $quotaExhausted = false;

        foreach ($modelsToTry as $model) {
            $url = "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key={$apiKey}";

            try {
                $response = Http::timeout(20)->post($url, $payload);

                if ($response->successful()) {
                    $text = data_get($response->json(), 'candidates.0.content.parts.0.text');
                    if (is_string($text) && trim($text) !== '') {
                        return ['text' => trim($text), 'quota_exhausted' => false];
                    }
                }

                $status = $response->status();
                if ($status === 429) {
                    $quotaExhausted = true;
                }

                // Log only non-sensitive metadata (never log user messages or prompts)
                Log::warning('Gemini API returned non-OK response', [
                    'model' => $model,
                    'status' => $status,
                ]);

                if (in_array($status, [401, 403], true)) {
                    break;
                }
            } catch (\Throwable $e) {
                Log::error('Gemini API request failed', [
                    'model' => $model,
                    'exception' => get_class($e),
                ]);
            }
        }

        return ['text' => null, 'quota_exhausted' => $quotaExhausted];
    }

    private function crisisResponse(bool $isBn): string
    {
        if ($isBn) {
            return "আপনি যে খুব কঠিন সময়ের মধ্য দিয়ে যাচ্ছেন তা শুনে আমার খারাপ লাগছে। আপনি একা নন, এবং এই মুহূর্তে আপনার পাশে থাকা মানুষের সাথে কথা বলা খুব জরুরি।\n\n"
                ."দয়া করে এখনই বিশ্বস্ত কোনো বন্ধু, পরিবারের সদস্য, অথবা বিশ্ববিদ্যালয়ের কাউন্সেলিং অফিসের সাথে যোগাযোগ করুন।\n"
                ."• কান পেতে রই (মানসিক সহায়তা হেল্পলাইন): ০১৭৭৯-৫৫৪৩৯১ / ০১৭৭৯-৫৫৪৩৯২\n"
                ."• জাতীয় জরুরি সেবা: ৯৯৯\n\n"
                .'আমি কোনো থেরাপিস্ট নই, তবে আপনি চাইলে এখানে আপনার মনের কথা শেয়ার করতে পারেন—সবচেয়ে জরুরি হলো নিরাপদ থাকা।';
        }

        return "I'm really sorry you're carrying so much pain right now. Please know you don't have to go through this alone, and your safety matters.\n\n"
            ."I'm an AI, not a therapist or crisis counselor, so please reach out to someone who can support you directly right now:\n"
            ."• A trusted friend, family member, or your university counseling office\n"
            ."• Kaan Pete Roi (Bangladesh emotional support helpline): 01779-554391 / 01779-554392\n"
            ."• National Emergency Service: 999 (or your local emergency number)\n\n"
            ."If you want to stay here and talk while you reach out, I'm listening.";
    }

    private function emotionalFallback(bool $isBn): string
    {
        if ($isBn) {
            return "আপনার অনুভূতির কথা শেয়ার করার জন্য ধন্যবাদ। মন খারাপ বা একা লাগা খুব ভারী একটা অনুভূতি হতে পারে। আমি কোনো থেরাপিস্ট নই, তবে আপনি চাইলে কোনো জাজমেন্ট ছাড়াই এখানে কথা বলতে পারেন।\n\nআপনার মন চাইলে বলতে পারেন—আজকে ঠিক কোন বিষয়টা আপনাকে সবচেয়ে বেশি ভাবাচ্ছে?";
        }

        return "That sounds really heavy, and I'm glad you felt comfortable saying it out loud. Feeling worn out, lonely, or unsure about what's ahead is genuinely hard—you don't have to rush to fix anything right this second.\n\nI'm here if you just want to talk things through. What's been weighing on you the most lately?";
    }

    /**
     * @param  array<int, array{title: string, category: string, excerpt: string}>  $passages
     */
    private function formatFallback(array $passages, bool $isBn): string
    {
        $header = $isBn
            ? 'অনুমোদিত বিশ্ববিদ্যালয়ের নথিপত্র থেকে প্রাসঙ্গিক তথ্য নিচে দেওয়া হলো:'
            : 'Here are the most relevant details from the admin-approved university knowledge base:';

        $lines = [$header, ''];
        foreach ($passages as $idx => $p) {
            $num = $idx + 1;
            $lines[] = "**{$num}. {$p['title']}** ({$p['category']})";
            $lines[] = $p['excerpt'];
            $lines[] = '';
        }

        return trim(implode("\n", $lines));
    }

    /**
     * @return array<int, string>
     */
    private function tokenize(string $text): array
    {
        $clean = preg_replace('/[^\p{L}\p{N}\s]+/u', ' ', $text) ?? '';
        $raw = preg_split('/\s+/u', trim($clean)) ?: [];
        $tokens = [];

        foreach ($raw as $word) {
            if (mb_strlen($word) < 2) {
                continue;
            }
            if (in_array($word, self::STOP_WORDS, true)) {
                continue;
            }
            $tokens[] = $word;
        }

        return array_values(array_unique($tokens));
    }
}
