<?php

namespace Database\Seeders;

use App\Models\Banner;
use App\Models\HomepageSection;
use Illuminate\Database\Seeder;

class HomepageSeeder extends Seeder
{
    public function run(): void
    {
        $sections = [
            ['key' => 'hero', 'title' => 'Featured', 'item_limit' => 3],
            ['key' => 'best_sellers', 'title' => 'Best sellers', 'item_limit' => 8],
            ['key' => 'deals', 'title' => 'Special deals', 'item_limit' => 8],
            ['key' => 'new_arrivals', 'title' => 'New arrivals', 'item_limit' => 8],
        ];
        foreach ($sections as $position => $section) {
            HomepageSection::create($section + ['position' => $position + 1, 'is_active' => true]);
        }

        $banners = [
            ['Elden Ring', 'Steam key, global activation. Compare offers from trusted sellers.', 'banners/elden-ring.svg', 'View offers', '/product/elden-ring-steam-global'],
            ['Gift cards, delivered instantly', 'Top up Steam, PlayStation, Xbox and Nintendo wallets.', 'banners/gift-cards.svg', 'Browse gift cards', '/store?category=gift-cards'],
            ['Weekly deals', 'Hand-picked discounts from our sellers.', 'banners/deals.svg', 'Shop deals', '/store?sort=price_asc'],
        ];
        foreach ($banners as $position => [$title, $subtitle, $image, $label, $url]) {
            Banner::create([
                'title' => $title,
                'subtitle' => $subtitle,
                'image_url' => $image,
                'cta_label' => $label,
                'cta_url' => $url,
                'position' => $position + 1,
                'is_active' => true,
            ]);
        }
    }
}
