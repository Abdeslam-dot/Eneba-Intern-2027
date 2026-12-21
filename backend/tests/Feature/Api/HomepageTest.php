<?php

namespace Tests\Feature\Api;

use App\Enums\OrderStatus;
use App\Models\Banner;
use App\Models\HomepageSection;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class HomepageTest extends TestCase
{
    use CatalogTestHelpers, RefreshDatabase;

    private function section(string $key, int $position, bool $active = true, int $limit = 8): void
    {
        HomepageSection::create(['key' => $key, 'title' => ucfirst($key), 'position' => $position, 'is_active' => $active, 'item_limit' => $limit]);
    }

    public function test_layout_lists_active_blocks_in_order_with_their_endpoints(): void
    {
        $this->section('deals', 2);
        $this->section('hero', 1);
        $this->section('new_arrivals', 3, active: false);

        $this->getJson('/api/homepage')
            ->assertOk()
            ->assertExactJson(['data' => [
                ['key' => 'hero', 'title' => 'Hero', 'endpoint' => '/api/homepage/hero'],
                ['key' => 'deals', 'title' => 'Deals', 'endpoint' => '/api/homepage/deals'],
            ]]);
    }

    public function test_hero_returns_only_active_banners_inside_their_schedule(): void
    {
        $this->section('hero', 1);
        $base = ['image_url' => 'banners/x.svg', 'cta_label' => 'Go', 'cta_url' => '/store'];
        Banner::create($base + ['title' => 'Live', 'position' => 2]);
        Banner::create($base + ['title' => 'First', 'position' => 1]);
        Banner::create($base + ['title' => 'Disabled', 'position' => 0, 'is_active' => false]);
        Banner::create($base + ['title' => 'Expired', 'position' => 0, 'ends_at' => now()->subDay()]);
        Banner::create($base + ['title' => 'Future', 'position' => 0, 'starts_at' => now()->addDay()]);

        $this->getJson('/api/homepage/hero')
            ->assertOk()
            ->assertJsonPath('meta.title', 'Hero')
            ->assertJsonPath('data.0.cta.url', '/store')
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.title', 'First')
            ->assertJsonPath('data.1.title', 'Live');
    }

    public function test_best_sellers_rank_by_units_sold_in_paid_orders_only(): void
    {
        $this->section('best_sellers', 1);
        $a = $this->productWithOffer('Sold Three', '10.00');
        $b = $this->productWithOffer('Sold Five', '10.00');
        $c = $this->productWithOffer('Only Failed Orders', '10.00');
        $this->productWithOffer('Never Sold', '10.00');
        $this->sell($a, 3);
        $this->sell($b, 5);
        $this->sell($c, 50, OrderStatus::Failed);

        $titles = collect($this->getJson('/api/homepage/best-sellers')->assertOk()->json('data'))->pluck('title')->all();
        $this->assertSame(['Sold Five', 'Sold Three'], $titles);
    }

    public function test_deals_show_discounted_products_biggest_discount_first(): void
    {
        $this->section('deals', 1);
        $this->productWithOffer('Ten Percent', '90.00', originalPrice: '100.00');
        $this->productWithOffer('Half Price', '50.00', originalPrice: '100.00');
        $this->productWithOffer('Full Price', '40.00');
        $this->productWithOffer('Sold Out Deal', '10.00', stock: 0, originalPrice: '100.00');

        $response = $this->getJson('/api/homepage/deals')->assertOk();

        $this->assertSame(['Half Price', 'Ten Percent'], collect($response->json('data'))->pluck('title')->all());
        $response->assertJsonPath('data.0.price.discount_percent', 50)
            ->assertJsonPath('data.0.price.original_amount', '100.00');
    }

    public function test_new_arrivals_are_newest_first_and_respect_the_item_limit(): void
    {
        $this->section('new_arrivals', 1, limit: 2);
        $this->productWithOffer('Oldest', '10.00', ['created_at' => now()->subDays(3)]);
        $this->productWithOffer('Newest', '10.00', ['created_at' => now()]);
        $this->productWithOffer('Middle', '10.00', ['created_at' => now()->subDay()]);
        $this->productWithOffer('Newest But Sold Out', '10.00', ['created_at' => now()->addMinute()], stock: 0);

        $titles = collect($this->getJson('/api/homepage/new-arrivals')->json('data'))->pluck('title')->all();
        $this->assertSame(['Newest', 'Middle'], $titles);
    }
}
