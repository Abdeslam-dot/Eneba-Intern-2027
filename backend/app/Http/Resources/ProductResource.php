<?php

namespace App\Http\Resources;

use App\Models\Product;
use Illuminate\Http\Request;

/**
 * Product details page: the card fields plus the long description.
 *
 * @mixin Product
 */
class ProductResource extends ProductCardResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return parent::toArray($request) + [
            'description' => $this->description,
        ];
    }
}
