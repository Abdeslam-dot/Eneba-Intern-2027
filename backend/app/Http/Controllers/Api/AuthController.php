<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

/**
 * Token authentication with Laravel Sanctum.
 *
 * Register/login return a plain-text token ONCE; the database only stores its SHA-256 hash.
 * The frontend sends it back on every request as "Authorization: Bearer <token>".
 */
class AuthController extends Controller
{
    /** POST /api/register */
    public function register(RegisterRequest $request): JsonResponse
    {
        // The User model casts "password" as "hashed", so it is stored with bcrypt, never as plain text.
        $user = User::create($request->validated());

        return $this->tokenResponse($user, 201);
    }

    /** POST /api/login */
    public function login(LoginRequest $request): JsonResponse
    {
        $user = User::where('email', $request->validated('email'))->first();

        // Same message whether the email or the password is wrong, so the API does not reveal
        // which emails have accounts. Hash::check compares against the stored bcrypt hash.
        if (! $user || ! Hash::check($request->validated('password'), $user->password)) {
            throw ValidationException::withMessages(['email' => 'These credentials do not match our records.']);
        }

        return $this->tokenResponse($user, 200);
    }

    /** POST /api/logout: revokes only the token used for this request (other devices stay signed in). */
    public function logout(Request $request): Response
    {
        $request->user()->currentAccessToken()->delete();

        return response()->noContent();
    }

    /** GET /api/user: who am I? Used by the frontend to restore a session on page load. */
    public function me(Request $request): UserResource
    {
        return new UserResource($request->user());
    }

    private function tokenResponse(User $user, int $status): JsonResponse
    {
        $token = $user->createToken('spa')->plainTextToken;

        return response()->json(['data' => ['user' => new UserResource($user), 'token' => $token]], $status);
    }
}
