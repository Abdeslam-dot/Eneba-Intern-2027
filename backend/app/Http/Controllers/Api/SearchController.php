<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\SearchRequest;
use App\Http\Resources\ProductCardResource;
use App\Services\ProductQueryService;
use App\Services\SearchService;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * GET /api/search?q=... — quick results for the header search box.
 * The full, filterable results page uses GET /api/products?q=... instead.
 */
class SearchController extends Controller
{
    public function __invoke(SearchRequest $request, SearchService $search, ProductQueryService $products): AnonymousResourceCollection
    {
        $query = $request->validated('q');
        $ids = $search->matchingProductIds($query, (int) $request->validated('limit', 8));

        $results = $ids === []
            ? collect()
            : $products->cardQuery()
                ->whereIn('products.id', $ids)
                ->orderByRaw('FIELD(products.id, '.implode(',', $ids).')') // keep relevance order
                ->get();

        return ProductCardResource::collection($results)->additional([
            'meta' => ['query' => $query, 'count' => $results->count()],
        ]);
    }
}
