<?php

namespace Database\Seeders;

use App\Models\Club;
use App\Models\CrowdfundingCampaign;
use App\Models\CrowdfundingDonation;
use App\Models\CrowdfundingUpdate;
use App\Models\User;
use Illuminate\Database\Seeder;

class CrowdfundingDemoSeeder extends Seeder
{
    public function run(): void
    {
        $student = User::where('email', 'student@campusconnect.test')->first() ?? User::first();
        $admin = User::where('email', 'admin@campusconnect.test')->first() ?? $student;
        $otherStudent = User::where('id', '!=', $student?->id)->where('role', 'student')->first() ?? $student;

        if (! $student || ! $admin) {
            return;
        }

        $computerClub = Club::firstOrCreate(
            ['code' => 'CC-COMP'],
            [
                'name' => 'Campus Computer Club',
                'description' => 'Official computing, hackathon, and open-source student society.',
                'representative_id' => $student->id,
                'is_active' => true,
            ]
        );

        $welfareClub = Club::firstOrCreate(
            ['code' => 'CC-WELF'],
            [
                'name' => 'Student Welfare Society',
                'description' => 'Supporting student emergencies, winter charity drives, and community relief.',
                'representative_id' => $otherStudent->id,
                'is_active' => true,
            ]
        );

        $campaign1 = CrowdfundingCampaign::firstOrCreate(
            ['title' => 'Emergency Medical Support for Rafiqul Islam'],
            [
                'user_id' => $otherStudent->id,
                'club_id' => $welfareClub->id,
                'description' => 'Our fellow 3rd-year student Rafiqul needs urgent orthopedic surgery following a road accident. Funds collected here will help cover hospital bills and rehabilitation medication during his recovery.',
                'category' => 'Medical',
                'beneficiary_info' => 'Rafiqul Islam, Dept. of EEE (verified by Student Welfare Office).',
                'target_amount' => 120000,
                'raised_amount' => 0,
                'deadline' => now()->addDays(25)->toDateString(),
                'status' => 'approved',
                'approved_by' => $admin->id,
                'approved_at' => now()->subDays(5),
            ]
        );

        $campaign2 = CrowdfundingCampaign::firstOrCreate(
            ['title' => 'Winter Blanket & Warm Clothes Drive 2026'],
            [
                'user_id' => $student->id,
                'club_id' => $welfareClub->id,
                'description' => 'Every winter, students come together to distribute warm blankets, sweaters, and shawls to underprivileged families in northern districts. Join us to reach 500 families this season.',
                'category' => 'Charity',
                'beneficiary_info' => '500 low-income families across Rangpur and Kurigram districts.',
                'target_amount' => 80000,
                'raised_amount' => 0,
                'deadline' => now()->addDays(18)->toDateString(),
                'status' => 'approved',
                'approved_by' => $admin->id,
                'approved_at' => now()->subDays(8),
            ]
        );

        $campaign3 = CrowdfundingCampaign::firstOrCreate(
            ['title' => 'National Robotics Hackathon Team Travel Grant'],
            [
                'user_id' => $student->id,
                'club_id' => $computerClub->id,
                'description' => 'Two student robotics teams qualified for the national finals! This campaign funds hardware spare parts, microcontroller kits, and inter-city bus transport for 8 finalists.',
                'category' => 'Club Initiative',
                'beneficiary_info' => 'Campus Computer Club — Robotics Squad (8 registered students).',
                'target_amount' => 45000,
                'raised_amount' => 0,
                'deadline' => now()->addDays(32)->toDateString(),
                'status' => 'approved',
                'approved_by' => $admin->id,
                'approved_at' => now()->subDays(3),
            ]
        );

        CrowdfundingCampaign::firstOrCreate(
            ['title' => 'Community Library Solar Lighting Project'],
            [
                'user_id' => $student->id,
                'club_id' => null,
                'description' => 'Installing rechargeable LED solar lamps in a rural evening reading room used by 60 school students near campus.',
                'category' => 'Social Cause',
                'beneficiary_info' => 'Shishu Shiksha Evening Reading Room.',
                'target_amount' => 30000,
                'raised_amount' => 0,
                'deadline' => now()->addDays(40)->toDateString(),
                'status' => 'pending',
            ]
        );

        // Successful demo bKash donations
        $demoDonations = [
            ['campaign' => $campaign1, 'user' => $student, 'phone' => '01711000101', 'amount' => 1500, 'tran' => 'BK-DEMO-1001', 'note' => 'Wishing a speedy recovery!'],
            ['campaign' => $campaign1, 'user' => $admin, 'phone' => '01711000102', 'amount' => 5000, 'tran' => 'BK-DEMO-1002', 'note' => 'Stay strong!'],
            ['campaign' => $campaign2, 'user' => $admin, 'phone' => '01711000102', 'amount' => 3500, 'tran' => 'BK-DEMO-1003', 'note' => 'Happy to contribute for warmth.'],
            ['campaign' => $campaign2, 'user' => $student, 'phone' => '01711000101', 'amount' => 1000, 'tran' => 'BK-DEMO-1004', 'note' => 'Great initiative by Welfare Society.'],
            ['campaign' => $campaign3, 'user' => $otherStudent, 'phone' => '01811000103', 'amount' => 1200, 'tran' => 'BK-DEMO-1005', 'note' => 'Best of luck at the finals!'],
        ];

        foreach ($demoDonations as $d) {
            CrowdfundingDonation::firstOrCreate(
                ['transaction_id' => $d['tran']],
                [
                    'campaign_id' => $d['campaign']->id,
                    'user_id' => $d['user']->id,
                    'donor_name' => $d['user']->name,
                    'donor_phone' => $d['phone'],
                    'amount' => $d['amount'],
                    'receipt_reference' => 'BK-RCPT-'.substr(md5($d['tran']), 0, 8),
                    'payment_gateway' => 'bkash_demo',
                    'payment_method' => 'bKash (Demo)',
                    'status' => 'successful',
                    'card_type' => 'bKash (Demo)',
                    'donor_note' => $d['note'],
                    'verified_at' => now()->subDays(2),
                ]
            );
        }

        $campaign1->recalculateRaisedAmount();
        $campaign2->recalculateRaisedAmount();
        $campaign3->recalculateRaisedAmount();

        CrowdfundingUpdate::firstOrCreate(
            ['campaign_id' => $campaign1->id, 'title' => 'Surgery Date Confirmed'],
            [
                'user_id' => $otherStudent->id,
                'body' => 'The orthopedic specialist has confirmed the operation for next Thursday. Thank you everyone for your generous support and prayers!',
            ]
        );
    }
}
