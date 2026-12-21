<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    private function register(array $overrides = [])
    {
        return $this->postJson('/api/register', array_merge([
            'name' => 'Ada',
            'email' => 'ada@example.test',
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
        ], $overrides));
    }

    public function test_registration_creates_a_user_with_a_hashed_password_and_returns_a_token(): void
    {
        $this->register(['email' => '  Ada@Example.TEST '])
            ->assertCreated()
            ->assertJsonPath('data.user.email', 'ada@example.test')
            ->assertJsonStructure(['data' => ['user' => ['id', 'name', 'email'], 'token']])
            ->assertJsonMissingPath('data.user.password');

        $user = User::firstWhere('email', 'ada@example.test');
        $this->assertNotSame('secret123', $user->password);       // never stored as plain text
        $this->assertTrue(Hash::check('secret123', $user->password)); // but verifiable
    }

    public function test_registration_validates_input(): void
    {
        User::factory()->create(['email' => 'taken@example.test']);

        $this->register(['email' => 'taken@example.test', 'password' => 'short', 'password_confirmation' => 'different', 'name' => ''])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email', 'password', 'name']);

        $this->register(['email' => 'new@example.test', 'password' => 'onlyletters', 'password_confirmation' => 'onlyletters'])
            ->assertJsonValidationErrors(['password']); // must contain a number
    }

    public function test_login_returns_a_token_that_authenticates_requests(): void
    {
        User::factory()->create(['email' => 'ada@example.test', 'password' => 'secret123']);

        $token = $this->postJson('/api/login', ['email' => 'ADA@example.test', 'password' => 'secret123'])
            ->assertOk()
            ->json('data.token');

        $this->withToken($token)->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('data.email', 'ada@example.test');
    }

    public function test_wrong_credentials_get_the_same_generic_error(): void
    {
        User::factory()->create(['email' => 'ada@example.test', 'password' => 'secret123']);

        $wrongPassword = $this->postJson('/api/login', ['email' => 'ada@example.test', 'password' => 'nope12345']);
        $unknownEmail = $this->postJson('/api/login', ['email' => 'ghost@example.test', 'password' => 'nope12345']);

        $wrongPassword->assertUnprocessable()->assertJsonValidationErrors('email');
        $this->assertSame($wrongPassword->json('errors'), $unknownEmail->json('errors')); // no account enumeration
    }

    public function test_protected_routes_require_a_valid_token(): void
    {
        $this->getJson('/api/user')->assertUnauthorized()->assertJson(['message' => 'Unauthenticated.']);
        $this->getJson('/api/cart')->assertUnauthorized();
        $this->withToken('1|not-a-real-token')->getJson('/api/user')->assertUnauthorized();
    }

    public function test_logout_revokes_the_token(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('spa')->plainTextToken;

        $this->withToken($token)->postJson('/api/logout')->assertNoContent();
        $this->assertDatabaseCount('personal_access_tokens', 0);

        $this->app['auth']->forgetGuards(); // the test client caches the user; start a fresh "request"
        $this->withToken($token)->getJson('/api/user')->assertUnauthorized();
    }

    public function test_expired_tokens_are_rejected(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('spa')->plainTextToken;

        $this->travel(8)->days(); // tokens live 7 days

        $this->withToken($token)->getJson('/api/user')->assertUnauthorized();
    }

    public function test_login_attempts_are_rate_limited(): void
    {
        foreach (range(1, 5) as $_) {
            $this->postJson('/api/login', ['email' => 'ada@example.test', 'password' => 'wrong1234'])->assertUnprocessable();
        }

        $this->postJson('/api/login', ['email' => 'ada@example.test', 'password' => 'wrong1234'])->assertTooManyRequests();
    }
}
