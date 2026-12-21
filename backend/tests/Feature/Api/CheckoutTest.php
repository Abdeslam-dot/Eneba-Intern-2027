<?php

namespace Tests\Feature\Api;

use App\Enums\DigitalKeyStatus;
use App\Models\Cart;
use App\Models\DigitalKey;
use App\Models\Offer;
use App\Models\Order;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CheckoutTest extends TestCase
{
    use CatalogTestHelpers, RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
        Sanctum::actingAs($this->user);
    }

    private function putInCart(Offer $offer, int $quantity = 1, ?User $user = null): void
    {
        Cart::firstOrCreate(['user_id' => ($user ?? $this->user)->id])
            ->items()->create(['offer_id' => $offer->id, 'quantity' => $quantity]);
    }

    private function offer(string $title, string $price, int $stock = 3): Offer
    {
        return $this->productWithOffer($title, $price, stock: $stock)->offers()->first();
    }

    public function test_successful_checkout_creates_a_paid_order_and_delivers_keys(): void
    {
        $a = $this->offer('Alpha', '19.99', stock: 3);
        $b = $this->offer('Beta', '5.50', stock: 1);
        $this->putInCart($a, 2);
        $this->putInCart($b, 1);

        $response = $this->postJson('/api/checkout', ['simulate' => 'success'])
            ->assertCreated()
            ->assertJsonPath('data.status', 'paid')
            ->assertJsonPath('data.total', '45.48')          // 2 × 19.99 + 5.50, from the database
            ->assertJsonPath('data.payment.status', 'succeeded')
            ->assertJsonPath('data.payment.provider', 'demo')
            ->assertJsonCount(2, 'data.items.0.keys')
            ->assertJsonCount(1, 'data.items.1.keys');

        $this->assertMatchesRegularExpression('/^DEMO-/', $response->json('data.items.0.keys.0.code')); // decrypted for the buyer

        $order = Order::firstOrFail();
        $this->assertSame(3, DigitalKey::where('status', DigitalKeyStatus::Sold)->whereNotNull('order_item_id')->count());
        $this->assertSame(1, $a->availableKeys()->count()); // 3 - 2 = 1 left
        $this->assertSame(0, $b->availableKeys()->count());
        $this->assertNotNull($order->paid_at);
        $this->assertDatabaseCount('cart_items', 0); // cart emptied
    }

    public function test_order_keeps_the_purchase_price_after_the_offer_price_changes(): void
    {
        $offer = $this->offer('Gamma', '30.00');
        $this->putInCart($offer);
        $orderId = $this->postJson('/api/checkout', ['simulate' => 'success'])->json('data.id');

        $offer->update(['price' => '99.99']);

        $this->getJson("/api/orders/{$orderId}")
            ->assertJsonPath('data.items.0.unit_price', '30.00')
            ->assertJsonPath('data.total', '30.00')
            ->assertJsonPath('data.items.0.seller_name', $offer->seller->name);
    }

    public function test_declined_payment_saves_a_failed_order_without_selling_keys(): void
    {
        $offer = $this->offer('Delta', '10.00', stock: 2);
        $this->putInCart($offer, 2);

        $this->postJson('/api/checkout', ['simulate' => 'decline'])
            ->assertStatus(402)
            ->assertJsonPath('data.status', 'failed')
            ->assertJsonPath('data.payment.status', 'failed')
            ->assertJsonPath('data.payment.failure_reason', 'Payment declined (simulated).')
            ->assertJsonPath('data.items.0.keys', [])
            ->assertJsonStructure(['message']);

        $this->assertSame(2, $offer->availableKeys()->count()); // nothing sold
        $this->assertDatabaseCount('cart_items', 1);              // cart kept for a retry

        // Retrying with a successful payment works and uses the same keys.
        $this->postJson('/api/checkout', ['simulate' => 'success'])->assertCreated();
        $this->assertSame(0, $offer->availableKeys()->count());
    }

    public function test_not_enough_keys_rolls_back_everything(): void
    {
        $ok = $this->offer('Plenty', '10.00', stock: 5);
        $scarce = $this->offer('Scarce', '10.00', stock: 1);
        $this->putInCart($ok, 2);
        $this->putInCart($scarce, 2); // only 1 key exists

        $this->postJson('/api/checkout', ['simulate' => 'success'])
            ->assertConflict()
            ->assertJsonPath('message', 'Only 1 keys of “Scarce” are left. Please update your cart.');

        // All-or-nothing: not even the "Plenty" keys were sold, and no order or payment exists.
        $this->assertSame(5, $ok->availableKeys()->count());
        $this->assertSame(1, $scarce->availableKeys()->count());
        $this->assertDatabaseCount('orders', 0);
        $this->assertDatabaseCount('payments', 0);
        $this->assertDatabaseCount('cart_items', 2);
    }

    public function test_a_paused_offer_cannot_be_checked_out(): void
    {
        $offer = $this->offer('Epsilon', '10.00');
        $this->putInCart($offer);
        $offer->update(['is_active' => false]);

        $this->postJson('/api/checkout', ['simulate' => 'success'])->assertConflict();
        $this->assertDatabaseCount('orders', 0);
    }

    public function test_the_last_key_goes_to_only_one_buyer(): void
    {
        $offer = $this->offer('Last One', '10.00', stock: 1);
        $other = User::factory()->create();
        $this->putInCart($offer);
        $this->putInCart($offer, 1, $other);

        $this->postJson('/api/checkout', ['simulate' => 'success'])->assertCreated();

        Sanctum::actingAs($other);
        $this->postJson('/api/checkout', ['simulate' => 'success'])
            ->assertConflict()
            ->assertJsonPath('message', '“Last One” just sold out. Please update your cart.');

        $this->assertSame(1, DigitalKey::where('status', DigitalKeyStatus::Sold)->count());
        $this->assertSame(1, Order::count());
    }

    public function test_checking_out_twice_does_not_create_a_second_order(): void
    {
        $this->putInCart($this->offer('Zeta', '10.00'));

        $this->postJson('/api/checkout', ['simulate' => 'success'])->assertCreated();
        $this->postJson('/api/checkout', ['simulate' => 'success'])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Your cart is empty.');

        $this->assertSame(1, Order::count());
    }

    public function test_input_is_validated_and_login_is_required(): void
    {
        $this->postJson('/api/checkout', [])->assertJsonValidationErrors('simulate');
        $this->postJson('/api/checkout', ['simulate' => 'free-money'])->assertJsonValidationErrors('simulate');
        $this->postJson('/api/checkout', ['simulate' => 'success'])->assertUnprocessable(); // empty cart
    }

    public function test_checkout_requires_login(): void
    {
        $this->app['auth']->forgetGuards();
        $this->app['auth']->guard('sanctum')->forgetUser();
        $this->refreshApplication(); // drop Sanctum::actingAs from setUp

        $this->postJson('/api/checkout', ['simulate' => 'success'])->assertUnauthorized();
    }
}
