<?php

namespace App\Models;

use App\Enums\DigitalKeyStatus;
use Database\Factories\DigitalKeyFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * One activation key. The code is encrypted at rest and hidden from JSON by default:
 * it is only revealed to the buyer of a paid order, through an explicit API resource.
 */
#[Fillable(['offer_id', 'code', 'status', 'order_item_id', 'sold_at'])]
#[Hidden(['code', 'code_hash'])]
class DigitalKey extends Model
{
    /** @use HasFactory<DigitalKeyFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return [
            'code' => 'encrypted',               // encrypt on save, decrypt on read (uses APP_KEY)
            'status' => DigitalKeyStatus::class, // string column <-> PHP enum
            'sold_at' => 'datetime',
        ];
    }

    /**
     * Model events: whenever the code changes, store a hash of it. The unique index on
     * code_hash then makes the database reject the same activation code twice.
     */
    protected static function booted(): void
    {
        static::saving(function (DigitalKey $key): void {
            if ($key->isDirty('code')) {
                $key->code_hash = hash('sha256', $key->code);
            }
        });
    }

    /** @return BelongsTo<Offer, $this> */
    public function offer(): BelongsTo
    {
        return $this->belongsTo(Offer::class);
    }

    /** @return BelongsTo<OrderItem, $this> */
    public function orderItem(): BelongsTo
    {
        return $this->belongsTo(OrderItem::class);
    }
}
