<?php

namespace App\Http\Requests;

use App\Services\ProductQueryService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Validates GET /api/products query parameters.
 *
 * Multi-value filters accept either repeated params (?platform[]=steam&platform[]=xbox-live)
 * or a comma-separated list (?platform=steam,xbox-live).
 */
class ProductIndexRequest extends FormRequest
{
    private const LIST_PARAMS = ['platform', 'region', 'category'];

    /** Public endpoint: anyone may browse the store. */
    public function authorize(): bool
    {
        return true;
    }

    /** Runs before validation: turn "steam,xbox-live" into ["steam", "xbox-live"]. */
    protected function prepareForValidation(): void
    {
        foreach (self::LIST_PARAMS as $param) {
            $value = $this->query($param);
            if (is_string($value)) {
                $this->merge([$param => array_values(array_filter(array_map('trim', explode(',', $value))))]);
            }
        }
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'q' => ['nullable', 'string', 'max:100'],
            'platform' => ['nullable', 'array'],
            'platform.*' => ['string', 'exists:platforms,slug'],
            'region' => ['nullable', 'array'],
            'region.*' => ['string', 'exists:regions,code'],
            'category' => ['nullable', 'array'],
            'category.*' => ['string', 'exists:categories,slug'],
            'min_price' => ['nullable', 'numeric', 'min:0', 'max:100000'],
            'max_price' => ['nullable', 'numeric', 'min:0', 'max:100000'],
            'in_stock' => ['nullable', 'boolean'],
            'sort' => ['nullable', Rule::in(ProductQueryService::SORTS)],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:48'],
            'page' => ['nullable', 'integer', 'min:1'],
        ];
    }

    /** Friendlier names in error messages ("platform" instead of "platform.0"). */
    public function attributes(): array
    {
        return ['platform.*' => 'platform', 'region.*' => 'region', 'category.*' => 'category'];
    }

    /** Extra checks that need more than one field. */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                $min = $this->input('min_price');
                $max = $this->input('max_price');
                if (is_numeric($min) && is_numeric($max) && (float) $max < (float) $min) {
                    $validator->errors()->add('max_price', 'The maximum price must be greater than or equal to the minimum price.');
                }
            },
        ];
    }

    /** Validated filters in the shape ProductQueryService::paginate() expects. */
    public function filters(): array
    {
        $data = $this->validated();
        $data['in_stock'] = $this->boolean('in_stock');

        return $data;
    }
}
