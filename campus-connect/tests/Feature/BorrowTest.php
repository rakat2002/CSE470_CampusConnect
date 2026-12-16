<?php

use App\Models\BorrowItem;
use App\Models\BorrowRequest;
use App\Models\User;
use Carbon\CarbonImmutable;

beforeEach(function () {
    
    $this->withoutVite();

    $this->travelTo(CarbonImmutable::parse('2026-11-30 10:00', 'Asia/Dhaka'));

    $this->admin = User::factory()->create(['role' => 'admin']);
    $this->calculator = BorrowItem::create([
        'user_id' => $this->admin->id,
        'owner_type' => 'university',
        'name' => 'Scientific Calculator',
        'category' => 'Calculators',
        'total_quantity' => 2,
        'available_quantity' => 2,
        'max_borrow_days' => 3,
    ]);
});

function borrowRequestFor(User $student, BorrowItem $item, string $start = '2026-11-30', string $return = '2026-12-02'): ?BorrowRequest
{
    test()->actingAs($student)->post(route('borrow.requests.store', $item), [
        'start_date' => $start,
        'return_date' => $return,
    ]);

    return BorrowRequest::where('user_id', $student->id)->where('borrow_item_id', $item->id)->latest('id')->first();
}

test('students can open the borrowing pages', function () {
    $student = User::factory()->create();

    $this->actingAs($student)->get(route('borrow.index'))->assertOk();
    $this->actingAs($student)->get(route('borrow.my'))->assertOk();
    $this->actingAs($student)->get(route('borrow.desk'))->assertOk();
});

test('a student item always has quantity 1', function () {
    $student = User::factory()->create();

    $this->actingAs($student)->post(route('borrow.items.store'), [
        'name' => 'Umbrella',
        'category' => 'Umbrellas & Raincoats',
        'max_borrow_days' => 2,
        'total_quantity' => 9,
    ]);

    $item = BorrowItem::where('name', 'Umbrella')->first();
    expect($item->owner_type)->toBe('student')
        ->and($item->total_quantity)->toBe(1);
});

test('approving reduces available quantity by 1 and returning increases it by 1', function () {
    $request = borrowRequestFor(User::factory()->create(), $this->calculator);

    $this->actingAs($this->admin)->patch(route('borrow.requests.approve', $request));
    expect($this->calculator->fresh()->available_quantity)->toBe(1);

    $this->actingAs($this->admin)->patch(route('borrow.requests.borrowed', $request));
    $this->actingAs($this->admin)->patch(route('borrow.requests.returned', $request));

    expect($request->fresh()->status)->toBe('returned')
        ->and($this->calculator->fresh()->available_quantity)->toBe(2);
});

test('a request for an item with zero availability is blocked', function () {
    $this->calculator->update(['available_quantity' => 0]);

    $this->actingAs(User::factory()->create())
        ->post(route('borrow.requests.store', $this->calculator), [
            'start_date' => '2026-11-30',
            'return_date' => '2026-12-01',
        ])
        ->assertSessionHasErrors('borrow');

    expect(BorrowRequest::count())->toBe(0);
});

test('the return date cannot be later than the maximum borrowing days', function () {
    $this->actingAs(User::factory()->create())
        ->post(route('borrow.requests.store', $this->calculator), [
            'start_date' => '2026-11-30',
            'return_date' => '2026-12-04',
        ])
        ->assertSessionHasErrors('return_date');
});

test('a student cannot borrow their own item', function () {
    $owner = User::factory()->create();
    $item = BorrowItem::create([
        'user_id' => $owner->id,
        'owner_type' => 'student',
        'name' => 'Power Bank',
        'category' => 'Chargers & Power Banks',
        'total_quantity' => 1,
        'available_quantity' => 1,
        'max_borrow_days' => 2,
    ]);

    expect(borrowRequestFor($owner, $item))->toBeNull();
});

test('only the approver can approve', function () {
    $request = borrowRequestFor(User::factory()->create(), $this->calculator);

    $this->actingAs(User::factory()->create())
        ->patch(route('borrow.requests.approve', $request))
        ->assertForbidden();
});

test('a borrowed item past its return date shows as overdue', function () {
    $request = borrowRequestFor(User::factory()->create(), $this->calculator);
    $this->actingAs($this->admin)->patch(route('borrow.requests.approve', $request));
    $this->actingAs($this->admin)->patch(route('borrow.requests.borrowed', $request));

    $this->travelTo(CarbonImmutable::parse('2026-12-03 09:00', 'Asia/Dhaka'));
    $this->artisan('borrowing:mark-overdue')->assertSuccessful();

    expect($request->fresh()->status)->toBe('overdue');
});

test('an item cannot be removed while it is borrowed', function () {
    $request = borrowRequestFor(User::factory()->create(), $this->calculator);
    $this->actingAs($this->admin)->patch(route('borrow.requests.approve', $request));
    $this->actingAs($this->admin)->patch(route('borrow.requests.borrowed', $request));

    $this->actingAs($this->admin)
        ->delete(route('borrow.items.destroy', $this->calculator))
        ->assertSessionHasErrors('borrow');

    expect(BorrowItem::find($this->calculator->id))->not->toBeNull();
});
test('an admin can borrow a university item but another admin must approve it', function () {
    $request = borrowRequestFor($this->admin, $this->calculator);

    expect($request?->status)->toBe('requested');

    $this->actingAs($this->admin)
        ->patch(route('borrow.requests.approve', $request))
        ->assertSessionHasErrors('borrow');

    $otherAdmin = User::factory()->create(['role' => 'admin']);
    $this->actingAs($otherAdmin)->patch(route('borrow.requests.approve', $request));

    expect($request->fresh()->status)->toBe('approved');
});
