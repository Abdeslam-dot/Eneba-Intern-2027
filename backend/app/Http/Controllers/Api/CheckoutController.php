<?php

namespace App\Http\Controllers\Api;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\CheckoutRequest;
use App\Http\Resources\OrderResource;
use App\Services\CheckoutService;
use Illuminate\Http\JsonResponse;

class CheckoutController extends Controller
{
    /**
     * POST /api/checkout  { simulate: "success" | "decline" }
     *  201 paid order with keys | 402 declined (failed order, cart kept)
     *  409 sold out / offer removed (nothing saved) | 422 empty cart or invalid input
     */
    public function __invoke(CheckoutRequest $request, CheckoutService $checkout): JsonResponse
    {
        $order = $checkout->checkout($request->user(), $request->validated('simulate'));
        $order->load(['items.digitalKeys', 'items.product', 'payment']);

        $declined = $order->status === OrderStatus::Failed;

        return (new OrderResource($order))
            ->additional($declined ? ['message' => 'Payment declined (demo). Your cart was kept, so you can try again.'] : [])
            ->response()
            ->setStatusCode($declined ? 402 : 201);
    }
}
