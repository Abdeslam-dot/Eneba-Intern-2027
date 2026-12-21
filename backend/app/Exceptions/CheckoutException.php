<?php

namespace App\Exceptions;

use Illuminate\Http\JsonResponse;
use RuntimeException;

/**
 * A checkout that cannot go ahead (empty cart, sold out, offer removed).
 * Laravel calls render() automatically, so controllers don't need try/catch.
 */
class CheckoutException extends RuntimeException
{
    public function __construct(string $message, private readonly int $status = 409)
    {
        parent::__construct($message);
    }

    public static function emptyCart(): self
    {
        return new self('Your cart is empty.', 422);
    }

    public static function unavailable(string $title): self
    {
        return new self("“{$title}” is no longer available from this seller. Please update your cart.");
    }

    public static function notEnoughKeys(string $title, int $left): self
    {
        return new self($left === 0
            ? "“{$title}” just sold out. Please update your cart."
            : "Only {$left} keys of “{$title}” are left. Please update your cart.");
    }

    public function render(): JsonResponse
    {
        return response()->json(['message' => $this->getMessage()], $this->status);
    }
}
