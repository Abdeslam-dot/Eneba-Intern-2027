<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Platform;
use App\Models\Product;
use App\Models\Region;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/**
 * Categories, platforms, regions and products.
 *
 * Product titles are real games and gift cards so the demo feels like a real store, but all
 * descriptions are our own short text and all cover images are generated placeholders
 * (public/covers/*.svg) - no publisher artwork is used.
 */
class CatalogSeeder extends Seeder
{
    /** [title, category slug, platform slug, region code, description] */
    private const PRODUCTS = [
        ['Elden Ring', 'rpg', 'steam', 'GLOBAL', 'Open-world action RPG set in the Lands Between. Explore, fight demanding bosses and build your character your way.'],
        ['Elden Ring', 'rpg', 'xbox-live', 'EUROPE', 'Open-world action RPG set in the Lands Between. Explore, fight demanding bosses and build your character your way.'],
        ['Elden Ring', 'rpg', 'playstation-network', 'EUROPE', 'Open-world action RPG set in the Lands Between. Explore, fight demanding bosses and build your character your way.'],
        ['Cyberpunk 2077', 'rpg', 'steam', 'GLOBAL', 'Story-driven open-world RPG set in Night City. Customise your mercenary and choose how every job ends.'],
        ['Cyberpunk 2077', 'rpg', 'playstation-network', 'EUROPE', 'Story-driven open-world RPG set in Night City. Customise your mercenary and choose how every job ends.'],
        ["Baldur's Gate 3", 'rpg', 'steam', 'GLOBAL', 'Party-based fantasy RPG with turn-based combat, deep choices and full co-op support.'],
        ["Baldur's Gate 3", 'rpg', 'playstation-network', 'EUROPE', 'Party-based fantasy RPG with turn-based combat, deep choices and full co-op support.'],
        ['The Witcher 3: Wild Hunt Complete Edition', 'rpg', 'steam', 'GLOBAL', 'Monster-hunting open-world RPG, including both story expansions.'],
        ['Red Dead Redemption 2', 'action-adventure', 'steam', 'GLOBAL', 'Western open-world adventure following an outlaw gang at the end of the frontier era.'],
        ['Red Dead Redemption 2', 'action-adventure', 'xbox-live', 'EUROPE', 'Western open-world adventure following an outlaw gang at the end of the frontier era.'],
        ['Grand Theft Auto V', 'action-adventure', 'steam', 'GLOBAL', 'Open-world crime adventure with three playable characters and an online mode.'],
        ['Hogwarts Legacy', 'action-adventure', 'steam', 'GLOBAL', 'Open-world action RPG set in a magical school during the 1800s.'],
        ['Hogwarts Legacy', 'action-adventure', 'playstation-network', 'NORTH_AMERICA', 'Open-world action RPG set in a magical school during the 1800s.'],
        ['Minecraft', 'sandbox', 'xbox-live', 'GLOBAL', 'Build, explore and survive in a world made of blocks, alone or with friends.'],
        ['Stardew Valley', 'indie', 'steam', 'GLOBAL', 'Relaxing farming life sim: grow crops, raise animals and get to know the town.'],
        ['Stardew Valley', 'indie', 'nintendo-eshop', 'EUROPE', 'Relaxing farming life sim: grow crops, raise animals and get to know the town.'],
        ['Hades II', 'indie', 'steam', 'GLOBAL', 'Fast-paced roguelike action: fight through the underworld with a new set of godly powers.'],
        ['The Legend of Zelda: Tears of the Kingdom', 'action-adventure', 'nintendo-eshop', 'EUROPE', 'Open-world adventure across land and sky with freeform building and crafting.'],
        ['EA SPORTS FC 26', 'sports', 'playstation-network', 'EUROPE', 'Football simulation with club, career and online Ultimate Team modes.'],
        ['EA SPORTS FC 26', 'sports', 'xbox-live', 'EUROPE', 'Football simulation with club, career and online Ultimate Team modes.'],
        ['EA SPORTS FC 26', 'sports', 'ea-app', 'GLOBAL', 'Football simulation with club, career and online Ultimate Team modes.'],
        ['Forza Horizon 5', 'racing', 'xbox-live', 'GLOBAL', 'Open-world racing festival with hundreds of cars and changing seasons.'],
        ['Forza Horizon 5', 'racing', 'steam', 'GLOBAL', 'Open-world racing festival with hundreds of cars and changing seasons.'],
        ['Counter-Strike 2 Prime Status Upgrade', 'shooter', 'steam', 'GLOBAL', 'Upgrade to Prime status for Prime matchmaking, drops and souvenir eligibility.'],
        ['Call of Duty: Black Ops 6', 'shooter', 'xbox-live', 'NORTH_AMERICA', 'Military first-person shooter with campaign, multiplayer and zombies modes.'],
        ['Call of Duty: Black Ops 6', 'shooter', 'steam', 'GLOBAL', 'Military first-person shooter with campaign, multiplayer and zombies modes.'],
        ['Civilization VI', 'strategy', 'steam', 'GLOBAL', 'Turn-based strategy: build an empire to stand the test of time.'],
        ['Steam Wallet Gift Card 20 EUR', 'gift-cards', 'steam', 'EUROPE', 'Adds 20 EUR to a Steam Wallet. Redeemable only on accounts set to a euro region.'],
        ['PlayStation Store Gift Card 50 EUR', 'gift-cards', 'playstation-network', 'EUROPE', 'Adds 50 EUR to a PlayStation Network wallet for European accounts.'],
        ['Xbox Gift Card 25 EUR', 'gift-cards', 'xbox-live', 'EUROPE', 'Adds 25 EUR to a Microsoft account for games, apps and subscriptions.'],
        ['Nintendo eShop Card 25 EUR', 'gift-cards', 'nintendo-eshop', 'EUROPE', 'Adds 25 EUR to a Nintendo Account for eShop purchases.'],
        ['Xbox Game Pass Ultimate 1 Month', 'subscriptions', 'xbox-live', 'GLOBAL', 'One month of Game Pass Ultimate membership.'],
        ['PlayStation Plus Essential 12 Months', 'subscriptions', 'playstation-network', 'EUROPE', 'Twelve months of PlayStation Plus Essential membership.'],
    ];

    public function run(): void
    {
        $categories = collect([
            'RPG', 'Action & Adventure', 'Shooter', 'Sports', 'Racing', 'Strategy', 'Sandbox', 'Indie',
            'Gift Cards', 'Subscriptions',
        ])->mapWithKeys(fn (string $name) => [
            Str::slug($name === 'Action & Adventure' ? 'action-adventure' : $name) => Category::create([
                'name' => $name,
                'slug' => $name === 'Action & Adventure' ? 'action-adventure' : Str::slug($name),
            ]),
        ]);

        $platforms = collect([
            'steam' => 'Steam',
            'playstation-network' => 'PlayStation Network',
            'xbox-live' => 'Xbox Live',
            'nintendo-eshop' => 'Nintendo eShop',
            'ea-app' => 'EA app',
        ])->map(fn (string $name, string $slug) => Platform::create(['name' => $name, 'slug' => $slug]));

        $regions = collect([
            'GLOBAL' => 'Global',
            'EUROPE' => 'Europe',
            'NORTH_AMERICA' => 'North America',
        ])->map(fn (string $name, string $code) => Region::create(['name' => $name, 'code' => $code]));

        foreach (self::PRODUCTS as $index => [$title, $categorySlug, $platformSlug, $regionCode, $description]) {
            $platform = $platforms[$platformSlug];
            $region = $regions[$regionCode];
            $slug = Str::slug("{$title} {$platform->slug} {$region->code}");

            $product = Product::create([
                'category_id' => $categories[$categorySlug]->id,
                'platform_id' => $platform->id,
                'region_id' => $region->id,
                'title' => $title,
                'slug' => $slug,
                'description' => $description,
                'image_url' => "covers/{$slug}.svg",
            ]);

            // Stagger creation dates so "New arrivals" has a meaningful order.
            $product->forceFill(['created_at' => now()->subDays(count(self::PRODUCTS) - $index)])->save();
        }
    }
}
