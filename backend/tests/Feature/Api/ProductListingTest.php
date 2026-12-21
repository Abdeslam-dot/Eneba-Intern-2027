<?php

namespace Tests\Feature\Api;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProductListingTest extends TestCase
{
    use CatalogTestHelpers, RefreshDatabase;

    public function test_it_lists_products_with_card_fields_and_pagination(): void
    {
        $this->productWithOffer('Alpha Quest', '19.99');

        $this->getJson('/api/products')
            ->assertOk()
            ->assertJsonStructure([
                'data' => [['id', 'slug', 'title', 'image_url', 'platform' => ['name', 'slug'], 'region' => ['name', 'code'],
                    'category' => ['name', 'slug'], 'price' => ['amount', 'original_amount', 'discount_percent', 'currency'],
                    'offers_count', 'in_stock']],
                'links', 'meta' => ['current_page', 'last_page', 'per_page', 'total'],
            ])
            ->assertJsonPath('data.0.price.amount', '19.99');
    }

    public function test_price_is_the_cheapest_active_offer_that_is_in_stock(): void
    {
        $product = $this->productWithOffer('Beta Racer', '30.00');
        $this->addOffer($product, '10.00', stock: 0);                 // sold out: ignored
        $this->addOffer($product, '12.00', stock: 2, active: false);  // paused: ignored
        $this->addOffer($product, '25.50', stock: 1);                 // cheapest buyable

        $this->getJson('/api/products')
            ->assertJsonPath('data.0.price.amount', '25.50')
            ->assertJsonPath('data.0.offers_count', 2)
            ->assertJsonPath('data.0.in_stock', true);
    }

    public function test_sold_out_products_are_listed_but_marked_out_of_stock(): void
    {
        $this->productWithOffer('Gamma Sold Out', '15.00', stock: 0);

        $this->getJson('/api/products')
            ->assertJsonPath('data.0.in_stock', false)
            ->assertJsonPath('data.0.price.amount', null);

        $this->getJson('/api/products?in_stock=1')->assertJsonCount(0, 'data');
    }

    public function test_it_filters_by_one_or_several_platforms(): void
    {
        $this->productWithOffer('Steam Game', '10.00', ['platform_id' => $this->platform('steam')->id]);
        $this->productWithOffer('Xbox Game', '10.00', ['platform_id' => $this->platform('xbox-live')->id]);
        $this->productWithOffer('Psn Game', '10.00', ['platform_id' => $this->platform('playstation-network')->id]);

        $this->getJson('/api/products?platform=xbox-live')
            ->assertJsonCount(1, 'data')->assertJsonPath('data.0.title', 'Xbox Game');

        $titles = collect($this->getJson('/api/products?platform=steam,xbox-live&sort=title')->json('data'))->pluck('title');
        $this->assertSame(['Steam Game', 'Xbox Game'], $titles->all());
    }

    public function test_it_filters_by_region(): void
    {
        $this->productWithOffer('Global Game', '10.00', ['region_id' => $this->region('GLOBAL')->id]);
        $this->productWithOffer('Europe Game', '10.00', ['region_id' => $this->region('EUROPE')->id]);

        $this->getJson('/api/products?region=EUROPE')
            ->assertJsonCount(1, 'data')->assertJsonPath('data.0.title', 'Europe Game');
    }

    public function test_it_filters_by_price_range_using_the_displayed_price(): void
    {
        $this->productWithOffer('Cheap', '5.00');
        $this->productWithOffer('Middle', '20.00');
        $this->productWithOffer('Expensive', '60.00');

        $titles = collect($this->getJson('/api/products?min_price=10&max_price=30')->json('data'))->pluck('title');
        $this->assertSame(['Middle'], $titles->all());
    }

    public function test_it_sorts_by_price_newest_and_popularity(): void
    {
        $old = $this->productWithOffer('Old Mid', '20.00', ['created_at' => now()->subDays(5)]);
        $new = $this->productWithOffer('New Cheap', '10.00', ['created_at' => now()]);
        $top = $this->productWithOffer('Top Expensive', '40.00', ['created_at' => now()->subDays(9)]);
        $this->sell($top, 5);
        $this->sell($old, 2);

        $titles = fn (string $sort) => collect($this->getJson("/api/products?sort={$sort}")->json('data'))->pluck('title')->all();

        $this->assertSame(['New Cheap', 'Old Mid', 'Top Expensive'], $titles('price_asc'));
        $this->assertSame(['Top Expensive', 'Old Mid', 'New Cheap'], $titles('price_desc'));
        $this->assertSame(['New Cheap', 'Old Mid', 'Top Expensive'], $titles('newest'));
        $this->assertSame(['Top Expensive', 'Old Mid', 'New Cheap'], $titles('popular'));
    }

    public function test_query_parameter_searches_and_combines_with_filters(): void
    {
        $this->productWithOffer('Elden Ring', '30.00', ['platform_id' => $this->platform('steam')->id]);
        $this->productWithOffer('Elden Ring', '35.00', ['platform_id' => $this->platform('xbox-live')->id]);
        $this->productWithOffer('Other Game', '30.00');

        $this->getJson('/api/products?q=eldn&platform=xbox-live')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.platform.slug', 'xbox-live');
    }

    public function test_pagination_respects_per_page(): void
    {
        foreach (range(1, 5) as $i) {
            $this->productWithOffer("Game {$i}", '10.00');
        }

        $this->getJson('/api/products?per_page=2&page=3')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('meta.total', 5)
            ->assertJsonPath('meta.last_page', 3);
    }

    public function test_invalid_parameters_return_422_with_field_errors(): void
    {
        $this->getJson('/api/products?sort=cheapest&min_price=50&max_price=10&platform=psx&per_page=500')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['sort', 'max_price', 'platform.0', 'per_page']);
    }
}
