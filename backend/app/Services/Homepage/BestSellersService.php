<?php

namespace App\Services\Homepage;

use App\Models\Product;
use App\Services\ProductQueryService;
use Illuminate\Database\Eloquent\Collection;

/** Products ranked by units sold in paid orders. Only buyable products are shown. */
class BestSellersService
{
    public function __construct(private readonly ProductQueryService $products) {}

    /** @return Collection<int, Product> */
    public function get(int $limit): Collection
    {
        return $this->products->cardQuery()
            ->having('sold_count', '>', 0)
            ->having('offers_count', '>', 0)
            ->orderByDesc('sold_count')
            ->orderBy('products.id')
            ->limit($limit)
            ->get();
    }
}
