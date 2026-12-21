<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ProductIndexRequest;
use App\Http\Resources\OfferResource;
use App\Http\Resources\ProductCardResource;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use App\Services\ProductQueryService;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Thin controller: the request validates input, the service runs the query,
 * the resource shapes the JSON. No business rules live here.
 */
class ProductController extends Controller
{
    public function __construct(private readonly ProductQueryService $products) {}

    /** GET /api/products — store listing with filters, sorting and pagination. */
    public function index(ProductIndexRequest $request): AnonymousResourceCollection
    {
        return ProductCardResource::collection($this->products->paginate($request->filters()));
    }

    /** GET /api/products/{slug} — product details. Unknown slug -> 404. */
    public function show(string $slug): ProductResource
    {
        $product = $this->products->cardQuery()->where('products.slug', $slug)->firstOrFail();

        return new ProductResource($product);
    }

    /** GET /api/products/{slug}/offers — active seller offers, in stock first, cheapest first. */
    public function offers(string $slug): AnonymousResourceCollection
    {
        $product = Product::where('slug', $slug)->firstOrFail();

        $offers = $product->activeOffers()
            ->with('seller')
            ->withCount('availableKeys')
            ->orderByRaw('available_keys_count = 0') // in-stock offers first
            ->orderBy('price')
            ->orderBy('id')
            ->get();

        return OfferResource::collection($offers);
    }
}
