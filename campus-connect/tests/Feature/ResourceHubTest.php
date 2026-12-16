<?php

use App\Models\ContentReport;
use App\Models\Question;
use App\Models\Reply;
use App\Models\StudyResource;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    $this->withoutVite();
    Storage::fake('local');

    $this->student = User::factory()->create();
});

function uploadResource(User $user, UploadedFile $file, string $title = 'Midterm notes')
{
    return test()->actingAs($user)->post(route('resources.store'), [
        'title' => $title,
        'course_code' => 'cse 470',
        'topic' => 'UML',
        'file' => $file,
    ]);
}

test('students can open the resource, question and report pages they are allowed to see', function () {
    $this->actingAs($this->student)->get(route('resources.index'))->assertOk();
    $this->actingAs($this->student)->get(route('questions.index'))->assertOk();
    $this->actingAs($this->student)->get(route('content-reports.index'))->assertForbidden();
});

test('a file over 10 MB or of the wrong type is rejected', function () {
    uploadResource($this->student, UploadedFile::fake()->create('big.pdf', 11000, 'application/pdf'))->assertSessionHasErrors('file');
    uploadResource($this->student, UploadedFile::fake()->create('virus.exe', 10))->assertSessionHasErrors('file');

    expect(StudyResource::count())->toBe(0);
});

test('an upload is saved with a clean course code', function () {
    uploadResource($this->student, UploadedFile::fake()->create('notes.pdf', 100, 'application/pdf'))->assertSessionHasNoErrors();

    expect(StudyResource::first()->course_code)->toBe('CSE470');
});

test('accepting a reply answers the question, and only once', function () {
    $question = Question::create(['user_id' => $this->student->id, 'title' => 'Composition?', 'details' => 'How?', 'course_code' => 'CSE470', 'status' => 'open']);
    $first = Reply::create(['question_id' => $question->id, 'user_id' => User::factory()->create()->id, 'content' => 'Filled diamond']);
    $second = Reply::create(['question_id' => $question->id, 'user_id' => User::factory()->create()->id, 'content' => 'Arrow']);

    $this->actingAs($this->student)->patch(route('replies.accept', $first));
    $this->actingAs($this->student)->patch(route('replies.accept', $second))->assertSessionHasErrors('hub');

    expect($question->fresh()->status)->toBe('answered')
        ->and($second->fresh()->is_accepted)->toBeFalse();
});

test('hiding the accepted answer opens the question again', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $question = Question::create(['user_id' => $this->student->id, 'title' => 'Composition?', 'details' => 'How?', 'course_code' => 'CSE470', 'status' => 'answered']);
    $reply = Reply::create(['question_id' => $question->id, 'user_id' => User::factory()->create()->id, 'content' => 'Wrong', 'is_accepted' => true]);

    $this->actingAs($admin)->patch(route('replies.toggle-hidden', $reply));

    expect($reply->fresh()->is_hidden)->toBeTrue()
        ->and($reply->fresh()->is_accepted)->toBeFalse()
        ->and($question->fresh()->status)->toBe('open');
});

test('an admin cannot hide their own content or judge reports about it', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    uploadResource($admin, UploadedFile::fake()->create('notes.pdf', 100, 'application/pdf'));
    $resource = StudyResource::firstOrFail();

    $this->actingAs($admin)->patch(route('resources.toggle-hidden', $resource))->assertSessionHasErrors('hub');

    $this->actingAs($this->student)->post(route('content-reports.store'), ['type' => 'resource', 'id' => $resource->id, 'reason' => 'Copied notes']);
    $report = ContentReport::firstOrFail();

    $this->actingAs($admin)->patch(route('content-reports.hide', $report))->assertSessionHasErrors('report');

    expect($resource->fresh()->is_hidden)->toBeFalse();
});
