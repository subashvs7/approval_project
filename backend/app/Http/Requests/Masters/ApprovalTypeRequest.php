<?php

namespace App\Http\Requests\Masters;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ApprovalTypeRequest extends FormRequest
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
        $id = $this->route('id');

        $codeRules = ['nullable', 'string', 'max:50'];
        if ($this->filled('code')) {
            $codeRules[] = Rule::unique('approval_types', 'code')->ignore($id);
        }

        return [
            'approval_category_id' => ['nullable', Rule::exists('approval_categories', 'id')->where('is_deleted', 0)],
            'name' => ['required', 'string', 'max:120'],
            'code' => $codeRules,
            'description' => ['nullable', 'string', 'max:255'],
            'requires_amount' => ['sometimes', 'boolean'],
            'icon' => ['nullable', 'string', 'max:60'],
            'status' => ['sometimes', Rule::in([0, 1])],
        ];
    }
}
