<?php

namespace App\Http\Controllers\Api;

use App\Enums\DigitalKeyStatus;
use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Offer;
use App\Models\Platform;
use App\Models\Region;
use App\Services\ProductQueryService;
use App\Support\Money;
use Illuminate\Http\JsonResponse;

/**
 * GET /api/filters — everything the store's filter sidebar needs, so React never
 * hardcodes platform, region or category lists.
 */
class FilterController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $buyablePrices = Offer::where('is_active', true)
            ->whereHas('digitalKeys', fn ($q) => $q->where('status', DigitalKeyStatus::Available));

        return response()->json(['data' => [
            'platforms' => Platform::withCount('products')->orderBy('name')->get()
                ->map(fn (Platform $p) => ['name' => $p->name, 'slug' => $p->slug, 'products_count' => $p->products_count]),
            'regions' => Region::withCount('products')->orderBy('name')->get()
                ->map(fn (Region $r) => ['name' => $r->name, 'code' => $r->code, 'products_count' => $r->products_count]),
            'categories' => Category::withCount('products')->orderBy('name')->get()
                ->map(fn (Category $c) => ['name' => $c->name, 'slug' => $c->slug, 'products_count' => $c->products_count]),
            'price' => [
                'min' => Money::format((clone $buyablePrices)->min('price')),
                'max' => Money::format((clone $buyablePrices)->max('price')),
                'currency' => 'EUR',
            ],
            'sorts' => array_values(array_diff(ProductQueryService::SORTS, ['relevance'])),
        ]]);
    }
}
