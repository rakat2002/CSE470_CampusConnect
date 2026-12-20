<?php

use App\Models\User;

test('public homepage loads cleanly with campus stats', function () {
    $this->get('/')
        ->assertOk();
});

test('authenticated dashboard loads cleanly with aggregated widgets', function () {
    $student = User::factory()->create(['role' => 'student']);

    $this->actingAs($student)
        ->get('/dashboard')
        ->assertOk();
});
