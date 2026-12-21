<?php

namespace App\Services\Homepage;

use App\Models\Banner;
use Illuminate\Database\Eloquent\Collection;

/** Hero carousel: active banners whose optional schedule includes "now". */
class HeroBannerService
{
    /** @return Collection<int, Banner> */
    public function get(int $limit): Collection
    {
        return Banner::query()
            ->where('is_active', true)
            ->where(fn ($q) => $q->whereNull('starts_at')->orWhere('starts_at', '<=', now()))
            ->where(fn ($q) => $q->whereNull('ends_at')->orWhere('ends_at', '>', now()))
            ->orderBy('position')
            ->limit($limit)
            ->get();
    }
}
