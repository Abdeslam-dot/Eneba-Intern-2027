<?php

namespace Tests\Feature\Api;

use App\Models\Seller;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProductDetailsTest extends TestCase
{
    use CatalogTestHelpers, RefreshDatabase;

    public function test_it_shows_a_product_by_slug(): void
    {
        $product = $this->productWithOffer('Delta Force', '22.00', ['description' => 'Tactical shooter.']);

        $this->getJson("/api/products/{$product->slug}")
            ->assertOk()
            ->assertJsonPath('data.title', 'Delta Force')
            ->assertJsonPath('data.description', 'Tactical shooter.')
            ->assertJsonPath('data.price.amount', '22.00');
    }

    public function test_unknown_product_returns_a_clean_json_404(): void
    {
        $this->getJson('/api/products/does-not-exist')
            ->assertNotFound()
            ->assertExactJson(['message' => 'Resource not found.']); // no internal class names leaked
    }

    public function test_offers_are_active_only_in_stock_first_then_cheapest_first(): void
    {
        $product = $this->productWithOffer('Epsilon', '30.00', stock: 2);
        $this->addOffer($product, '10.00', stock: 0);                // cheapest but sold out -> last
        $this->addOffer($product, '20.00', stock: 5, originalPrice: '25.00');
        $this->addOffer($product, '5.00', stock: 9, active: false);  // paused -> hidden

        $response = $this->getJson("/api/products/{$product->slug}/offers")->assertOk();

        $this->assertSame(['20.00', '30.00', '10.00'], collect($response->json('data'))->pluck('price.amount')->all());
        $response->assertJsonPath('data.0.stock', 5)
            ->assertJsonPath('data.0.price.discount_percent', 20)
            ->assertJsonPath('data.0.price.original_amount', '25.00')
            ->assertJsonPath('data.2.in_stock', false)
            ->assertJsonStructure(['data' => [['id', 'seller' => ['name', 'slug', 'rating'], 'price', 'stock', 'in_stock']]]);
    }

    public function test_offers_never_expose_key_codes(): void
    {
        $product = $this->productWithOffer('Zeta', '9.99');

        $body = $this->getJson("/api/products/{$product->slug}/offers")->getContent();

        $this->assertStringNotContainsString('DEMO-', $body);
        $this->assertStringNotContainsString('code', $body);
    }

    public function test_offers_for_unknown_product_return_404(): void
    {
        Seller::factory()->create();

        $this->getJson('/api/products/missing/offers')->assertNotFound();
    }
}
