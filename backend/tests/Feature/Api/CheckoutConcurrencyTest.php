<?php

namespace Tests\Feature\Api;

use App\Enums\DigitalKeyStatus;
use App\Enums\OrderStatus;
use App\Models\Cart;
use App\Models\DigitalKey;
use App\Models\Order;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTruncation;
use Symfony\Component\Process\Process;
use Tests\TestCase;

/**
 * "Digital keys must never be sold twice" tested with REAL concurrency: several separate PHP
 * processes check out at the same instant and compete for the same keys in MySQL.
 *
 * This test commits data for real (other processes must see it), so it uses
 * DatabaseTruncation (empty the tables afterwards) instead of RefreshDatabase (which keeps
 * everything inside one transaction that other processes cannot see).
 */
class CheckoutConcurrencyTest extends TestCase
{
    use CatalogTestHelpers, DatabaseTruncation;

    private const BUYERS = 6;

    /**
     * DatabaseTruncation empties the tables BEFORE a test. Because this test commits real
     * rows, also empty them AFTER it, so tests that run later start from a clean database.
     */
    protected function tearDown(): void
    {
        $this->truncateTablesForAllConnections();
        parent::tearDown();
    }

    public function test_simultaneous_buyers_cannot_get_the_same_key(): void
    {
        $offer = $this->productWithOffer('Last Copy', '9.99', stock: 2)->offers()->first();

        $buyers = User::factory()->count(self::BUYERS)->create();
        foreach ($buyers as $buyer) {
            Cart::create(['user_id' => $buyer->id])->items()->create(['offer_id' => $offer->id, 'quantity' => 1]);
        }

        $results = $this->runSimultaneously($buyers->pluck('id')->all());

        // Exactly 2 buyers (= stock) succeed; everyone else is told it sold out.
        $this->assertSame(2, count(array_filter($results, fn ($r) => $r['result'] === 'paid')), json_encode($results));
        $this->assertSame(self::BUYERS - 2, count(array_filter($results, fn ($r) => $r['result'] === 'rejected')));

        // Database is consistent: 2 paid orders, 2 sold keys, each linked to a different order line.
        $this->assertSame(2, Order::where('status', OrderStatus::Paid)->count());
        $this->assertSame(0, Order::where('status', '!=', OrderStatus::Paid)->count()); // rejected = nothing saved
        $soldKeys = DigitalKey::where('status', DigitalKeyStatus::Sold)->get();
        $this->assertCount(2, $soldKeys);
        $this->assertCount(2, $soldKeys->pluck('order_item_id')->unique());
        $this->assertSame(0, DigitalKey::where('status', DigitalKeyStatus::Available)->count());
    }

    /** @return array<int, array{result: string}> */
    private function runSimultaneously(array $userIds): array
    {
        $startAt = microtime(true) + 3; // time for every process to boot Laravel first
        $env = [
            'APP_ENV' => 'testing',
            'DB_CONNECTION' => config('database.default'),
            'DB_DATABASE' => config('database.connections.'.config('database.default').'.database'),
        ];

        $processes = array_map(function (int $userId) use ($startAt, $env) {
            $process = new Process(
                [PHP_BINARY, base_path('tests/Concurrency/checkout_worker.php'), (string) $userId, (string) $startAt],
                base_path(),
                $env,
            );
            $process->start();

            return $process;
        }, $userIds);

        return array_map(function (Process $process) {
            $process->wait();
            $this->assertTrue($process->isSuccessful(), $process->getErrorOutput().$process->getOutput());

            return json_decode($process->getOutput(), true);
        }, $processes);
    }
}
