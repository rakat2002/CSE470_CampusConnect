<?php

namespace Database\Seeders;

use App\Models\FoodItem;
use App\Models\FoodSeller;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

// Demo kitchens and dishes for Campus Food Delivery.
// Run: php artisan db:seed --class=FoodDemoSeeder
//
// It creates 3 demo student sellers (password: password) so you can order from them with your own accounts.
// Photos: put images in database/seeders/images/food/ named after the "photo" key below
// (for example chicken-biryani.jpg). JPG, JPEG, PNG and WEBP all work. A dish without a photo shows its category picture.
class FoodDemoSeeder extends Seeder
{
    public function run(): void
    {
        $everyDay = [0, 1, 2, 3, 4, 5, 6];
        $weekdays = [0, 1, 2, 3, 4]; // Sunday to Thursday

        $kitchens = [
            [
                'user' => ['name' => 'Nusrat Jahan', 'student_id' => '90000001', 'email' => 'nusrat.kitchen@demo.campus'],
                'seller' => ['kitchen_name' => "Nusrat's Home Kitchen", 'pickup_location' => 'Main gate, near the security desk', 'contact_phone' => '01711000001', 'offers_delivery' => true, 'description' => 'Homestyle rice, curry and biryani cooked fresh every morning.'],
                'dishes' => [
                    ['Chicken Biryani', 'Biryani & Khichuri', 180, 'Fragrant rice with tender chicken, potato and boiled egg.', 15, $everyDay, 'chicken-biryani'],
                    ['Beef Khichuri', 'Biryani & Khichuri', 160, 'Rich lentil khichuri with slow-cooked beef.', 12, $weekdays, 'beef-khichuri'],
                    ['Rice with Chicken Curry and Dal', 'Rice & Curry', 130, 'Plain rice, home-style chicken curry and yellow dal.', 20, $everyDay, 'rice-chicken-curry'],
                    ['Fish Curry with Rice', 'Rice & Curry', 150, 'Rui fish curry with rice and mixed vegetables.', 10, $weekdays, 'fish-curry-rice'],
                ],
            ],
            [
                'user' => ['name' => 'Tanvir Ahmed', 'student_id' => '90000002', 'email' => 'tanvir.snacks@demo.campus'],
                'seller' => ['kitchen_name' => 'Tanvir Snack Corner', 'pickup_location' => 'Library ground floor, entrance', 'contact_phone' => '01811000002', 'offers_delivery' => true, 'description' => 'Evening snacks and fast food for study breaks.'],
                'dishes' => [
                    ['Vegetable Singara (2 pcs)', 'Snacks', 20, 'Crispy pastry filled with spiced potato and peas.', 40, $everyDay, 'singara'],
                    ['Chicken Samosa (2 pcs)', 'Snacks', 30, 'Thin crispy samosa with minced chicken.', 30, $everyDay, 'chicken-samosa'],
                    ['Beef Burger', 'Fast Food', 150, 'Homemade beef patty, lettuce, tomato and sauce.', 15, $weekdays, 'beef-burger'],
                    ['Chicken Chowmein', 'Noodles & Pasta', 120, 'Stir-fried noodles with chicken and vegetables.', 15, $everyDay, 'chicken-chowmein'],
                ],
            ],
            [
                'user' => ['name' => 'Sadia Islam', 'student_id' => '90000003', 'email' => 'sadia.sweets@demo.campus'],
                'seller' => ['kitchen_name' => 'Sadia Sweets and Drinks', 'pickup_location' => 'Student Centre, level 1', 'contact_phone' => '01911000003', 'offers_delivery' => false, 'description' => 'Desserts, fresh drinks and light healthy food.'],
                'dishes' => [
                    ['Firni', 'Desserts & Sweets', 60, 'Creamy rice pudding with cardamom and nuts.', 20, $everyDay, 'firni'],
                    ['Mango Lassi', 'Drinks', 70, 'Chilled yogurt drink with ripe mango.', 25, $everyDay, 'mango-lassi'],
                    ['Fruit Salad', 'Healthy & Salad', 80, 'Seasonal fruits with a light lemon dressing.', 15, $everyDay, 'fruit-salad'],
                ],
            ],
        ];

        foreach ($kitchens as $kitchen) {
            $user = User::firstOrCreate(['email' => $kitchen['user']['email']], [
                'name' => $kitchen['user']['name'],
                'student_id' => $kitchen['user']['student_id'],
                'department' => 'CSE',
                'password' => Hash::make('password'),
            ]);
            $user->forceFill(['email_verified_at' => $user->email_verified_at ?? now()])->save();

            $seller = FoodSeller::firstOrCreate(['user_id' => $user->id], $kitchen['seller'] + ['status' => 'active']);
            // Demo kitchens: Nusrat and Tanvir deliver on campus, Sadia is pickup only
            $seller->update(['offers_delivery' => $kitchen['seller']['offers_delivery']]);

            foreach ($kitchen['dishes'] as [$name, $category, $price, $description, $limit, $days, $photo]) {
                $item = FoodItem::firstOrCreate(['food_seller_id' => $seller->id, 'name' => $name], [
                    'category' => $category,
                    'price' => $price,
                    'description' => $description,
                    'daily_limit' => $limit,
                    'available_days' => $days,
                    'is_available' => true,
                ]);

                // Attach the demo photo only if the dish has none yet (a seller's own upload is kept)
                if (! $item->image_path && ($path = $this->storePhoto($photo))) {
                    $item->update(['image_path' => $path]);
                }
            }
        }
    }

    // Copies database/seeders/images/food/{name}.{ext} into public storage and returns its path
    private function storePhoto(string $name): ?string
    {
        foreach (['jpg', 'jpeg', 'png', 'webp'] as $extension) {
            $source = database_path("seeders/images/food/{$name}.{$extension}");

            if (is_file($source)) {
                $target = "food-items/demo-{$name}.{$extension}";
                Storage::disk('public')->put($target, file_get_contents($source));

                return $target;
            }
        }

        return null;
    }
}
