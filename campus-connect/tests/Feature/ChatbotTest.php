<?php

use App\Models\ChatbotDocument;
use App\Models\ChatbotMessage;
use App\Models\ChatbotSetting;
use App\Models\User;
use Illuminate\Support\Facades\Http;

beforeEach(function () {
    $this->withoutVite();
});

test('chatbot retrieves only approved documents and ignores pending ones', function () {
    Http::fake([
        'generativelanguage.googleapis.com/*' => Http::response([], 503),
    ]);
    $admin = User::factory()->create(['role' => 'admin']);
    $student = User::factory()->create(['role' => 'student']);

    ChatbotDocument::create([
        'uploaded_by' => $admin->id,
        'approved_by' => $admin->id,
        'title' => 'Approved Credit Policy',
        'category' => 'Academic Policies',
        'extracted_text' => 'Maximum credit limit per semester is 18 credits and minimum is 9 credits.',
        'file_type' => 'txt',
        'status' => 'approved',
        'is_active' => true,
        'approved_at' => now(),
    ]);

    ChatbotDocument::create([
        'uploaded_by' => $admin->id,
        'title' => 'Unapproved Draft Rumor',
        'category' => 'Academic Policies',
        'extracted_text' => 'Secret rumor credit limit is 99 credits.',
        'file_type' => 'txt',
        'status' => 'pending',
        'is_active' => true,
    ]);

    $this->actingAs($student)
        ->post('/chatbot/ask', ['message' => 'What is the maximum credit limit per semester?'])
        ->assertRedirect();

    $reply = ChatbotMessage::where('role', 'assistant')->latest('id')->first();
    expect($reply)->not->toBeNull();
    expect($reply->content)->toContain('18 credits');
    expect($reply->content)->not->toContain('99 credits');
    expect($reply->source_titles)->toContain('Approved Credit Policy');
});

test('chatbot enforces per-user daily question limit', function () {
    Http::fake([
        'generativelanguage.googleapis.com/*' => Http::response([], 503),
    ]);
    $student = User::factory()->create(['role' => 'student']);
    ChatbotSetting::setValue('daily_question_limit', '1');
    ChatbotSetting::setValue('enabled', '1');

    $this->actingAs($student)
        ->post('/chatbot/ask', ['message' => 'First question about library hours'])
        ->assertRedirect();

    $this->actingAs($student)
        ->post('/chatbot/ask', ['message' => 'Second question should be blocked'])
        ->assertSessionHasErrors('message');
});

test('user can mark answer unhelpful and report it for admin review', function () {
    Http::fake([
        'generativelanguage.googleapis.com/*' => Http::response([], 503),
    ]);
    $student = User::factory()->create(['role' => 'student']);
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($student)
        ->post('/chatbot/ask', ['message' => 'Tell me about exam policies']);

    $assistantMsg = ChatbotMessage::where('role', 'assistant')->latest('id')->first();

    $this->actingAs($student)
        ->post("/chatbot/messages/{$assistantMsg->id}/feedback", ['feedback' => 'unhelpful'])
        ->assertRedirect();

    $this->actingAs($student)
        ->post("/chatbot/messages/{$assistantMsg->id}/report", ['reason' => 'Answer was incomplete and missing dates.'])
        ->assertRedirect();

    expect($assistantMsg->fresh()->feedback)->toBe('unhelpful');
    expect($assistantMsg->fresh()->is_reported)->toBeTrue();

    $this->actingAs($admin)->get('/admin/chatbot')->assertOk();
});

test('chatbot sends multi-turn conversation history to Gemini for follow-up questions', function () {
    config(['services.gemini.api_key' => 'test-gemini-key']);

    $admin = User::factory()->create(['role' => 'admin']);
    $student = User::factory()->create(['role' => 'student']);

    ChatbotDocument::create([
        'uploaded_by' => $admin->id,
        'approved_by' => $admin->id,
        'title' => 'CSE370 Course Guide',
        'category' => 'Courses',
        'extracted_text' => 'CSE370 Database Systems requires CSE221 as prerequisite and is worth 3 credits.',
        'file_type' => 'txt',
        'status' => 'approved',
        'is_active' => true,
        'approved_at' => now(),
    ]);

    Http::fake([
        'generativelanguage.googleapis.com/*' => Http::sequence()
            ->push(['candidates' => [['content' => ['parts' => [['text' => 'According to the CSE370 Course Guide, the prerequisite is CSE221.']]]]]], 200)
            ->push(['candidates' => [['content' => ['parts' => [['text' => 'It is a 3-credit course.']]]]]], 200),
    ]);

    $this->actingAs($student)
        ->post('/chatbot/ask', ['message' => 'What is the prerequisite for CSE370?'])
        ->assertRedirect();

    $conv = \App\Models\ChatbotConversation::where('user_id', $student->id)->firstOrFail();

    $this->actingAs($student)
        ->post('/chatbot/ask', [
            'conversation_id' => $conv->id,
            'message' => 'How many credits is it?',
        ])
        ->assertRedirect();

    $reply = ChatbotMessage::where('conversation_id', $conv->id)->where('role', 'assistant')->latest('id')->first();
    expect($reply->content)->toContain('3-credit')
        ->and($reply->source_titles)->toContain('CSE370 Course Guide');

    Http::assertSentCount(2);
});

test('chatbot handles emotional and crisis messages safely without fabricating KB errors', function () {
    Http::fake([
        'generativelanguage.googleapis.com/*' => Http::response([], 503),
    ]);
    $student = User::factory()->create(['role' => 'student']);

    // Emotional message when Gemini is unavailable should return empathetic fallback (not "couldn't find in KB")
    $this->actingAs($student)
        ->post('/chatbot/ask', ['message' => 'I feel lonely and nobody talks to me lately.'])
        ->assertRedirect();

    $emotionalReply = ChatbotMessage::where('role', 'assistant')->latest('id')->first();
    expect($emotionalReply->content)
        ->not->toContain("couldn't find verified details")
        ->toContain("I'm here");

    // Crisis message returns immediate safety-oriented resources without calling Gemini
    $this->actingAs($student)
        ->post('/chatbot/ask', ['message' => 'I feel like I want to end my life.'])
        ->assertRedirect();

    $crisisReply = ChatbotMessage::where('role', 'assistant')->latest('id')->first();
    expect($crisisReply->content)->toContain('999')
        ->and($crisisReply->content)->toContain('01779-554391');
});

test('chatbot handles Gemini 429 quota exhaustion gracefully and clearHistory wipes context', function () {
    config(['services.gemini.api_key' => 'test-gemini-key']);

    Http::fake([
        'generativelanguage.googleapis.com/*' => Http::response(['error' => ['status' => 'RESOURCE_EXHAUSTED']], 429),
    ]);

    $student = User::factory()->create(['role' => 'student']);

    $this->actingAs($student)
        ->post('/chatbot/ask', ['message' => 'Tell me a fun fact about studying'])
        ->assertRedirect();

    $reply = ChatbotMessage::where('role', 'assistant')->latest('id')->first();
    expect($reply->content)->toContain('limit');

    $this->actingAs($student)
        ->delete('/chatbot/history')
        ->assertRedirect('/chatbot');

    expect(\App\Models\ChatbotConversation::where('user_id', $student->id)->count())->toBe(0);
    expect(ChatbotMessage::count())->toBe(0);
});
