<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CartController;
use App\Http\Controllers\Api\CheckoutController;
use App\Http\Controllers\Api\FilterController;
use App\Http\Controllers\Api\HomepageController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\SearchController;
use Illuminate\Support\Facades\Route;

/*
| Every route in this file is automatically prefixed with /api (see bootstrap/app.php).
*/

// --- Public catalog (no login needed) ---------------------------------------------------
Route::get('/products', [ProductController::class, 'index']);
Route::get('/products/{slug}', [ProductController::class, 'show']);
Route::get('/products/{slug}/offers', [ProductController::class, 'offers']);
Route::get('/search', SearchController::class);
Route::get('/filters', FilterController::class);

// --- Homepage blocks: one endpoint per block ---------------------------------------------
Route::prefix('homepage')->controller(HomepageController::class)->group(function () {
    Route::get('/', 'index');
    Route::get('/hero', 'hero');
    Route::get('/best-sellers', 'bestSellers');
    Route::get('/deals', 'deals');
    Route::get('/new-arrivals', 'newArrivals');
});

// --- Authentication --------------------------------------------------------------------
// throttle:auth = at most 5 attempts per minute per email + IP (see AppServiceProvider).
Route::middleware('throttle:auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
});

// --- Requires "Authorization: Bearer <token>"; without a valid token -> 401 -------------------
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user', [AuthController::class, 'me']);

    Route::get('/cart', [CartController::class, 'show']);
    Route::post('/cart/items', [CartController::class, 'store']);
    Route::patch('/cart/items/{item}', [CartController::class, 'update'])->whereNumber('item');
    Route::delete('/cart/items/{item}', [CartController::class, 'destroy'])->whereNumber('item');

    // Simulated payment only (DEMO). At most 10 checkout attempts per minute per user.
    Route::post('/checkout', CheckoutController::class)->middleware('throttle:10,1');

    Route::get('/orders', [OrderController::class, 'index']);
    Route::get('/orders/{order}', [OrderController::class, 'show'])->whereNumber('order');
});
