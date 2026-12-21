<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Http\Resources\OrderSummaryResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Order history. Orders are always looked up through $request->user()->orders(), so a user
 * can only ever see their own orders (someone else's id -> 404).
 */
class OrderController extends Controller
{
    /** GET /api/orders — newest first, 10 per page */
    public function index(Request $request): AnonymousResourceCollection
    {
        $orders = $request->user()->orders()
            ->with('items:id,order_id,product_title,quantity')
            ->latest()
            ->orderByDesc('id')
            ->paginate(10);

        return OrderSummaryResource::collection($orders);
    }

    /** GET /api/orders/{id} */
    public function show(Request $request, int $order): OrderResource
    {
        $order = $request->user()->orders()
            ->with(['items.digitalKeys', 'items.product', 'payment'])
            ->findOrFail($order);

        return new OrderResource($order);
    }
}
