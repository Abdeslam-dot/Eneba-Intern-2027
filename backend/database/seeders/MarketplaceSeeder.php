<?php

namespace Database\Seeders;

use App\Enums\DigitalKeyStatus;
use App\Models\DigitalKey;
use App\Models\Offer;
use App\Models\Product;
use App\Models\Seller;
use Database\Factories\DigitalKeyFactory;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/**
 * Fictional sellers, their offers (2-5 per product, different prices) and key inventory.
 * Uses a fixed random seed so every `migrate:fresh --seed` produces the same catalog.
 */
class MarketplaceSeeder extends Seeder
{
    /** Typical price per product title, in EUR. Seller prices vary around it. */
    private const BASE_PRICES = [
        'Elden Ring' => 39.99,
        'Cyberpunk 2077' => 29.99,
        "Baldur's Gate 3" => 44.99,
        'The Witcher 3: Wild Hunt Complete Edition' => 12.99,
        'Red Dead Redemption 2' => 19.99,
        'Grand Theft Auto V' => 14.99,
        'Hogwarts Legacy' => 24.99,
        'Minecraft' => 19.99,
        'Stardew Valley' => 9.49,
        'Hades II' => 24.99,
        'The Legend of Zelda: Tears of the Kingdom' => 54.99,
        'EA SPORTS FC 26' => 49.99,
        'Forza Horizon 5' => 27.99,
        'Counter-Strike 2 Prime Status Upgrade' => 13.49,
        'Call of Duty: Black Ops 6' => 54.99,
        'Civilization VI' => 7.99,
        'Steam Wallet Gift Card 20 EUR' => 21.49,
        'PlayStation Store Gift Card 50 EUR' => 52.99,
        'Xbox Gift Card 25 EUR' => 25.99,
        'Nintendo eShop Card 25 EUR' => 25.49,
        'Xbox Game Pass Ultimate 1 Month' => 14.99,
        'PlayStation Plus Essential 12 Months' => 59.99,
    ];

    public function run(): void
    {
        mt_srand(2027); // deterministic demo data

        $sellers = collect([
            ['PixelVault', 4.92], ['KeyNest', 4.81], ['GameHarbor', 4.67],
            ['LootLane', 4.45], ['NovaKeys', 4.88], ['ByteBazaar', 4.12],
        ])->map(fn (array $s) => Seller::create([
            'name' => $s[0],
            'slug' => Str::slug($s[0]),
            'rating' => $s[1],
        ]));

        foreach (Product::orderBy('id')->get() as $product) {
            $base = self::BASE_PRICES[$product->title];
            $offerCount = mt_rand(2, 5);

            foreach ($sellers->shuffle(mt_rand())->take($offerCount)->values() as $i => $seller) {
                $price = $this->priceAround($base);
                // About a quarter of offers are "deals": they show a higher crossed-out price.
                $isDeal = mt_rand(1, 100) <= 25;

                $offer = Offer::create([
                    'product_id' => $product->id,
                    'seller_id' => $seller->id,
                    'price' => $price,
                    'original_price' => $isDeal ? round($price * (1 + mt_rand(20, 45) / 100), 2) : null,
                    'currency' => 'EUR',
                    // A few paused offers, so the UI can be tested with offers that are not for sale.
                    'is_active' => ! ($i > 0 && mt_rand(1, 100) <= 10),
                ]);

                // Some offers are sold out (0 keys) so the UI can show it, but the first offer of
                // every product is always active and in stock, so every product can be bought.
                $keyCount = ($i > 0 && mt_rand(1, 100) <= 15) ? 0 : mt_rand(3, 10);
                for ($k = 0; $k < $keyCount; $k++) {
                    DigitalKey::create([
                        'offer_id' => $offer->id,
                        'code' => DigitalKeyFactory::fakeCode(),
                        'status' => DigitalKeyStatus::Available,
                    ]);
                }
            }
        }
    }

    /** Price within roughly -15%..+12% of the base, ending in .x9 like real store prices. */
    private function priceAround(float $base): string
    {
        $raw = $base * (1 + mt_rand(-15, 12) / 100);

        return number_format(max(0.99, floor($raw) + 0.09 + 0.1 * mt_rand(0, 9)), 2, '.', '');
    }
}
