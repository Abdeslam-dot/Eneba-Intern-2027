<?php

namespace App\Services\Homepage;

use App\Models\Product;
use App\Services\ProductQueryService;
use Illuminate\Database\Eloquent\Collection;

/** Most recently added products that can be bought right now. */
class NewArrivalsService
{
    public function __construct(private readonly ProductQueryService $products) {}

    /** @return Collection<int, Product> */
    public function get(int $limit): Collection
    {
        return $this->products->cardQuery()
            ->having('offers_count', '>', 0)
            ->orderByDesc('products.created_at')
            ->orderByDesc('products.id')
            ->limit($limit)
            ->get();
    }
}
