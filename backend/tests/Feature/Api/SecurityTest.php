<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_api_responses_carry_security_headers(): void
    {
        $this->getJson('/api/filters')
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('X-Frame-Options', 'DENY')
            ->assertHeader('Referrer-Policy', 'no-referrer')
            ->assertHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
    }

    public function test_personal_responses_are_not_cached(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $cacheControl = $this->getJson('/api/cart')->headers->get('Cache-Control');

        $this->assertStringContainsString('no-store', $cacheControl);
        $this->assertStringContainsString('private', $cacheControl);
    }

    public function test_the_api_is_rate_limited(): void
    {
        $response = $this->getJson('/api/filters')->assertOk();

        $this->assertSame('120', $response->headers->get('X-RateLimit-Limit'));
    }

    public function test_errors_do_not_leak_internal_details_in_production(): void
    {
        config(['app.debug' => false]);

        $this->getJson('/api/products?sort=evil')->assertUnprocessable(); // validation is still explained
        $body = $this->getJson('/api/products/missing')->assertNotFound()->getContent();

        $this->assertStringNotContainsString('App\\\\Models', $body);
        $this->assertStringNotContainsString('trace', $body);
    }
}
