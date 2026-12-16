<?php

use App\Models\CollaborationInvitation;
use App\Models\CollaborationPost;
use App\Models\CollaborationRequest;
use App\Models\User;

beforeEach(function () {
    $this->withoutVite();

    $this->owner = User::factory()->create(['student_id' => '21100001']);
    $this->post = CollaborationPost::create([
        'user_id' => $this->owner->id,
        'title' => 'CSE470 web app',
        'description' => 'Looking for a React developer',
        'activity_type' => 'Course Project',
        'required_skills' => 'React, Laravel',
        'department' => 'CSE',
        'course_code' => 'CSE470',
        'section' => '01',
        'teammates_needed' => 1,
        'status' => 'open',
    ]);
});

function joinRequestFrom(User $student, CollaborationPost $post): ?CollaborationRequest
{
    test()->actingAs($student)->post(route('collaboration.requests.store', $post), ['message' => 'I know React']);

    return CollaborationRequest::where('user_id', $student->id)->where('collaboration_post_id', $post->id)->first();
}

test('students can open all three tabs', function () {
    $student = User::factory()->create();

    foreach (['browse', 'mine', 'invitations'] as $view) {
        $this->actingAs($student)->get(route('collaboration.index', ['view' => $view]))->assertOk();
    }
});

test('section is required for course projects', function () {
    $this->actingAs($this->owner)
        ->post(route('collaboration.store'), [
            'title' => 'Assignment group',
            'description' => 'Need one more',
            'activity_type' => 'Assignment',
            'required_skills' => 'Java',
            'department' => 'CSE',
            'teammates_needed' => 1,
        ])
        ->assertSessionHasErrors('section');
});

test('a student cannot join their own post or send two requests', function () {
    $this->actingAs($this->owner)
        ->post(route('collaboration.requests.store', $this->post))
        ->assertSessionHasErrors('collab');

    $student = User::factory()->create();
    joinRequestFrom($student, $this->post);

    $this->actingAs($student)
        ->post(route('collaboration.requests.store', $this->post))
        ->assertSessionHasErrors('collab');
});

test('the post becomes full when the team limit is reached and leaves search', function () {
    $student = User::factory()->create();
    $request = joinRequestFrom($student, $this->post);

    $this->actingAs($this->owner)->patch(route('collaboration.requests.update', $request), ['status' => 'accepted']);

    expect($this->post->fresh()->status)->toBe('full');

    $other = User::factory()->create();
    $this->actingAs($other)
        ->get(route('collaboration.index'))
        ->assertInertia(fn ($page) => $page->where('posts', []));
});

test('a full team cannot accept another member', function () {
    $this->post->update(['teammates_needed' => 2]);
    $first = joinRequestFrom(User::factory()->create(), $this->post);
    $second = joinRequestFrom(User::factory()->create(), $this->post);
    $this->post->update(['teammates_needed' => 1]);

    $this->actingAs($this->owner)->patch(route('collaboration.requests.update', $first), ['status' => 'accepted']);
    $this->actingAs($this->owner)
        ->patch(route('collaboration.requests.update', $second), ['status' => 'accepted'])
        ->assertSessionHasErrors('collab');

    expect($second->fresh()->status)->toBe('pending');
});

test('an accepted invitation adds the student to the team', function () {
    $student = User::factory()->create(['student_id' => '21100002']);

    $this->actingAs($this->owner)->post(route('collaboration.invitations.store', $this->post), ['student_id' => '21100002']);
    $invitation = CollaborationInvitation::where('user_id', $student->id)->firstOrFail();

    $this->actingAs($student)->patch(route('collaboration.invitations.accept', $invitation));

    expect($this->post->isMember($student->id))->toBeTrue()
        ->and($this->post->fresh()->status)->toBe('full');
});

test('the number of teammates cannot go below the current members', function () {
    $this->post->update(['teammates_needed' => 2]);
    $request = joinRequestFrom(User::factory()->create(), $this->post);
    $request->update(['status' => 'accepted']);
    $request = joinRequestFrom(User::factory()->create(), $this->post);
    $request->update(['status' => 'accepted']);

    $this->actingAs($this->owner)
        ->patch(route('collaboration.update', $this->post), [
            'title' => 'CSE470 web app',
            'description' => 'Looking for a React developer',
            'activity_type' => 'Course Project',
            'required_skills' => 'React',
            'department' => 'CSE',
            'section' => '01',
            'teammates_needed' => 1,
        ])
        ->assertSessionHasErrors('teammates_needed');
});

test('closing a post rejects its pending requests', function () {
    $request = joinRequestFrom(User::factory()->create(), $this->post);

    $this->actingAs($this->owner)->patch(route('collaboration.close', $this->post));

    expect($this->post->fresh()->status)->toBe('closed')
        ->and($request->fresh()->status)->toBe('rejected');
});

test('an admin is also a student but cannot judge reports about their own post', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    // Admins can take part like any student
    expect(joinRequestFrom($admin, $this->post)?->status)->toBe('pending');

    $adminPost = CollaborationPost::create($this->post->only([
        'title', 'description', 'activity_type', 'required_skills', 'department', 'course_code', 'section', 'teammates_needed',
    ]) + ['user_id' => $admin->id, 'status' => 'open']);

    $this->actingAs(User::factory()->create())->post(route('content-reports.store'), [
        'type' => 'collaboration_post',
        'id' => $adminPost->id,
        'reason' => 'This is spam',
    ]);
    $report = App\Models\ContentReport::latest('id')->firstOrFail();

    $this->actingAs($admin)
        ->patch(route('content-reports.hide', $report))
        ->assertSessionHasErrors('report');

    expect($adminPost->fresh()->status)->toBe('open');
});
