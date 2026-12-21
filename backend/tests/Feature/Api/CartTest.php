<?php

namespace Tests\Feature\Api;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CartTest extends TestCase
{
    use CatalogTestHelpers, RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
        Sanctum::actingAs($this->user); // authenticate all requests in this test as $user
    }

    public function test_cart_starts_empty(): void
    {
        $this->getJson('/api/cart')
            ->assertOk()
            ->assertJsonPath('data.items', [])
            ->assertJsonPath('data.summary', ['items_count' => 0, 'subtotal' => '0.00', 'currency' => 'EUR', 'can_checkout' => false]);
    }

    public function test_adding_an_offer_uses_the_database_price_not_the_client_price(): void
    {
        $offer = $this->productWithOffer('Alpha', '19.99')->offers()->first();

        $this->postJson('/api/cart/items', ['offer_id' => $offer->id, 'quantity' => 2, 'price' => '0.01'])
            ->assertCreated()
            ->assertJsonPath('data.items.0.offer.unit_price', '19.99')
            ->assertJsonPath('data.items.0.line_total', '39.98')
            ->assertJsonPath('data.summary.subtotal', '39.98')
            ->assertJsonPath('data.summary.items_count', 2)
            ->assertJsonPath('data.summary.can_checkout', true);
    }

    public function test_adding_the_same_offer_again_increases_the_quantity(): void
    {
        $offer = $this->productWithOffer('Alpha', '10.00', stock: 5)->offers()->first();

        $this->postJson('/api/cart/items', ['offer_id' => $offer->id]);
        $this->postJson('/api/cart/items', ['offer_id' => $offer->id, 'quantity' => 2])
            ->assertJsonCount(1, 'data.items')
            ->assertJsonPath('data.items.0.quantity', 3);
    }

    public function test_totals_add_up_exactly_in_cents(): void
    {
        $a = $this->productWithOffer('A', '0.10')->offers()->first();
        $b = $this->productWithOffer('B', '0.20')->offers()->first();

        $this->postJson('/api/cart/items', ['offer_id' => $a->id]);
        $this->postJson('/api/cart/items', ['offer_id' => $b->id])
            ->assertJsonPath('data.summary.subtotal', '0.30'); // not 0.30000000000000004
    }

    public function test_cannot_add_more_than_the_available_keys(): void
    {
        $offer = $this->productWithOffer('Scarce', '10.00', stock: 2)->offers()->first();

        $this->postJson('/api/cart/items', ['offer_id' => $offer->id, 'quantity' => 3])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['offer_id' => 'Only 2 keys left for this offer.']);
    }

    public function test_cannot_add_paused_or_sold_out_offers(): void
    {
        $product = $this->productWithOffer('Gamma', '10.00');
        $paused = $this->addOffer($product, '9.00', stock: 3, active: false);
        $soldOut = $this->addOffer($product, '8.00', stock: 0);

        $this->postJson('/api/cart/items', ['offer_id' => $paused->id])
            ->assertJsonValidationErrors(['offer_id' => 'This offer is no longer available.']);
        $this->postJson('/api/cart/items', ['offer_id' => $soldOut->id])
            ->assertJsonValidationErrors(['offer_id' => 'This offer is sold out.']);
        $this->postJson('/api/cart/items', ['offer_id' => 999999])->assertJsonValidationErrors('offer_id');
    }

    public function test_quantity_can_be_updated_within_stock(): void
    {
        $offer = $this->productWithOffer('Delta', '5.00', stock: 4)->offers()->first();
        $itemId = $this->postJson('/api/cart/items', ['offer_id' => $offer->id])->json('data.items.0.id');

        $this->patchJson("/api/cart/items/{$itemId}", ['quantity' => 4])
            ->assertOk()
            ->assertJsonPath('data.items.0.quantity', 4)
            ->assertJsonPath('data.summary.subtotal', '20.00');

        $this->patchJson("/api/cart/items/{$itemId}", ['quantity' => 5])->assertJsonValidationErrors('quantity');
        $this->patchJson("/api/cart/items/{$itemId}", ['quantity' => 0])->assertJsonValidationErrors('quantity');
    }

    public function test_items_can_be_removed(): void
    {
        $offer = $this->productWithOffer('Epsilon', '5.00')->offers()->first();
        $itemId = $this->postJson('/api/cart/items', ['offer_id' => $offer->id])->json('data.items.0.id');

        $this->deleteJson("/api/cart/items/{$itemId}")
            ->assertOk()
            ->assertJsonPath('data.items', []);
        $this->assertDatabaseMissing('cart_items', ['id' => $itemId]);
    }

    public function test_users_cannot_touch_other_users_cart_items(): void
    {
        $offer = $this->productWithOffer('Zeta', '5.00')->offers()->first();
        $otherUser = User::factory()->create();
        $foreignItem = CartItem::create([
            'cart_id' => Cart::create(['user_id' => $otherUser->id])->id,
            'offer_id' => $offer->id,
            'quantity' => 1,
        ]);

        // 404 (not 403): we don't even confirm that the item exists.
        $this->patchJson("/api/cart/items/{$foreignItem->id}", ['quantity' => 2])->assertNotFound();
        $this->deleteJson("/api/cart/items/{$foreignItem->id}")->assertNotFound();
        $this->assertDatabaseHas('cart_items', ['id' => $foreignItem->id, 'quantity' => 1]);
    }

    public function test_lines_that_became_unavailable_are_flagged_and_block_checkout(): void
    {
        $offer = $this->productWithOffer('Eta', '5.00', stock: 3)->offers()->first();
        $this->postJson('/api/cart/items', ['offer_id' => $offer->id, 'quantity' => 3]);

        // Meanwhile, two keys are sold to someone else.
        $offer->digitalKeys()->limit(2)->get()->each->update(['status' => 'sold']);

        $this->getJson('/api/cart')
            ->assertJsonPath('data.items.0.issue', 'low_stock')
            ->assertJsonPath('data.items.0.max_quantity', 1)
            ->assertJsonPath('data.summary.subtotal', '0.00')
            ->assertJsonPath('data.summary.can_checkout', false);

        $offer->update(['is_active' => false]);
        $this->getJson('/api/cart')->assertJsonPath('data.items.0.issue', 'inactive');
    }
}
