<?php

namespace App\Support;

/** Formatting helpers for money values that arrive from the database as decimal strings. */
final class Money
{
    /** "34.7" | 34.7 | null -> "34.70" | null. Always 2 decimals, never a float in JSON. */
    public static function format(string|int|float|null $amount): ?string
    {
        return $amount === null ? null : number_format((float) $amount, 2, '.', '');
    }

    /**
     * "34.79" -> 3479. Money arithmetic (totals) is done in integer cents, so no float
     * rounding can ever creep in. Expects a decimal string as stored in DECIMAL(10,2).
     */
    public static function toCents(string|int|float $amount): int
    {
        $normalized = number_format((float) $amount, 2, '.', ''); // "34.7" -> "34.70"

        return (int) str_replace('.', '', $normalized);
    }

    /** 3479 -> "34.79" */
    public static function fromCents(int $cents): string
    {
        return number_format($cents / 100, 2, '.', '');
    }

    /** Whole-number discount for badges, e.g. price 30 / original 40 -> 25. Null if no discount. */
    public static function discountPercent(string|float|null $price, string|float|null $original): ?int
    {
        if ($price === null || $original === null || (float) $original <= (float) $price) {
            return null;
        }

        return (int) round((1 - (float) $price / (float) $original) * 100);
    }
}
