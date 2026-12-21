<?php

namespace App\Services\Homepage;

use App\Models\Product;
use App\Services\ProductQueryService;
use Illuminate\Database\Eloquent\Collection;

/**
 * Products whose cheapest buyable offer is discounted (original_price > price),
 * biggest discount first.
 */
class DealsService
{
    public function __construct(private readonly ProductQueryService $products) {}

    /** @return Collection<int, Product> */
    public function get(int $limit): Collection
    {
        return $this->products->cardQuery()
            ->havingRaw('lowest_original_price > lowest_price')
            ->orderByRaw('(lowest_original_price - lowest_price) / lowest_original_price DESC')
            ->orderBy('products.id')
            ->limit($limit)
            ->get();
    }
}
