<?php

namespace Tests\Feature\Api;

use App\Models\Cart;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class OrderTest extends TestCase
{
    use CatalogTestHelpers, RefreshDatabase;

    /** Place an order for $user through the real checkout endpoint. */
    private function placeOrder(User $user, string $title, string $outcome = 'success'): int
    {
        Sanctum::actingAs($user);
        $offer = $this->productWithOffer($title, '10.00')->offers()->first();
        Cart::firstOrCreate(['user_id' => $user->id])->items()->create(['offer_id' => $offer->id, 'quantity' => 1]);

        return $this->postJson('/api/checkout', ['simulate' => $outcome])->json('data.id');
    }

    public function test_history_lists_only_my_orders_newest_first(): void
    {
        $me = User::factory()->create();
        $first = $this->placeOrder($me, 'First Game');
        $this->travel(1)->minutes();
        $second = $this->placeOrder($me, 'Second Game', 'decline');
        $this->placeOrder(User::factory()->create(), 'Someone Else');

        Sanctum::actingAs($me);
        $this->getJson('/api/orders')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.id', $second)
            ->assertJsonPath('data.0.status', 'failed')
            ->assertJsonPath('data.1.id', $first)
            ->assertJsonPath('data.1.titles', ['First Game'])
            ->assertJsonPath('data.1.items_count', 1)
            ->assertJsonPath('meta.total', 2)
            ->assertJsonMissingPath('data.0.items'); // the list never contains keys
    }

    public function test_order_details_show_keys_for_paid_orders_only(): void
    {
        $me = User::factory()->create();
        $paid = $this->placeOrder($me, 'Paid Game');
        $failed = $this->placeOrder($me, 'Failed Game', 'decline');

        $this->getJson("/api/orders/{$paid}")->assertOk()->assertJsonCount(1, 'data.items.0.keys');
        $this->getJson("/api/orders/{$failed}")->assertOk()->assertJsonPath('data.items.0.keys', []);
    }

    public function test_other_users_orders_are_not_found(): void
    {
        $theirs = $this->placeOrder(User::factory()->create(), 'Their Game');

        Sanctum::actingAs(User::factory()->create());
        $this->getJson("/api/orders/{$theirs}")->assertNotFound(); // no leak of keys or existence
    }

    public function test_orders_require_login(): void
    {
        $this->getJson('/api/orders')->assertUnauthorized();
        $this->getJson('/api/orders/1')->assertUnauthorized();
    }
}
