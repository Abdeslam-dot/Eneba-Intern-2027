<?php

namespace App\Http\Resources;

use App\Models\Offer;
use App\Support\Money;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * One seller offer on the product page. Never contains key codes: those only appear on
 * a paid order belonging to the current user.
 *
 * @mixin Offer
 */
class OfferResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $stock = (int) $this->available_keys_count;

        return [
            'id' => $this->id,
            'seller' => [
                'name' => $this->seller->name,
                'slug' => $this->seller->slug,
                'rating' => Money::format($this->seller->rating), // same 2-decimal formatting
            ],
            'price' => [
                'amount' => Money::format($this->price),
                'original_amount' => Money::discountPercent($this->price, $this->original_price) ? Money::format($this->original_price) : null,
                'discount_percent' => Money::discountPercent($this->price, $this->original_price),
                'currency' => $this->currency,
            ],
            'stock' => $stock,
            'in_stock' => $stock > 0,
        ];
    }
}
