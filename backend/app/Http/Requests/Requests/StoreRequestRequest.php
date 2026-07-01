<?php

namespace App\Http\Requests\Requests;

use App\Models\ApprovalType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreRequestRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'approval_type_id' => ['required', Rule::exists('approval_types', 'id')->where('is_deleted', 0)],
            'title' => ['required', 'string', 'max:200'],
            'description' => ['nullable', 'string', 'max:5000'],
            'amount' => ['nullable', 'numeric', 'min:0'],
            'priority' => ['sometimes', Rule::in(['low', 'medium', 'high'])],
        ];
    }

    /**
     * Require an amount when the chosen approval type is amount-based.
     */
    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $v) {
            $typeId = $this->input('approval_type_id');
            if (! $typeId) {
                return;
            }

            $type = ApprovalType::find($typeId);
            if ($type && $type->requires_amount && ($this->input('amount') === null || $this->input('amount') === '')) {
                $v->errors()->add('amount', 'An amount is required for this approval type.');
            }
        });
    }
}
