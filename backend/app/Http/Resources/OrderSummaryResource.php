<?php

namespace App\Http\Resources;

use App\Support\Money;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** One row in the order history list (no keys). @mixin \App\Models\Order */
class OrderSummaryResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'status' => $this->status->value,
            'total' => Money::format($this->total),
            'currency' => $this->currency,
            'created_at' => $this->created_at->toIso8601String(),
            'items_count' => (int) $this->items->sum('quantity'),
            'titles' => $this->items->pluck('product_title')->unique()->values(),
        ];
    }
}
