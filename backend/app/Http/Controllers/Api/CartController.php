<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AddCartItemRequest;
use App\Http\Requests\UpdateCartItemRequest;
use App\Http\Resources\CartResource;
use App\Models\Cart;
use App\Services\CartService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Every action returns the full, recalculated cart, so the UI never computes totals itself. */
class CartController extends Controller
{
    public function __construct(private readonly CartService $carts) {}

    /** GET /api/cart */
    public function show(Request $request): JsonResponse
    {
        return $this->respond($this->carts->load($this->carts->cartFor($request->user())), 200);
    }

    /** POST /api/cart/items  { offer_id, quantity? } */
    public function store(AddCartItemRequest $request): JsonResponse
    {
        $cart = $this->carts->addItem(
            $request->user(),
            (int) $request->validated('offer_id'),
            (int) ($request->validated('quantity') ?? 1),
        );

        return $this->respond($cart, 201);
    }

    /** PATCH /api/cart/items/{id}  { quantity } */
    public function update(UpdateCartItemRequest $request, int $item): JsonResponse
    {
        return $this->respond($this->carts->updateItem($request->user(), $item, (int) $request->validated('quantity')), 200);
    }

    /** DELETE /api/cart/items/{id} */
    public function destroy(Request $request, int $item): JsonResponse
    {
        return $this->respond($this->carts->removeItem($request->user(), $item), 200);
    }

    /**
     * Explicit status codes: Laravel's resources answer 201 automatically when the model was
     * created during the request, which would make the very first GET /api/cart (that creates
     * the cart) return "201 Created". A test caught this.
     */
    private function respond(Cart $cart, int $status): JsonResponse
    {
        return (new CartResource($cart))->response()->setStatusCode($status);
    }
}
