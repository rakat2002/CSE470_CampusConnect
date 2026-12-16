<?php

use App\Models\FoodItem;
use App\Models\FoodOrder;
use App\Models\FoodSeller;
use App\Models\User;
use Carbon\CarbonImmutable;

beforeEach(function () {
    // Page tests check the server response only, so they do not need built frontend files
    $this->withoutVite();

    // Monday at noon, campus time
    $this->travelTo(CarbonImmutable::parse('2026-11-30 12:00', 'Asia/Dhaka'));

    $this->customer = User::factory()->create();
});

function makeKitchen(string $name): FoodSeller
{
    return FoodSeller::create([
        'user_id' => User::factory()->create()->id,
        'kitchen_name' => $name,
        'pickup_location' => 'Main gate',
        'contact_phone' => '01711000001',
        'status' => 'active',
    ]);
}

function makeDish(FoodSeller $seller, string $name, int $price = 100, int $limit = 10, array $days = [0, 1, 2, 3, 4, 5, 6]): FoodItem
{
    return $seller->items()->create([
        'name' => $name,
        'price' => $price,
        'category' => 'Rice & Curry',
        'available_days' => $days,
        'daily_limit' => $limit,
        'is_available' => true,
    ]);
}

test('students can open the food pages', function () {
    $this->actingAs($this->customer)->get(route('food.index'))->assertOk();
    $this->actingAs($this->customer)->get(route('food.orders'))->assertOk();
    $this->actingAs($this->customer)->get(route('food.kitchen'))->assertOk();
});

test('a cart with items from 2 sellers creates 2 separate orders', function () {
    $biryani = makeDish(makeKitchen('Kitchen A'), 'Biryani', 180);
    $singara = makeDish(makeKitchen('Kitchen B'), 'Singara', 20);

    $this->actingAs($this->customer)->post(route('food.cart.store'), ['food_item_id' => $biryani->id, 'quantity' => 2]);
    $this->actingAs($this->customer)->post(route('food.cart.store'), ['food_item_id' => $singara->id, 'quantity' => 3]);
    $this->actingAs($this->customer)->post(route('food.checkout'), ['fulfilment' => 'pickup'])->assertRedirect(route('food.orders'));

    $orders = FoodOrder::where('user_id', $this->customer->id)->get();
    expect($orders)->toHaveCount(2)
        ->and($orders->sum('total'))->toBe(2 * 180 + 3 * 20);
});

test('an item with 0 remaining portions shows sold out and cannot be ordered', function () {
    $dish = makeDish(makeKitchen('Kitchen A'), 'Biryani', 180, 1);
    $first = User::factory()->create();

    $this->actingAs($first)->post(route('food.cart.store'), ['food_item_id' => $dish->id]);
    $this->actingAs($first)->post(route('food.checkout'), ['fulfilment' => 'pickup']);

    expect($dish->fresh()->remainingToday())->toBe(0);

    $this->actingAs($this->customer)
        ->post(route('food.cart.store'), ['food_item_id' => $dish->id])
        ->assertSessionHasErrors('food');
});

test('a customer cannot cancel after the order is accepted', function () {
    $kitchen = makeKitchen('Kitchen A');
    $dish = makeDish($kitchen, 'Biryani');

    $this->actingAs($this->customer)->post(route('food.cart.store'), ['food_item_id' => $dish->id]);
    $this->actingAs($this->customer)->post(route('food.checkout'), ['fulfilment' => 'pickup']);
    $order = FoodOrder::first();

    $this->actingAs($kitchen->user)->patch(route('food.kitchen.orders.update', $order), ['action' => 'accept']);

    $this->actingAs($this->customer)
        ->patch(route('food.orders.cancel', $order))
        ->assertSessionHasErrors('food');

    expect($order->fresh()->status)->toBe('accepted');
});

test('a review is allowed only after completion and only once', function () {
    $kitchen = makeKitchen('Kitchen A');
    $dish = makeDish($kitchen, 'Biryani');

    $this->actingAs($this->customer)->post(route('food.cart.store'), ['food_item_id' => $dish->id]);
    $this->actingAs($this->customer)->post(route('food.checkout'), ['fulfilment' => 'pickup']);
    $order = FoodOrder::first();

    $this->actingAs($this->customer)->post(route('food.orders.review', $order), ['rating' => 5])->assertSessionHasErrors('food');

    foreach (['accept', 'prepare', 'ready', 'complete'] as $action) {
        $this->actingAs($kitchen->user)->patch(route('food.kitchen.orders.update', $order), ['action' => $action]);
    }

    $this->actingAs($this->customer)->post(route('food.orders.review', $order), ['rating' => 4]);
    $this->actingAs($this->customer)->post(route('food.orders.review', $order), ['rating' => 5])->assertSessionHasErrors('food');

    expect($kitchen->ratingSummary())->toBe(['average' => 4.0, 'count' => 1]);
});

test('a student cannot order their own food or a dish that is not on today\'s menu', function () {
    $kitchen = makeKitchen('Kitchen A');
    $fridayOnly = makeDish($kitchen, 'Friday Polao', 200, 5, [5]);
    $everyDay = makeDish($kitchen, 'Biryani');

    $this->actingAs($kitchen->user)->post(route('food.cart.store'), ['food_item_id' => $everyDay->id])->assertSessionHasErrors('food');
    $this->actingAs($this->customer)->post(route('food.cart.store'), ['food_item_id' => $fridayOnly->id])->assertSessionHasErrors('food');
});

test('the order keeps the price at the time of ordering', function () {
    $dish = makeDish(makeKitchen('Kitchen A'), 'Biryani', 180);

    $this->actingAs($this->customer)->post(route('food.cart.store'), ['food_item_id' => $dish->id, 'quantity' => 2]);
    $this->actingAs($this->customer)->post(route('food.checkout'), ['fulfilment' => 'pickup']);
    $dish->update(['price' => 250]);

    expect(FoodOrder::first()->total)->toBe(360);
});

test('only admins can suspend sellers', function () {
    $kitchen = makeKitchen('Kitchen A');

    $this->actingAs($this->customer)->patch(route('food.admin.sellers.toggle', $kitchen))->assertForbidden();

    $this->actingAs(User::factory()->create(['role' => 'admin']))->patch(route('food.admin.sellers.toggle', $kitchen));

    expect($kitchen->fresh()->status)->toBe('suspended');
});

test('delivery is refused when a kitchen in the order is pickup only', function () {
    $pickupOnly = makeKitchen('Pickup Kitchen');
    $pickupOnly->update(['offers_delivery' => false]);
    $dish = makeDish($pickupOnly, 'Khichuri', 120);

    $this->actingAs($this->customer)->post(route('food.cart.store'), ['food_item_id' => $dish->id, 'quantity' => 1]);
    $this->actingAs($this->customer)
        ->post(route('food.checkout'), ['fulfilment' => 'delivery', 'delivery_location' => 'Library Level 3'])
        ->assertSessionHasErrors('food');

    expect(FoodOrder::count())->toBe(0);

    $this->actingAs($this->customer)->post(route('food.checkout'), ['fulfilment' => 'pickup']);

    expect(FoodOrder::first()->fulfilment)->toBe('pickup');
});

test('an admin cannot suspend their own kitchen', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $kitchen = FoodSeller::create([
        'user_id' => $admin->id,
        'kitchen_name' => 'Admin Kitchen',
        'pickup_location' => 'Main gate',
        'contact_phone' => '01711000009',
        'status' => 'active',
    ]);

    $this->actingAs($admin)->patch(route('food.admin.sellers.toggle', $kitchen))->assertSessionHasErrors('food');
    expect($kitchen->fresh()->status)->toBe('active');

    $otherAdmin = User::factory()->create(['role' => 'admin']);
    $this->actingAs($otherAdmin)->patch(route('food.admin.sellers.toggle', $kitchen));
    expect($kitchen->fresh()->status)->toBe('suspended');
});
