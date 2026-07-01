<?php

namespace App\Http\Requests\Masters;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ApprovalCategoryRequest extends FormRequest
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
            $codeRules[] = Rule::unique('approval_categories', 'code')->ignore($id);
        }

        return [
            'name' => ['required', 'string', 'max:120'],
            'code' => $codeRules,
            'description' => ['nullable', 'string', 'max:255'],
            'status' => ['sometimes', Rule::in([0, 1])],
        ];
    }
}
