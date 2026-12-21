<?php

namespace Database\Seeders;

use App\Enums\DigitalKeyStatus;
use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\DigitalKey;
use App\Models\Offer;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/**
 * Past orders, so that order history and "Best sellers" are populated right after seeding.
 *
 * This seeder writes orders directly; it does NOT go through the real checkout service
 * (that service is built and tested in Phase 5). It still follows the same rules:
 * prices are copied from offers, and each sold key is linked to exactly one order item.
 */
class DemoOrderSeeder extends Seeder
{
    /** Popular titles get more orders, so best sellers are clearly ranked. */
    private const POPULAR = ['Elden Ring', 'EA SPORTS FC 26', 'Minecraft', 'Steam Wallet Gift Card 20 EUR', 'Hogwarts Legacy'];

    public function run(): void
    {
        mt_srand(4242);

        $users = User::orderBy('id')->get();
        $offers = Offer::with(['product.platform', 'product.region', 'seller'])
            ->where('is_active', true)
            ->whereHas('availableKeys', null, '>=', 3) // leave stock for live testing
            ->get();

        $popular = $offers->filter(fn (Offer $o) => in_array($o->product->title, self::POPULAR, true))->values();

        for ($n = 0; $n < 40; $n++) {
            $pool = mt_rand(1, 100) <= 60 ? $popular : $offers;
            $offer = $pool[mt_rand(0, $pool->count() - 1)];
            // The demo customer gets a few orders; the rest are spread over the shoppers.
            $user = $n < 3 ? $users[0] : $users[mt_rand(1, $users->count() - 1)];

            $this->createPaidOrder($user, $offer, now()->subDays(mt_rand(1, 30))->subMinutes(mt_rand(0, 1440)));
        }

        // One declined demo payment, so order history shows a failed order too (no key is sold).
        $offer = $offers->first();
        $order = Order::create([
            'user_id' => $users[0]->id,
            'status' => OrderStatus::Failed,
            'total' => $offer->price,
            'currency' => 'EUR',
        ]);
        $this->addItem($order, $offer, 1);
        Payment::create([
            'order_id' => $order->id,
            'provider' => 'demo',
            'status' => PaymentStatus::Failed,
            'amount' => $offer->price,
            'currency' => 'EUR',
            'reference' => 'DEMO-PAY-'.Str::upper(Str::random(12)),
            'failure_reason' => 'Simulated decline (demo payment)',
        ]);
    }

    private function createPaidOrder(User $user, Offer $offer, \DateTimeInterface $at): void
    {
        $keys = $offer->availableKeys()->orderBy('id')->limit(1)->get();
        if ($keys->isEmpty()) {
            return; // never sell a key that is not available
        }

        $order = Order::create([
            'user_id' => $user->id,
            'status' => OrderStatus::Paid,
            'total' => $offer->price,
            'currency' => 'EUR',
            'paid_at' => $at,
        ]);
        $order->forceFill(['created_at' => $at, 'updated_at' => $at])->save();

        $item = $this->addItem($order, $offer, 1);

        Payment::create([
            'order_id' => $order->id,
            'provider' => 'demo',
            'status' => PaymentStatus::Succeeded,
            'amount' => $offer->price,
            'currency' => 'EUR',
            'reference' => 'DEMO-PAY-'.Str::upper(Str::random(12)),
        ]);

        $keys->each(fn (DigitalKey $key) => $key->update([
            'status' => DigitalKeyStatus::Sold,
            'order_item_id' => $item->id,
            'sold_at' => $at,
        ]));
    }

    private function addItem(Order $order, Offer $offer, int $quantity)
    {
        return $order->items()->create([
            'offer_id' => $offer->id,
            'product_id' => $offer->product_id,
            'product_title' => $offer->product->title,
            'platform_name' => $offer->product->platform->name,
            'region_name' => $offer->product->region->name,
            'seller_name' => $offer->seller->name,
            'unit_price' => $offer->price,
            'quantity' => $quantity,
        ]);
    }
}
