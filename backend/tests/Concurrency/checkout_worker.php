<?php

/**
 * Helper for CheckoutConcurrencyTest (not part of the app).
 *
 * Runs ONE checkout in its own PHP process, so several of these started together really
 * compete for the same keys in MySQL, like simultaneous customers would.
 *
 * Usage: php tests/Concurrency/checkout_worker.php <userId> <startAtUnixMicrotime>
 */

use App\Exceptions\CheckoutException;
use App\Models\User;
use App\Services\CheckoutService;
use Illuminate\Contracts\Console\Kernel;

require __DIR__.'/../../vendor/autoload.php';
$app = require __DIR__.'/../../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

[, $userId, $startAt] = $argv;

// Wait for the common start time so all workers hit the database at the same moment.
while (microtime(true) < (float) $startAt) {
    usleep(200);
}

try {
    $order = app(CheckoutService::class)->checkout(User::findOrFail((int) $userId), 'success');
    echo json_encode(['result' => 'paid', 'order_id' => $order->id]);
} catch (CheckoutException $e) {
    echo json_encode(['result' => 'rejected', 'message' => $e->getMessage()]);
}
