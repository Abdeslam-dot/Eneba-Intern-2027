<?php

namespace App\Services;

use Illuminate\Support\Str;

/**
 * DEMO ONLY: pretends to charge a payment. No card data is collected and no real payment
 * provider is called. The customer picks the outcome ("success" or "decline") so both
 * paths can be demonstrated and tested.
 *
 * A real integration (e.g. Stripe) would replace this class behind the same method.
 */
class PaymentSimulator
{
    public const PROVIDER = 'demo';

    /** @return array{succeeded: bool, reference: string, failure_reason: ?string} */
    public function charge(int $amountCents, string $currency, string $outcome): array
    {
        return [
            'succeeded' => $outcome === 'success',
            'reference' => 'DEMO-PAY-'.Str::upper(Str::random(12)),
            'failure_reason' => $outcome === 'success' ? null : 'Payment declined (simulated).',
        ];
    }
}
