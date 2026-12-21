<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    // Note: WithoutModelEvents is intentionally NOT used here. DigitalKey relies on its
    // "saving" model event to fill code_hash, so model events must stay switched on.

    public function run(): void
    {
        $this->call([
            CatalogSeeder::class,
            MarketplaceSeeder::class,
            DemoUserSeeder::class,
            DemoOrderSeeder::class,
            HomepageSeeder::class,
        ]);
    }
}
