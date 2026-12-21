<?php

namespace App\Console\Commands;

use App\Models\DigitalKey;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use Throwable;

/**
 * Installs the demo data set into an EMPTY database, on purpose and only once.
 *
 * Safety rules (production):
 *  - never runs automatically: it is not called by the container entrypoint;
 *  - requires --force, so it cannot be started by accident;
 *  - refuses if ANY business table already has rows, so existing users, products,
 *    offers, orders or keys are never touched (the seeders only insert anyway);
 *  - runs in ONE database transaction: either everything is inserted or nothing;
 *  - every inserted key must be a fictional "DEMO-" code, otherwise it rolls back.
 */
class DemoInstall extends Command
{
    protected $signature = 'demo:install {--force : Required. Confirms you really want to insert demo data}';

    protected $description = 'Insert the demo data set into an empty database (all-or-nothing, insert-only)';

    /** Every table that holds application data. Framework tables (cache, jobs, sessions) are ignored. */
    public const GUARDED_TABLES = [
        'users', 'personal_access_tokens',
        'categories', 'platforms', 'regions', 'products',
        'sellers', 'offers', 'digital_keys',
        'carts', 'cart_items',
        'orders', 'order_items', 'payments',
        'homepage_sections', 'banners',
    ];

    public const DEMO_KEY_PATTERN = '/^DEMO-[A-Z0-9]{5}(-[A-Z0-9]{5}){3}$/';

    public function handle(): int
    {
        if (! $this->option('force')) {
            $this->error('Refusing to run without --force. This inserts demo data into the configured database.');

            return self::FAILURE;
        }

        $notEmpty = array_values(array_filter(
            self::GUARDED_TABLES,
            fn (string $table) => DB::table($table)->exists(),
        ));

        if ($notEmpty !== []) {
            $this->error('Refusing to install demo data: these tables already contain rows: '.implode(', ', $notEmpty).'.');
            $this->line('Nothing was changed. Demo data can only be installed into an empty database.');

            return self::FAILURE;
        }

        $this->info('Database is empty: installing demo data in a single transaction...');

        try {
            DB::transaction(function () {
                $this->callSilently('db:seed', ['--class' => DatabaseSeeder::class, '--force' => true]) === self::SUCCESS
                    || throw new RuntimeException('the seeders reported a failure');

                $this->assertOnlyDemoKeys();
            });
        } catch (Throwable $e) {
            $this->error('Demo install failed and was rolled back, nothing was saved: '.$e->getMessage());

            return self::FAILURE;
        }

        $this->info(sprintf(
            'Demo data installed: %d products, %d offers, %d demo keys, %d users, %d orders.',
            DB::table('products')->count(),
            DB::table('offers')->count(),
            DB::table('digital_keys')->count(),
            DB::table('users')->count(),
            DB::table('orders')->count(),
        ));

        return self::SUCCESS;
    }

    /** Throws (and so rolls the transaction back) if any key is not a fictional DEMO- code. */
    private function assertOnlyDemoKeys(): void
    {
        foreach (DigitalKey::query()->lazyById(500) as $key) {
            if (! preg_match(self::DEMO_KEY_PATTERN, (string) $key->code)) {
                throw new RuntimeException("key #{$key->id} is not a DEMO- code");
            }
        }
    }
}
