<?php

namespace App\Http\Resources;

use App\Models\Cart;
use App\Models\CartItem;
use App\Services\CartService;
use App\Support\Money;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * The cart as the frontend sees it. Every price and total here is computed on the server
 * from the offers table at the moment of the request.
 *
 * Each line carries an "issue" when it can no longer be bought as-is:
 *  inactive  - the seller paused the offer
 *  sold_out  - no keys left
 *  low_stock - fewer keys left than the quantity in the cart
 * Lines with an issue are excluded from the subtotal and block checkout.
 *
 * @mixin Cart
 */
class CartResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $lines = $this->items->map(fn (CartItem $item) => $this->line($item));
        $buyable = $lines->whereNull('issue');

        return [
            'items' => $lines->map(fn (array $line) => collect($line)->except('line_total_cents'))->values(),
            'summary' => [
                'items_count' => $lines->sum('quantity'),
                'subtotal' => Money::fromCents($buyable->sum('line_total_cents')),
                'currency' => 'EUR',
                'can_checkout' => $lines->isNotEmpty() && $buyable->count() === $lines->count(),
            ],
        ];
    }

    /** @return array<string, mixed> */
    private function line(CartItem $item): array
    {
        $offer = $item->offer;
        $product = $offer->product;
        $stock = (int) $offer->available_keys_count;
        $lineTotal = Money::toCents($offer->price) * $item->quantity;

        $issue = match (true) {
            ! $offer->is_active => 'inactive',
            $stock === 0 => 'sold_out',
            $stock < $item->quantity => 'low_stock',
            default => null,
        };

        return [
            'id' => $item->id,
            'quantity' => $item->quantity,
            'product' => [
                'slug' => $product->slug,
                'title' => $product->title,
                'image_url' => $product->image_url ? asset($product->image_url) : null,
                'platform' => ['name' => $product->platform->name, 'slug' => $product->platform->slug],
                'region' => ['name' => $product->region->name, 'code' => $product->region->code],
            ],
            'offer' => [
                'id' => $offer->id,
                'seller' => ['name' => $offer->seller->name, 'slug' => $offer->seller->slug],
                'unit_price' => Money::format($offer->price),
                'currency' => $offer->currency,
            ],
            'stock' => $stock,
            'max_quantity' => min($stock, CartService::MAX_QUANTITY_PER_LINE),
            'line_total' => Money::fromCents($lineTotal),
            'line_total_cents' => $lineTotal,
            'issue' => $issue,
        ];
    }
}
