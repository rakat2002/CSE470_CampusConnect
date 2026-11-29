<?php

namespace Database\Seeders;

use App\Models\BorrowItem;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

// Demo university items for the Smart Campus Borrowing Hub.
// Needs an admin account first (php artisan db:seed --class=AdminSeeder).
// Run: php artisan db:seed --class=BorrowDemoSeeder
//
// Photos: put images in database/seeders/images/borrow/ named after the "photo" key below
// (for example calculator.jpg). JPG, JPEG, PNG and WEBP all work. They are pushed to GitHub,
// so everyone who runs this seeder gets the same photos. An item without a photo shows its category picture.
class BorrowDemoSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::where('role', 'admin')->first();

        if (! $admin) {
            $this->command?->warn('No admin account found. Run the AdminSeeder first.');

            return;
        }

        $items = [
            ['Scientific Calculator (Casio fx-991EX)', 'Calculators', 'For exams and lab work. Return with the cover.', 5, 3, 'calculator'],
            ['Power Bank 10,000 mAh', 'Chargers & Power Banks', 'USB-C and USB-A output. Fully charged at pickup.', 4, 2, 'power-bank'],
            ['Laptop Charger (USB-C 65 W)', 'Chargers & Power Banks', 'Works with most USB-C laptops.', 3, 1, 'laptop-charger'],
            ['HDMI to USB-C Adapter', 'Cables & Adapters', 'For presentations in classrooms.', 6, 2, 'hdmi-adapter'],
            ['Umbrella', 'Umbrellas & Raincoats', 'Large campus umbrella for the monsoon.', 10, 2, 'umbrella'],
            ['Digital Multimeter', 'Lab Equipment', 'For EEE and physics lab practice.', 2, 5, 'multimeter'],
            ['Football', 'Sports Equipment', 'Size 5. Collect from the sports desk.', 3, 1, 'football'],
        ];

        foreach ($items as [$name, $category, $description, $quantity, $days, $photo]) {
            $item = BorrowItem::firstOrCreate(['name' => $name, 'owner_type' => 'university'], [
                'user_id' => $admin->id,
                'category' => $category,
                'description' => $description,
                'total_quantity' => $quantity,
                'available_quantity' => $quantity,
                'max_borrow_days' => $days,
            ]);

            // Attach the demo photo only if the item has none yet (an admin's own upload is kept)
            if (! $item->image_path && ($path = $this->storePhoto($photo))) {
                $item->update(['image_path' => $path]);
            }
        }
    }

    // Copies database/seeders/images/borrow/{name}.{ext} into public storage and returns its path
    private function storePhoto(string $name): ?string
    {
        foreach (['jpg', 'jpeg', 'png', 'webp'] as $extension) {
            $source = database_path("seeders/images/borrow/{$name}.{$extension}");

            if (is_file($source)) {
                $target = "borrow-items/demo-{$name}.{$extension}";
                Storage::disk('public')->put($target, file_get_contents($source));

                return $target;
            }
        }

        return null;
    }
}
