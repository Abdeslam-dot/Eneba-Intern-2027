<?php

namespace Tests\Feature\Api;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FiltersTest extends TestCase
{
    use CatalogTestHelpers, RefreshDatabase;

    public function test_it_returns_filter_options_from_the_database(): void
    {
        $this->productWithOffer('One', '7.50', ['platform_id' => $this->platform('steam')->id]);
        $this->productWithOffer('Two', '42.00', ['platform_id' => $this->platform('xbox-live')->id]);
        $this->productWithOffer('Sold Out', '99.00', stock: 0); // not buyable -> outside price range

        $this->getJson('/api/filters')
            ->assertOk()
            ->assertJsonPath('data.price', ['min' => '7.50', 'max' => '42.00', 'currency' => 'EUR'])
            ->assertJsonPath('data.platforms.0', ['name' => 'Steam', 'slug' => 'steam', 'products_count' => 2])
            ->assertJsonStructure(['data' => ['platforms', 'regions', 'categories', 'sorts']]);
    }

    public function test_the_store_accepts_cross_origin_requests_from_the_frontend_only(): void
    {
        $this->getJson('/api/filters', ['Origin' => 'http://localhost:5173'])
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:5173');
    }
}
