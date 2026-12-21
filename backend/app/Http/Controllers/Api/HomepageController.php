<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\BannerResource;
use App\Http\Resources\ProductCardResource;
use App\Models\HomepageSection;
use App\Services\Homepage\BestSellersService;
use App\Services\Homepage\DealsService;
use App\Services\Homepage\HeroBannerService;
use App\Services\Homepage\NewArrivalsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * The homepage is assembled from independent blocks. GET /api/homepage says which blocks to
 * show and in which order; each block then loads its own content from its own endpoint and
 * service, so one slow or failing block does not break the others.
 */
class HomepageController extends Controller
{
    /** Block key => endpoint path. */
    private const ENDPOINTS = [
        'hero' => '/api/homepage/hero',
        'best_sellers' => '/api/homepage/best-sellers',
        'deals' => '/api/homepage/deals',
        'new_arrivals' => '/api/homepage/new-arrivals',
    ];

    /** GET /api/homepage — the layout: active blocks in display order. */
    public function index(): JsonResponse
    {
        $sections = HomepageSection::where('is_active', true)
            ->whereIn('key', array_keys(self::ENDPOINTS))
            ->orderBy('position')
            ->get()
            ->map(fn (HomepageSection $s) => [
                'key' => $s->key,
                'title' => $s->title,
                'endpoint' => self::ENDPOINTS[$s->key],
            ]);

        return response()->json(['data' => $sections]);
    }

    public function hero(HeroBannerService $service): AnonymousResourceCollection
    {
        return $this->block('hero', fn (int $limit) => BannerResource::collection($service->get($limit)));
    }

    public function bestSellers(BestSellersService $service): AnonymousResourceCollection
    {
        return $this->block('best_sellers', fn (int $limit) => ProductCardResource::collection($service->get($limit)));
    }

    public function deals(DealsService $service): AnonymousResourceCollection
    {
        return $this->block('deals', fn (int $limit) => ProductCardResource::collection($service->get($limit)));
    }

    public function newArrivals(NewArrivalsService $service): AnonymousResourceCollection
    {
        return $this->block('new_arrivals', fn (int $limit) => ProductCardResource::collection($service->get($limit)));
    }

    /** Reads the block's title and item limit from homepage_sections and adds them as meta. */
    private function block(string $key, callable $load): AnonymousResourceCollection
    {
        $section = HomepageSection::where('key', $key)->first();

        return $load($section->item_limit ?? 8)->additional([
            'meta' => ['key' => $key, 'title' => $section->title ?? null],
        ]);
    }
}
