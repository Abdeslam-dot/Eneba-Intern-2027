<?php

namespace App\Http\Resources;

use App\Enums\OrderStatus;
use App\Models\DigitalKey;
use App\Models\Order;
use App\Models\OrderItem;
use App\Support\Money;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Full order (details page and checkout result). Activation keys are included only for
 * PAID orders, and controllers only ever load orders that belong to the current user.
 *
 * @mixin Order
 */
class OrderResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $paid = $this->status === OrderStatus::Paid;

        return [
            'id' => $this->id,
            'status' => $this->status->value,
            'total' => Money::format($this->total),
            'currency' => $this->currency,
            'created_at' => $this->created_at->toIso8601String(),
            'paid_at' => $this->paid_at?->toIso8601String(),
            'payment' => $this->payment ? [
                'provider' => $this->payment->provider,
                'status' => $this->payment->status->value,
                'reference' => $this->payment->reference,
                'failure_reason' => $this->payment->failure_reason,
            ] : null,
            'items' => $this->items->map(fn (OrderItem $item) => [
                'id' => $item->id,
                'product_title' => $item->product_title,
                'product_slug' => $item->product?->slug,
                'image_url' => $item->product?->image_url ? asset($item->product->image_url) : null,
                'platform_name' => $item->platform_name,
                'region_name' => $item->region_name,
                'seller_name' => $item->seller_name,
                'unit_price' => Money::format($item->unit_price),
                'quantity' => $item->quantity,
                'line_total' => Money::fromCents(Money::toCents($item->unit_price) * $item->quantity),
                // The decrypted code is only revealed here, to the buyer of a paid order.
                'keys' => $paid
                    ? $item->digitalKeys->map(fn (DigitalKey $key) => ['id' => $key->id, 'code' => $key->code])->values()
                    : [],
            ])->values(),
        ];
    }
}
