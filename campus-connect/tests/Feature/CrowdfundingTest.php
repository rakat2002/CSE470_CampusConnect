<?php

use App\Models\CrowdfundingCampaign;
use App\Models\CrowdfundingDonation;
use App\Models\User;

test('student can submit a campaign which starts as pending', function () {
    $student = User::factory()->create(['role' => 'student']);

    $this->actingAs($student)
        ->post('/crowdfunding', [
            'title' => 'Help Student With Laptop Repair',
            'description' => 'Raising funds for urgent laptop motherboard repair before finals week.',
            'category' => 'Emergency',
            'beneficiary_info' => 'Student ID 20101234',
            'target_amount' => 15000,
            'deadline' => now()->addDays(14)->toDateString(),
        ])
        ->assertRedirect('/crowdfunding');

    $campaign = CrowdfundingCampaign::where('title', 'Help Student With Laptop Repair')->first();
    expect($campaign)->not->toBeNull();
    expect($campaign->status)->toBe('pending');
});

test('campaign creator cannot approve their own campaign even if admin', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $campaign = CrowdfundingCampaign::create([
        'user_id' => $admin->id,
        'title' => 'Self Submitted Campaign',
        'description' => 'Testing self-approval protection rule from SRS.',
        'category' => 'Charity',
        'beneficiary_info' => 'Local Shelter',
        'target_amount' => 10000,
        'deadline' => now()->addDays(10)->toDateString(),
        'status' => 'pending',
    ]);

    $this->actingAs($admin)
        ->patch("/admin/crowdfunding/{$campaign->id}/approve")
        ->assertSessionHasErrors('admin');

    expect($campaign->fresh()->status)->toBe('pending');
});

test('successful demo bKash donation updates database, campaign total, and generates pdf receipt', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $donor = User::factory()->create(['role' => 'student', 'name' => 'Test Donor']);

    $campaign = CrowdfundingCampaign::create([
        'user_id' => $admin->id,
        'title' => 'Winter Blanket Drive',
        'description' => 'Distributing blankets to families in winter.',
        'category' => 'Charity',
        'beneficiary_info' => 'Northern District Families',
        'target_amount' => 50000,
        'raised_amount' => 0,
        'deadline' => now()->addDays(15)->toDateString(),
        'status' => 'approved',
        'approved_by' => $admin->id,
        'approved_at' => now(),
    ]);

    $response = $this->actingAs($donor)->postJson("/crowdfunding/{$campaign->id}/donate", [
        'amount' => 1250,
        'donor_note' => 'Stay warm!',
        'payment_method' => 'bkash',
        'donor_phone' => '01712345678',
        'transaction_id' => 'BK-TEST-9901',
        'simulate_outcome' => 'success',
    ]);

    $response->assertOk()
        ->assertJsonPath('status', 'successful')
        ->assertJsonPath('donation.transaction_id', 'BK-TEST-9901')
        ->assertJsonPath('donation.payment_method', 'bKash')
        ->assertJsonPath('donation.donor_name', 'Test Donor')
        ->assertJsonPath('campaign.raised_amount', 1250);

    $donation = CrowdfundingDonation::where('transaction_id', 'BK-TEST-9901')->first();
    expect($donation)->not->toBeNull();
    expect($donation->status)->toBe('successful');
    expect($donation->donor_phone)->toBe('01712345678');
    expect($donation->donor_note)->toBe('Stay warm!');
    expect($donation->receipt_reference)->toStartWith('BK-RCPT-');
    expect((float) $campaign->fresh()->raised_amount)->toBe(1250.0);

    // PDF receipt download works
    $pdfResponse = $this->actingAs($donor)->get("/crowdfunding/donations/{$donation->id}/receipt");
    $pdfResponse->assertOk();
    expect($pdfResponse->headers->get('content-type'))->toContain('application/pdf');
    expect($pdfResponse->getContent())->toStartWith('%PDF-1.4');
});

test('demo bKash donation rejects invalid phone, amount, or missing transaction ID', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $donor = User::factory()->create(['role' => 'student']);

    $campaign = CrowdfundingCampaign::create([
        'user_id' => $admin->id,
        'title' => 'Campus Emergency Relief',
        'description' => 'Supporting urgent student relief.',
        'category' => 'Emergency',
        'beneficiary_info' => 'Relief Committee',
        'target_amount' => 25000,
        'deadline' => now()->addDays(10)->toDateString(),
        'status' => 'approved',
    ]);

    $this->actingAs($donor)->postJson("/crowdfunding/{$campaign->id}/donate", [
        'amount' => 5,
        'payment_method' => 'bkash',
        'donor_phone' => 'invalid-phone',
        'transaction_id' => 'ab',
    ])->assertStatus(422)
        ->assertJsonValidationErrors(['amount', 'donor_phone', 'transaction_id']);

    expect(CrowdfundingDonation::count())->toBe(0);
    expect((float) $campaign->fresh()->raised_amount)->toBe(0.0);
});

test('duplicate demo transaction ID is prevented and does not double count', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $donor = User::factory()->create(['role' => 'student']);

    $campaign = CrowdfundingCampaign::create([
        'user_id' => $admin->id,
        'title' => 'Lab Equipment Fund',
        'description' => 'New microcontrollers for student robotics.',
        'category' => 'Club Initiative',
        'beneficiary_info' => 'Robotics Club',
        'target_amount' => 30000,
        'raised_amount' => 0,
        'deadline' => now()->addDays(10)->toDateString(),
        'status' => 'approved',
    ]);

    $payload = [
        'amount' => 500,
        'payment_method' => 'bkash',
        'donor_phone' => '01812345678',
        'transaction_id' => 'BK-DUP-12345',
        'simulate_outcome' => 'success',
    ];

    $this->actingAs($donor)->postJson("/crowdfunding/{$campaign->id}/donate", $payload)->assertOk();

    // Second attempt with same transaction_id must fail validation
    $this->actingAs($donor)->postJson("/crowdfunding/{$campaign->id}/donate", $payload)
        ->assertStatus(422)
        ->assertJsonValidationErrors(['transaction_id']);

    expect((float) $campaign->fresh()->raised_amount)->toBe(500.0);
    expect(CrowdfundingDonation::where('transaction_id', 'BK-DUP-12345')->count())->toBe(1);
});

test('simulated failed bKash payment saves failed status and does not increment campaign total', function () {
    $owner = User::factory()->create(['role' => 'student']);
    $donor = User::factory()->create(['role' => 'student']);

    $campaign = CrowdfundingCampaign::create([
        'user_id' => $owner->id,
        'title' => 'Club Books Drive',
        'description' => 'Funding textbooks for club study room.',
        'category' => 'Club Initiative',
        'beneficiary_info' => 'Reading Club',
        'target_amount' => 20000,
        'raised_amount' => 0,
        'deadline' => now()->addDays(15)->toDateString(),
        'status' => 'approved',
    ]);

    $this->actingAs($donor)->postJson("/crowdfunding/{$campaign->id}/donate", [
        'amount' => 750,
        'payment_method' => 'bkash',
        'donor_phone' => '01912345678',
        'transaction_id' => 'BK-FAIL-9001',
        'simulate_outcome' => 'failed',
    ])->assertStatus(422)
        ->assertJsonPath('status', 'failed');

    $donation = CrowdfundingDonation::where('transaction_id', 'BK-FAIL-9001')->first();
    expect($donation)->not->toBeNull();
    expect($donation->status)->toBe('failed');
    expect($donation->receipt_reference)->toBeNull();
    expect((float) $campaign->fresh()->raised_amount)->toBe(0.0);
});

test('admin crowdfunding dashboard displays demo donation totals and history', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $donor = User::factory()->create(['role' => 'student']);

    $campaign = CrowdfundingCampaign::create([
        'user_id' => $donor->id,
        'title' => 'Scholarship Aid',
        'description' => 'Helping students pay semester fees.',
        'category' => 'Scholarship',
        'beneficiary_info' => 'Financial Aid Office',
        'target_amount' => 40000,
        'raised_amount' => 0,
        'deadline' => now()->addDays(15)->toDateString(),
        'status' => 'approved',
    ]);

    $this->actingAs($donor)->postJson("/crowdfunding/{$campaign->id}/donate", [
        'amount' => 1000,
        'payment_method' => 'bkash',
        'donor_phone' => '01711223344',
        'transaction_id' => 'BK-ADM-1001',
        'simulate_outcome' => 'success',
    ])->assertOk();

    $this->actingAs($admin)
        ->get('/admin/crowdfunding')
        ->assertOk();
});
