<?php

namespace App\Models;

use App\Enums\DigitalKeyStatus;
use Database\Factories\OfferFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * One seller's price for one product.
 *
 * Stock is not stored here: it is the number of this offer's keys with status "available".
 * Use Offer::withCount('availableKeys') to load it as $offer->available_keys_count.
 */
#[Fillable(['product_id', 'seller_id', 'price', 'original_price', 'currency', 'is_active'])]
class Offer extends Model
{
    /** @use HasFactory<OfferFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return [
            // "decimal:2" keeps money as a string like "59.99" in PHP, avoiding float rounding errors.
            'price' => 'decimal:2',
            'original_price' => 'decimal:2',
            'is_active' => 'boolean',
        ];
    }

    /** @return BelongsTo<Product, $this> */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    /** @return BelongsTo<Seller, $this> */
    public function seller(): BelongsTo
    {
        return $this->belongsTo(Seller::class);
    }

    /** @return HasMany<DigitalKey, $this> */
    public function digitalKeys(): HasMany
    {
        return $this->hasMany(DigitalKey::class);
    }

    /** @return HasMany<DigitalKey, $this> */
    public function availableKeys(): HasMany
    {
        return $this->hasMany(DigitalKey::class)->where('status', DigitalKeyStatus::Available);
    }
}
