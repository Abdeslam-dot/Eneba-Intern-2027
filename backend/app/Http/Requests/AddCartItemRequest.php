<?php

namespace App\Http\Requests;

use App\Services\CartService;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Note what is NOT accepted: a price. Any "price" the client sends is simply ignored,
 * because validated() only returns the fields listed in rules().
 */
class AddCartItemRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // the route already requires a logged-in user
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'offer_id' => ['required', 'integer', 'exists:offers,id'],
            'quantity' => ['nullable', 'integer', 'min:1', 'max:'.CartService::MAX_QUANTITY_PER_LINE],
        ];
    }
}
