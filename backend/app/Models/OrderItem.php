<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A purchased line. The *_name, product_title and unit_price columns are a snapshot taken at
 * purchase time, so later price or catalog changes never rewrite a customer's history.
 */
#[Fillable([
    'order_id', 'offer_id', 'product_id',
    'product_title', 'platform_name', 'region_name', 'seller_name',
    'unit_price', 'quantity',
])]
class OrderItem extends Model
{
    protected function casts(): array
    {
        return [
            'unit_price' => 'decimal:2',
            'quantity' => 'integer',
        ];
    }

    /** @return BelongsTo<Order, $this> */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    /** @return BelongsTo<Offer, $this> */
    public function offer(): BelongsTo
    {
        return $this->belongsTo(Offer::class);
    }

    /** @return BelongsTo<Product, $this> */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    /** The keys delivered for this line (one per unit of quantity). @return HasMany<DigitalKey, $this> */
    public function digitalKeys(): HasMany
    {
        return $this->hasMany(DigitalKey::class);
    }
}
