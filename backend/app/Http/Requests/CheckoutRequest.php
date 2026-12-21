<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** The only input checkout accepts: which demo payment outcome to simulate. Never prices or keys. */
class CheckoutRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'simulate' => ['required', Rule::in(['success', 'decline'])],
        ];
    }
}
