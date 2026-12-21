<?php

namespace Tests\Feature;

use App\Console\Commands\DemoInstall;
use App\Models\DigitalKey;
use App\Models\Offer;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Middleware\TrustProxies;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/** Behaviour the production container relies on (docker/entrypoint.sh, Render's proxy). */
class DeploymentTest extends TestCase
{
    use RefreshDatabase;

    public function test_demo_install_requires_force(): void
    {
        $this->artisan('demo:install')->assertFailed();
        $this->assertSame(0, Product::count());
        $this->assertSame(0, User::count());
    }

    public function test_demo_install_fills_an_empty_database_with_demo_keys_only(): void
    {
        $this->artisan('demo:install', ['--force' => true])
            ->expectsOutputToContain('Demo data installed')
            ->assertSuccessful();

        $this->assertGreaterThan(0, Product::count());
        $this->assertGreaterThan(0, Offer::count());
        $this->assertGreaterThan(0, Order::count());
        $this->assertTrue(User::where('email', 'demo@eneba.test')->exists());

        $keys = DigitalKey::all();
        $this->assertGreaterThan(0, $keys->count());
        foreach ($keys as $key) {
            $this->assertMatchesRegularExpression(DemoInstall::DEMO_KEY_PATTERN, $key->code);
        }
    }

    public function test_demo_install_refuses_a_second_run_and_changes_nothing(): void
    {
        $this->artisan('demo:install', ['--force' => true])->assertSuccessful();
        $counts = [Product::count(), Offer::count(), DigitalKey::count(), User::count(), Order::count()];

        $this->artisan('demo:install', ['--force' => true])
            ->expectsOutputToContain('already contain rows')
            ->assertFailed();

        $this->assertSame($counts, [Product::count(), Offer::count(), DigitalKey::count(), User::count(), Order::count()]);
    }

    public function test_demo_install_refuses_when_only_real_users_exist_and_never_touches_them(): void
    {
        // The case that half-seeded the old command: a real account, empty catalog.
        $real = User::factory()->create(['email' => 'demo@eneba.test', 'password' => 'real-customer-pass-1']);
        $hash = $real->password;

        $this->artisan('demo:install', ['--force' => true])
            ->expectsOutputToContain('users')
            ->assertFailed();

        $this->assertSame(0, Product::count());
        $this->assertSame(0, DigitalKey::count());
        $this->assertSame(1, User::count());
        $this->assertSame($hash, $real->fresh()->password);
    }

    public function test_seeding_errors_roll_everything_back(): void
    {
        // Every seeder succeeds, then a failure happens at the very end.
        $this->app->bind(DatabaseSeeder::class, fn () => new class extends DatabaseSeeder
        {
            public function run(): void
            {
                parent::run();
                throw new \RuntimeException('simulated failure after all inserts');
            }
        });

        $this->artisan('demo:install', ['--force' => true])
            ->expectsOutputToContain('rolled back')
            ->assertFailed();

        foreach (DemoInstall::GUARDED_TABLES as $table) {
            $this->assertSame(0, DB::table($table)->count(), "$table should be empty after rollback");
        }
    }

    public function test_behind_a_trusted_proxy_urls_use_https(): void
    {
        putenv('TRUSTED_PROXIES=*');
        $this->refreshApplication(); // re-read config, as the container does at start
        $this->artisan('migrate');
        $product = Product::factory()->create(['image_url' => 'covers/x.svg']);
        Offer::factory()->for($product)->create();

        $response = $this->getJson("/api/products/{$product->slug}", ['X-Forwarded-Proto' => 'https']);

        $this->assertStringStartsWith('https://', $response->json('data.image_url'));
        $response->assertHeader('Strict-Transport-Security');

        putenv('TRUSTED_PROXIES');
        TrustProxies::flushState();
    }

    public function test_without_trusted_proxies_forwarded_headers_are_ignored(): void
    {
        $product = Product::factory()->create(['image_url' => 'covers/x.svg']);

        $response = $this->getJson("/api/products/{$product->slug}", ['X-Forwarded-Proto' => 'https']);

        // A client cannot pretend to be behind HTTPS (or fake its IP) when no proxy is trusted.
        $this->assertStringStartsWith('http://', $response->json('data.image_url'));
        $response->assertHeaderMissing('Strict-Transport-Security');
    }
}
