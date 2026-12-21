<?php

namespace App\Exceptions;

use Illuminate\Http\JsonResponse;
use RuntimeException;
use Throwable;

/**
 * The keys to sell exist but cannot be decrypted (they were encrypted with another APP_KEY).
 * This is a server configuration fault, so unlike CheckoutException it IS logged.
 * Thrown inside the checkout transaction: nothing is sold or charged, the cart is kept.
 */
class KeyDeliveryException extends RuntimeException
{
    public static function unreadableKeys(Throwable $previous): self
    {
        return new self('Activation keys cannot be decrypted with the current APP_KEY (check APP_KEY / APP_PREVIOUS_KEYS).', 0, $previous);
    }

    public function render(): JsonResponse
    {
        return response()->json([
            'message' => 'Key delivery is temporarily unavailable. You were not charged and your cart was kept. Please try again later.',
        ], 503);
    }
}
