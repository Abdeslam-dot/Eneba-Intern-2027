<?php

namespace App\Http\Resources;

use App\Models\Product;
use App\Support\Money;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * The compact product shape used by every list (store, search, homepage blocks).
 * Expects a model loaded through ProductQueryService::cardQuery() (computed price columns).
 *
 * @mixin Product
 */
class ProductCardResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $lowest = Money::format($this->lowest_price);
        $original = Money::format($this->lowest_original_price);

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'title' => $this->title,
            'image_url' => $this->image_url ? asset($this->image_url) : null,
            'platform' => ['name' => $this->platform->name, 'slug' => $this->platform->slug],
            'region' => ['name' => $this->region->name, 'code' => $this->region->code],
            'category' => ['name' => $this->category->name, 'slug' => $this->category->slug],
            'price' => [
                'amount' => $lowest,                                         // "from" price, or null when sold out
                'original_amount' => Money::discountPercent($lowest, $original) ? $original : null,
                'discount_percent' => Money::discountPercent($lowest, $original),
                'currency' => 'EUR',
            ],
            'offers_count' => (int) $this->offers_count,
            'in_stock' => (int) $this->offers_count > 0,
        ];
    }
}
