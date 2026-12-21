<?php

namespace Tests\Feature\Api;

use App\Enums\DigitalKeyStatus;
use App\Models\DigitalKey;
use App\Models\Offer;
use App\Models\Order;
use App\Models\User;
use Illuminate\Encryption\Encrypter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Tests\TestCase;

/**
 * The whole cart journey through the real HTTP API with a real Sanctum token (no
 * actingAs shortcut): login -> add -> read back -> demo checkout. Guards the production
 * report where the page showed an item that the server cart did not contain.
 */
class CartCheckoutLifecycleTest extends TestCase
{
    use CatalogTestHelpers, RefreshDatabase;

    private string $token;

    private Offer $offer;

    protected function setUp(): void
    {
        parent::setUp();
        User::factory()->create(['email' => 'buyer@example.test', 'password' => 'Secret12345!']);
        $this->token = $this->postJson('/api/login', ['email' => 'buyer@example.test', 'password' => 'Secret12345!'])
            ->assertOk()->json('data.token');
        $this->offer = $this->productWithOffer('Elden Ring', '36.79', stock: 3)->offers()->first();
    }

    private function api(string $method, string $uri, array $data = [])
    {
        return $this->withToken($this->token)->json($method, $uri, $data);
    }

    public function test_an_added_item_is_saved_and_returned_by_get_cart(): void
    {
        $this->api('POST', '/api/cart/items', ['offer_id' => $this->offer->id])
            ->assertCreated()
            ->assertJsonPath('data.items.0.offer.id', $this->offer->id)
            ->assertJsonPath('data.summary.subtotal', '36.79');

        // A separate request must read the same persisted cart (forget any per-request auth state).
        $this->app['auth']->forgetGuards();
        $this->api('GET', '/api/cart')
            ->assertOk()
            ->assertJsonPath('data.items.0.product.title', 'Elden Ring')
            ->assertJsonPath('data.items.0.quantity', 1)
            ->assertJsonPath('data.summary.items_count', 1)
            ->assertJsonPath('data.summary.can_checkout', true);

        $this->assertDatabaseHas('cart_items', ['offer_id' => $this->offer->id, 'quantity' => 1]);
    }

    public function test_successful_demo_checkout_uses_the_persisted_cart_and_empties_it(): void
    {
        $this->api('POST', '/api/cart/items', ['offer_id' => $this->offer->id])->assertCreated();

        $this->api('POST', '/api/checkout', ['simulate' => 'success'])
            ->assertCreated()
            ->assertJsonPath('data.status', 'paid')
            ->assertJsonPath('data.total', '36.79')
            ->assertJsonPath('data.items.0.product_title', 'Elden Ring')
            ->assertJsonCount(1, 'data.items.0.keys');

        $this->api('GET', '/api/cart')->assertOk()->assertJsonCount(0, 'data.items');
    }

    public function test_declined_demo_checkout_keeps_the_cart(): void
    {
        $this->api('POST', '/api/cart/items', ['offer_id' => $this->offer->id])->assertCreated();

        $this->api('POST', '/api/checkout', ['simulate' => 'decline'])
            ->assertStatus(402)
            ->assertJsonPath('data.status', 'failed');

        $this->api('GET', '/api/cart')->assertOk()->assertJsonPath('data.items.0.product.title', 'Elden Ring');
    }

    public function test_empty_cart_checkout_is_a_422_and_not_logged_as_a_server_error(): void
    {
        Log::spy();

        $this->api('POST', '/api/checkout', ['simulate' => 'success'])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Your cart is empty.');

        Log::shouldNotHaveReceived('error');
    }

    /** Production 2026-12-21: keys were installed with another APP_KEY -> "The MAC is invalid". */
    private function encryptKeysWithAnotherAppKey(): string
    {
        $otherKey = Encrypter::generateKey('aes-256-cbc');
        $other = new Encrypter($otherKey, 'aes-256-cbc');
        foreach (DB::table('digital_keys')->get(['id', 'code']) as $row) {
            DB::table('digital_keys')->where('id', $row->id)->update([
                'code' => $other->encryptString(Crypt::decryptString($row->code)),
            ]);
        }

        return 'base64:'.base64_encode($otherKey);
    }

    public function test_keys_encrypted_with_another_app_key_roll_back_the_checkout_instead_of_a_500(): void
    {
        $this->api('POST', '/api/cart/items', ['offer_id' => $this->offer->id])->assertCreated();
        $this->encryptKeysWithAnotherAppKey();
        Log::spy();

        $this->api('POST', '/api/checkout', ['simulate' => 'success'])
            ->assertStatus(503)
            ->assertJsonPath('message', 'Key delivery is temporarily unavailable. You were not charged and your cart was kept. Please try again later.');

        // Nothing was sold or saved, and the cart is still there for a retry.
        $this->assertSame(0, Order::count());
        $this->assertSame(0, DigitalKey::where('status', DigitalKeyStatus::Sold)->count());
        $this->api('GET', '/api/cart')->assertOk()->assertJsonPath('data.items.0.product.title', 'Elden Ring');
        // A configuration fault must be visible in the logs.
        Log::shouldHaveReceived('error')->once();
    }

    public function test_app_previous_keys_makes_keys_from_the_old_app_key_deliverable_again(): void
    {
        $this->api('POST', '/api/cart/items', ['offer_id' => $this->offer->id])->assertCreated();
        $originalCodes = DigitalKey::all()->pluck('code')->all();
        $oldKey = $this->encryptKeysWithAnotherAppKey();

        // What the Render fix does: APP_PREVIOUS_KEYS=<old key>.
        config(['app.previous_keys' => [$oldKey]]);
        $this->app->forgetInstance('encrypter');
        Crypt::clearResolvedInstances();

        $code = $this->api('POST', '/api/checkout', ['simulate' => 'success'])
            ->assertCreated()
            ->assertJsonPath('data.status', 'paid')
            ->json('data.items.0.keys.0.code');
        $this->assertContains($code, $originalCodes);
    }
}
