<?php

namespace App\Services;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Offer;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Cart business rules. The cart is stored on the server and only holds offer ids and
 * quantities; prices are always read from the offers table when the cart is shown.
 */
class CartService
{
    public const MAX_QUANTITY_PER_LINE = 10;

    /** The user's cart, created on first use (one cart per user, enforced by a unique index). */
    public function cartFor(User $user): Cart
    {
        return Cart::firstOrCreate(['user_id' => $user->id]);
    }

    /** Cart with everything the API response needs, in a fixed number of queries. */
    public function load(Cart $cart): Cart
    {
        return $cart->load([
            'items' => fn ($q) => $q->orderBy('id'),
            'items.offer' => fn ($q) => $q->withCount('availableKeys'),
            'items.offer.seller',
            'items.offer.product.platform',
            'items.offer.product.region',
        ]);
    }

    /** Add an offer, or increase its quantity if it is already in the cart. */
    public function addItem(User $user, int $offerId, int $quantity): Cart
    {
        $cart = $this->cartFor($user);

        DB::transaction(function () use ($cart, $offerId, $quantity) {
            $offer = Offer::withCount('availableKeys')->findOrFail($offerId);
            $item = $cart->items()->where('offer_id', $offerId)->lockForUpdate()->first();
            $newQuantity = ($item?->quantity ?? 0) + $quantity;

            $this->assertCanHold($offer, $newQuantity, 'offer_id');

            $item
                ? $item->update(['quantity' => $newQuantity])
                : $cart->items()->create(['offer_id' => $offerId, 'quantity' => $newQuantity]);
        });

        return $this->load($cart);
    }

    /** Set the quantity of one of the user's cart lines. Another user's line -> 404. */
    public function updateItem(User $user, int $itemId, int $quantity): Cart
    {
        $cart = $this->cartFor($user);
        $item = $this->findItem($cart, $itemId);

        $offer = Offer::withCount('availableKeys')->findOrFail($item->offer_id);
        $this->assertCanHold($offer, $quantity, 'quantity');
        $item->update(['quantity' => $quantity]);

        return $this->load($cart);
    }

    public function removeItem(User $user, int $itemId): Cart
    {
        $cart = $this->cartFor($user);
        $this->findItem($cart, $itemId)->delete();

        return $this->load($cart);
    }

    /**
     * Only search inside THIS user's cart. Asking for someone else's item id returns 404,
     * exactly like an id that does not exist, so ids of other users' items are not revealed.
     */
    private function findItem(Cart $cart, int $itemId): CartItem
    {
        return $cart->items()->whereKey($itemId)->firstOrFail();
    }

    /** @throws ValidationException (HTTP 422) with a message the UI can show next to the field */
    private function assertCanHold(Offer $offer, int $quantity, string $field): void
    {
        if (! $offer->is_active) {
            throw ValidationException::withMessages([$field => 'This offer is no longer available.']);
        }
        if ($quantity > self::MAX_QUANTITY_PER_LINE) {
            throw ValidationException::withMessages([$field => 'You can buy at most '.self::MAX_QUANTITY_PER_LINE.' keys of one offer per order.']);
        }
        if ($quantity > $offer->available_keys_count) {
            $message = $offer->available_keys_count === 0
                ? 'This offer is sold out.'
                : "Only {$offer->available_keys_count} keys left for this offer.";
            throw ValidationException::withMessages([$field => $message]);
        }
    }
}
