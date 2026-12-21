<?php

use App\Http\Controllers\Api\FilterController;
use App\Http\Controllers\Api\HomepageController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\SearchController;
use Illuminate\Http\Request;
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

// --- Authenticated (Phase 4 adds register/login/logout; Phase 4-5 add cart/checkout/orders)
Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');
