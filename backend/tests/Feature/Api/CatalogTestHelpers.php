<?php

namespace Tests\Feature\Api;

use App\Enums\OrderStatus;
use App\Models\Category;
use App\Models\DigitalKey;
use App\Models\Offer;
use App\Models\Order;
use App\Models\Platform;
use App\Models\Product;
use App\Models\Region;
use App\Models\User;

/** Small builders so each test creates exactly the data it asserts on. */
trait CatalogTestHelpers
{
    protected function platform(string $slug): Platform
    {
        return Platform::firstOrCreate(['slug' => $slug], ['name' => ucfirst($slug)]);
    }

    protected function region(string $code): Region
    {
        return Region::firstOrCreate(['code' => $code], ['name' => ucfirst(strtolower($code))]);
    }

    /** A product with one active offer at $price that has $stock available keys. */
    protected function productWithOffer(string $title, string $price, array $attributes = [], int $stock = 3, ?string $originalPrice = null): Product
    {
        $product = Product::factory()->create(array_merge([
            'title' => $title,
            'category_id' => Category::firstOrCreate(['slug' => 'games'], ['name' => 'Games'])->id,
            'platform_id' => $this->platform('steam')->id,
            'region_id' => $this->region('GLOBAL')->id,
        ], $attributes));

        $this->addOffer($product, $price, $stock, $originalPrice);

        return $product;
    }

    protected function addOffer(Product $product, string $price, int $stock = 3, ?string $originalPrice = null, bool $active = true): Offer
    {
        $offer = Offer::factory()->create([
            'product_id' => $product->id,
            'price' => $price,
            'original_price' => $originalPrice,
            'is_active' => $active,
        ]);
        DigitalKey::factory()->count($stock)->for($offer)->create();

        return $offer;
    }

    /** Record $quantity units of $product sold in an order with the given status. */
    protected function sell(Product $product, int $quantity, OrderStatus $status = OrderStatus::Paid): void
    {
        $offer = $product->offers()->first();
        $order = Order::create([
            'user_id' => User::factory()->create()->id,
            'status' => $status,
            'total' => $offer->price,
        ]);
        $order->items()->create([
            'offer_id' => $offer->id,
            'product_id' => $product->id,
            'product_title' => $product->title,
            'platform_name' => 'Steam',
            'region_name' => 'Global',
            'seller_name' => 'Test seller',
            'unit_price' => $offer->price,
            'quantity' => $quantity,
        ]);
    }
}
