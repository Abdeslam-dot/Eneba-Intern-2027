<?php

namespace App\Services;

use App\Enums\DigitalKeyStatus;
use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Exceptions\CheckoutException;
use App\Exceptions\KeyDeliveryException;
use App\Models\Cart;
use App\Models\CartItem;
use App\Models\DigitalKey;
use App\Models\Order;
use App\Models\User;
use App\Support\Money;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Turns the user's cart into an order, takes a (simulated) payment and delivers keys.
 *
 * Everything happens inside ONE database transaction:
 *   either every step succeeds and is saved together, or nothing is saved at all.
 *
 *  1. Lock the user's cart row          -> a double-click cannot check out the same cart twice.
 *  2. Re-read every offer from the DB   -> prices come from the database, never the browser.
 *  3. Lock the keys to sell             -> SELECT ... FOR UPDATE: another checkout that wants
 *                                          the same keys must WAIT until we commit, and then
 *                                          sees them as "sold". A key can never be sold twice.
 *  4. Create the order + price snapshot
 *  5. Charge the (demo) payment
 *  6a. Paid:     mark keys sold, link them to the order lines, empty the cart.
 *  6b. Declined: record the failed order and payment; keys stay available, cart is kept.
 *
 * If anything throws (e.g. not enough keys), the transaction is rolled back automatically:
 * no order, no payment, no key is changed.
 */
class CheckoutService
{
    public function __construct(private readonly PaymentSimulator $payments) {}

    public function checkout(User $user, string $simulatedOutcome): Order
    {
        return DB::transaction(function () use ($user, $simulatedOutcome) {
            // 1. Lock the cart. A second request from the same user waits here, and then finds
            //    the cart already emptied by the first one.
            $cart = Cart::where('user_id', $user->id)->lockForUpdate()->first();

            /** @var Collection<int, CartItem> $items */
            $items = $cart
                ? $cart->items()->with(['offer.product.platform', 'offer.product.region', 'offer.seller'])
                    ->orderBy('offer_id') // always lock in the same order -> no deadlocks between checkouts
                    ->get()
                : collect();

            if ($items->isEmpty()) {
                throw CheckoutException::emptyCart();
            }

            // 2 + 3. Check each line and lock exactly the keys we would sell.
            $keysByItem = [];
            $totalCents = 0;
            foreach ($items as $item) {
                $offer = $item->offer;
                if (! $offer->is_active) {
                    throw CheckoutException::unavailable($offer->product->title);
                }

                $keys = DigitalKey::where('offer_id', $offer->id)
                    ->where('status', DigitalKeyStatus::Available)
                    ->orderBy('id')
                    ->limit($item->quantity)
                    ->lockForUpdate()
                    ->get();

                if ($keys->count() < $item->quantity) {
                    throw CheckoutException::notEnoughKeys($offer->product->title, $keys->count());
                }

                // Never sell a key the buyer could not receive: check that every code can be
                // decrypted BEFORE anything is saved (wrong APP_KEY -> roll back, not a lost sale).
                try {
                    $keys->each(fn (DigitalKey $key) => $key->code);
                } catch (DecryptException $e) {
                    throw KeyDeliveryException::unreadableKeys($e);
                }

                $keysByItem[$item->id] = $keys;
                $totalCents += Money::toCents($offer->price) * $item->quantity;
            }

            // 4. The order, with a snapshot of what was bought and at what price.
            $order = Order::create([
                'user_id' => $user->id,
                'status' => OrderStatus::Pending,
                'total' => Money::fromCents($totalCents),
                'currency' => 'EUR',
            ]);

            $orderItems = [];
            foreach ($items as $item) {
                $offer = $item->offer;
                $orderItems[$item->id] = $order->items()->create([
                    'offer_id' => $offer->id,
                    'product_id' => $offer->product_id,
                    'product_title' => $offer->product->title,
                    'platform_name' => $offer->product->platform->name,
                    'region_name' => $offer->product->region->name,
                    'seller_name' => $offer->seller->name,
                    'unit_price' => $offer->price,
                    'quantity' => $item->quantity,
                ]);
            }

            // 5. Simulated payment.
            $result = $this->payments->charge($totalCents, 'EUR', $simulatedOutcome);

            $order->payment()->create([
                'provider' => PaymentSimulator::PROVIDER,
                'status' => $result['succeeded'] ? PaymentStatus::Succeeded : PaymentStatus::Failed,
                'amount' => $order->total,
                'currency' => 'EUR',
                'reference' => $result['reference'],
                'failure_reason' => $result['failure_reason'],
            ]);

            if (! $result['succeeded']) {
                // 6b. Keep the failed attempt for the customer's history. Keys are untouched and
                //     the locks are released on commit; the cart stays so they can try again.
                $order->update(['status' => OrderStatus::Failed]);

                return $order;
            }

            // 6a. Deliver: every locked key is now sold and linked to its order line.
            $now = now();
            foreach ($items as $item) {
                DigitalKey::whereIn('id', $keysByItem[$item->id]->pluck('id'))->update([
                    'status' => DigitalKeyStatus::Sold->value,
                    'order_item_id' => $orderItems[$item->id]->id,
                    'sold_at' => $now,
                ]);
            }

            $order->update(['status' => OrderStatus::Paid, 'paid_at' => $now]);
            $cart->items()->delete();

            return $order;
        });
    }
}
