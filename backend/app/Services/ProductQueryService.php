<?php

namespace App\Services;

use App\Enums\DigitalKeyStatus;
use App\Enums\OrderStatus;
use App\Models\DigitalKey;
use App\Models\Offer;
use App\Models\OrderItem;
use App\Models\Product;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Query\Builder as QueryBuilder;

/**
 * Builds every "list of products" query in the app (store, search, homepage blocks),
 * so price, stock and sorting rules are defined in one place.
 *
 * Each product row gets computed columns (SQL subqueries, no N+1 queries):
 *  - lowest_price           cheapest ACTIVE offer that still has an available key
 *  - lowest_original_price  that offer's crossed-out price (for discount badges)
 *  - offers_count           number of active, in-stock offers (sellers to compare)
 *  - sold_count             units sold in PAID orders (for "best sellers" / popular sort)
 */
class ProductQueryService
{
    public const SORTS = ['popular', 'price_asc', 'price_desc', 'newest', 'title', 'relevance'];

    public function __construct(private readonly SearchService $search) {}

    /** Base query used by every product list: relations + computed columns. */
    public function cardQuery(): Builder
    {
        return Product::query()
            ->select('products.*')
            ->with(['platform', 'region', 'category'])
            ->selectSub($this->buyableOffers()->selectRaw('MIN(offers.price)'), 'lowest_price')
            ->selectSub(
                $this->buyableOffers()->select('offers.original_price')->orderBy('offers.price')->orderBy('offers.id')->limit(1),
                'lowest_original_price'
            )
            ->selectSub($this->buyableOffers()->selectRaw('COUNT(*)'), 'offers_count')
            ->selectSub($this->soldUnits(), 'sold_count');
    }

    /**
     * Store listing with filters, sorting and pagination.
     *
     * @param  array{q?: string, platform?: string[], region?: string[], category?: string[],
     *               min_price?: numeric, max_price?: numeric, in_stock?: bool, sort?: string, per_page?: int}  $filters
     */
    public function paginate(array $filters): LengthAwarePaginator
    {
        $query = $this->cardQuery();
        $searchIds = null;

        if (! empty($filters['q'])) {
            $searchIds = $this->search->matchingProductIds($filters['q']);
            // whereIn with an empty list matches nothing, which is the correct result.
            $query->whereIn('products.id', $searchIds);
        }

        foreach (['platform' => 'platform', 'region' => 'region', 'category' => 'category'] as $param => $relation) {
            if (! empty($filters[$param])) {
                $column = $relation === 'region' ? 'code' : 'slug';
                $query->whereHas($relation, fn (Builder $q) => $q->whereIn($column, $filters[$param]));
            }
        }

        // Price filters use the same "lowest buyable price" the customer sees on the card.
        if (isset($filters['min_price'])) {
            $query->where($this->buyableOffers()->selectRaw('MIN(offers.price)'), '>=', $filters['min_price']);
        }
        if (isset($filters['max_price'])) {
            $query->where($this->buyableOffers()->selectRaw('MIN(offers.price)'), '<=', $filters['max_price']);
        }
        if (! empty($filters['in_stock'])) {
            $query->whereExists($this->buyableOffers()->selectRaw('1'));
        }

        $sort = $filters['sort'] ?? ($searchIds !== null ? 'relevance' : 'popular');
        $this->applySort($query, $sort, $searchIds);

        return $query->paginate($filters['per_page'] ?? 24)->withQueryString();
    }

    /** @param  array<int,int>|null  $searchIds */
    public function applySort(Builder $query, string $sort, ?array $searchIds = null): void
    {
        match ($sort) {
            // Products with no buyable offer (NULL price) always go last.
            'price_asc' => $query->orderByRaw('lowest_price IS NULL, lowest_price ASC'),
            'price_desc' => $query->orderByRaw('lowest_price IS NULL, lowest_price DESC'),
            'newest' => $query->orderByDesc('products.created_at'),
            'title' => $query->orderBy('products.title'),
            'relevance' => $searchIds
                // Keep the order the search service ranked them in.
                ? $query->orderByRaw('FIELD(products.id, '.implode(',', array_map('intval', $searchIds)).')')
                : $query->orderByDesc('sold_count'),
            default => $query->orderByDesc('sold_count'), // popular
        };

        $query->orderBy('products.id'); // stable order for pagination
    }

    /** Active offers of the current product that still have at least one available key. */
    private function buyableOffers(): QueryBuilder
    {
        return Offer::query()->toBase()
            ->whereColumn('offers.product_id', 'products.id')
            ->where('offers.is_active', true)
            ->whereExists(
                DigitalKey::query()->toBase()
                    ->selectRaw('1')
                    ->whereColumn('digital_keys.offer_id', 'offers.id')
                    ->where('digital_keys.status', DigitalKeyStatus::Available->value)
            );
    }

    /** Units of the current product sold in paid orders. */
    private function soldUnits(): QueryBuilder
    {
        return OrderItem::query()->toBase()
            ->selectRaw('COALESCE(SUM(order_items.quantity), 0)')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->whereColumn('order_items.product_id', 'products.id')
            ->where('orders.status', OrderStatus::Paid->value);
    }
}
