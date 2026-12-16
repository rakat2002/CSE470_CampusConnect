<?php

use App\Models\QueueService;
use App\Models\QueueToken;
use App\Models\User;
use Carbon\CarbonImmutable;

// Campus time 10:00 on a weekday, inside the service's opening hours
beforeEach(function () {
    $this->withoutVite();
    $this->travelTo(CarbonImmutable::parse('2026-11-30 10:00', 'Asia/Dhaka'));

    $this->admin = User::factory()->create(['role' => 'admin']);
    $this->service = QueueService::create([
        'name' => 'Registrar Office',
        'location' => 'Main Building, Level 2',
        'default_service_minutes' => 6,
        'opens_at' => '09:00',
        'closes_at' => '17:00',
        'status' => 'open',
    ]);
});

test('students can open the queue page', function () {
    $this->actingAs(User::factory()->create())
        ->get(route('queue.index'))
        ->assertOk();
});

test('tokens are numbered in order and a student can hold only one per service', function () {
    [$alice, $bob] = User::factory()->count(2)->create();

    $this->actingAs($alice)->post(route('queue.tokens.store', $this->service), ['purpose' => 'Transcript']);
    $this->actingAs($bob)->post(route('queue.tokens.store', $this->service));
    $this->actingAs($alice)->post(route('queue.tokens.store', $this->service))->assertSessionHasErrors('queue');

    expect(QueueToken::orderBy('number')->pluck('number')->all())->toBe([1, 2]);
});

test('position and estimated wait follow the line', function () {
    [$alice, $bob, $cara] = User::factory()->count(3)->create();

    foreach ([$alice, $bob, $cara] as $student) {
        $this->actingAs($student)->post(route('queue.tokens.store', $this->service));
    }

    $caraToken = QueueToken::where('user_id', $cara->id)->first();
    expect($caraToken->position())->toBe(3)
        ->and($caraToken->estimatedWaitMinutes())->toBe(18);

    // Bob leaves the line, so Cara moves up
    $bobToken = QueueToken::where('user_id', $bob->id)->first();
    $this->actingAs($bob)->patch(route('queue.tokens.cancel', $bobToken));

    expect($caraToken->fresh()->position())->toBe(2);
});

test('a student cannot cancel another student\'s token', function () {
    [$alice, $bob] = User::factory()->count(2)->create();
    $this->actingAs($alice)->post(route('queue.tokens.store', $this->service));
    $token = QueueToken::first();

    $this->actingAs($bob)->patch(route('queue.tokens.cancel', $token))->assertForbidden();
});

test('the counter calls students in order and learns the average service time', function () {
    [$alice, $bob] = User::factory()->count(2)->create();
    $this->actingAs($alice)->post(route('queue.tokens.store', $this->service));
    $this->actingAs($bob)->post(route('queue.tokens.store', $this->service));

    $this->actingAs($this->admin)->post(route('queue.services.call-next', $this->service));
    $aliceToken = QueueToken::where('user_id', $alice->id)->first();
    expect($aliceToken->fresh()->status)->toBe('called');

    // The next student cannot be called before the current one is finished
    $this->actingAs($this->admin)
        ->post(route('queue.services.call-next', $this->service))
        ->assertSessionHasErrors('queue');

    $this->travel(10)->minutes();
    $this->actingAs($this->admin)->patch(route('queue.tokens.served', $aliceToken));

    expect($aliceToken->fresh()->status)->toBe('served')
        ->and($this->service->averageServiceMinutes())->toBe(10);
});

test('only admins can manage the counter', function () {
    $student = User::factory()->create();

    $this->actingAs($student)->get(route('queue.manage'))->assertForbidden();
    $this->actingAs($student)->post(route('queue.services.call-next', $this->service))->assertForbidden();
});

test('paused services and closed hours give no tokens', function () {
    $student = User::factory()->create();

    $this->actingAs($this->admin)->patch(route('queue.services.toggle', $this->service));
    $this->actingAs($student)
        ->post(route('queue.tokens.store', $this->service))
        ->assertSessionHasErrors('queue');

    $this->actingAs($this->admin)->patch(route('queue.services.toggle', $this->service));
    $this->travelTo(CarbonImmutable::parse('2026-11-30 18:30', 'Asia/Dhaka'));
    $this->actingAs($student)
        ->post(route('queue.tokens.store', $this->service))
        ->assertSessionHasErrors('queue');

    expect(QueueToken::count())->toBe(0);
});

test('old tokens expire and numbers restart the next day', function () {
    $student = User::factory()->create();
    $this->actingAs($student)->post(route('queue.tokens.store', $this->service));

    $this->travelTo(CarbonImmutable::parse('2026-12-01 09:30', 'Asia/Dhaka'));
    $this->actingAs($student)->get(route('queue.index'))->assertOk();
    $this->actingAs($student)->post(route('queue.tokens.store', $this->service));

    expect(QueueToken::where('token_date', '2026-11-30')->value('status'))->toBe('expired')
        ->and(QueueToken::where('token_date', '2026-12-01')->value('number'))->toBe(1);
});

test('waiting tokens expire at closing time, but the token at the counter stays', function () {
    [$alice, $bob] = User::factory()->count(2)->create();
    $this->actingAs($alice)->post(route('queue.tokens.store', $this->service));
    $this->actingAs($bob)->post(route('queue.tokens.store', $this->service));
    $this->actingAs($this->admin)->post(route('queue.services.call-next', $this->service));

    $this->travelTo(CarbonImmutable::parse('2026-11-30 17:05', 'Asia/Dhaka'));
    $this->actingAs($bob)->get(route('queue.index'))->assertOk();

    expect(QueueToken::where('user_id', $bob->id)->value('status'))->toBe('expired')
        ->and(QueueToken::where('user_id', $alice->id)->value('status'))->toBe('called');
});

test('students can see their token history', function () {
    $student = User::factory()->create();
    $this->actingAs($student)->post(route('queue.tokens.store', $this->service));
    $this->actingAs($student)->patch(route('queue.tokens.cancel', QueueToken::first()));

    $this->actingAs($student)
        ->get(route('queue.index', ['view' => 'history']))
        ->assertInertia(fn ($page) => $page->where('view', 'history')->where('history.0.status', 'cancelled'));
});

test('an admin can take a token but another admin must serve it', function () {
    $this->actingAs($this->admin)->post(route('queue.tokens.store', $this->service));
    $this->actingAs($this->admin)->post(route('queue.services.call-next', $this->service));
    $token = QueueToken::firstOrFail();

    $this->actingAs($this->admin)
        ->patch(route('queue.tokens.served', $token))
        ->assertSessionHasErrors('queue');

    $otherAdmin = User::factory()->create(['role' => 'admin']);
    $this->actingAs($otherAdmin)->patch(route('queue.tokens.served', $token));

    expect($token->fresh()->status)->toBe('served');
});
