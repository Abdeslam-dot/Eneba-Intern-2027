<?php

namespace Tests\Feature\Database;

use App\Enums\DigitalKeyStatus;
use App\Models\Cart;
use App\Models\DigitalKey;
use App\Models\HomepageSection;
use App\Models\Offer;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Database\QueryException;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/**
 * Phase 1 tests: the schema enforces the business rules at database level,
 * and the seeders produce a complete, consistent demo store.
 */
class SchemaTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeder_builds_a_complete_and_consistent_demo_store(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->assertGreaterThanOrEqual(30, Product::count());
        $this->assertSame(4, HomepageSection::where('is_active', true)->count());

        // Every product has at least one active offer with stock, so every product is buyable.
        $unbuyable = Product::whereDoesntHave('activeOffers', fn ($q) => $q->whereHas('availableKeys'))->count();
        $this->assertSame(0, $unbuyable);

        // Every sold key is linked to exactly one order line, and no available key is linked.
        $this->assertSame(0, DigitalKey::where('status', DigitalKeyStatus::Sold)->whereNull('order_item_id')->count());
        $this->assertSame(0, DigitalKey::where('status', DigitalKeyStatus::Available)->whereNotNull('order_item_id')->count());

        // Products with several sellers exist (the product page compares offers).
        $this->assertTrue(Product::has('offers', '>=', 3)->exists());
    }

    public function test_key_code_is_encrypted_at_rest_and_hidden_from_json(): void
    {
        $key = DigitalKey::factory()->create(['code' => 'DEMO-AAAAA-BBBBB-CCCCC-DDDDD']);

        $raw = DB::table('digital_keys')->where('id', $key->id)->value('code');
        $this->assertNotSame('DEMO-AAAAA-BBBBB-CCCCC-DDDDD', $raw);                 // ciphertext in the DB
        $this->assertSame('DEMO-AAAAA-BBBBB-CCCCC-DDDDD', $key->fresh()->code);    // decrypted in PHP
        $this->assertArrayNotHasKey('code', $key->toArray());                      // never leaks via JSON
    }

    public function test_the_same_activation_code_cannot_be_stored_twice(): void
    {
        $offer = Offer::factory()->create();
        DigitalKey::factory()->for($offer)->create(['code' => 'DEMO-DUPLI-CATE0-00000-00000']);

        $this->expectException(UniqueConstraintViolationException::class);
        DigitalKey::factory()->for($offer)->create(['code' => 'DEMO-DUPLI-CATE0-00000-00000']);
    }

    public function test_a_seller_has_only_one_offer_per_product(): void
    {
        $offer = Offer::factory()->create();

        $this->expectException(UniqueConstraintViolationException::class);
        Offer::factory()->create(['product_id' => $offer->product_id, 'seller_id' => $offer->seller_id]);
    }

    public function test_a_user_has_only_one_cart(): void
    {
        $user = User::factory()->create();
        Cart::create(['user_id' => $user->id]);

        $this->expectException(UniqueConstraintViolationException::class);
        Cart::create(['user_id' => $user->id]);
    }

    public function test_prices_are_exact_decimals_not_floats(): void
    {
        $product = Product::factory()->create();
        foreach (['0.10', '0.20'] as $price) {
            Offer::factory()->create(['product_id' => $product->id, 'price' => $price]);
        }

        // With FLOAT columns this could come back as 0.30000000000000004.
        $this->assertSame('0.30', (string) Offer::where('product_id', $product->id)->sum('price'));
        $this->assertSame('0.10', Offer::where('product_id', $product->id)->orderBy('price')->first()->price);
    }

    public function test_an_offer_that_still_has_keys_cannot_be_deleted(): void
    {
        $key = DigitalKey::factory()->create();

        $this->expectException(QueryException::class); // foreign key RESTRICT
        $key->offer->delete();
    }

    public function test_relationships_connect_products_offers_sellers_and_keys(): void
    {
        $offer = Offer::factory()->create();
        DigitalKey::factory()->count(2)->for($offer)->create();
        DigitalKey::factory()->sold()->for($offer)->create();

        $loaded = Offer::withCount('availableKeys')->with(['product.platform', 'product.region', 'seller'])->find($offer->id);

        $this->assertSame(2, $loaded->available_keys_count);
        $this->assertTrue($loaded->product->offers->contains($offer));
        $this->assertTrue($loaded->seller->offers->contains($offer));
        $this->assertNotNull($loaded->product->platform->name);
    }
}
