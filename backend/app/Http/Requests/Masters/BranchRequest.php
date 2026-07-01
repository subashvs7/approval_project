<?php

namespace App\Http\Requests\Masters;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class BranchRequest extends FormRequest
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

        // Only apply the unique rule when a code value is actually provided.
        if ($this->filled('code')) {
            $codeRules[] = Rule::unique('branches', 'code')
                ->where(fn ($q) => $q->where('company_id', $this->input('company_id')))
                ->ignore($id);
        }

        return [
            'company_id' => ['required', Rule::exists('companies', 'id')->where('is_deleted', 0)],
            'name' => ['required', 'string', 'max:150'],
            'code' => $codeRules,
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:30'],
            'is_head_office' => ['sometimes', 'boolean'],
            'address' => ['nullable', 'string', 'max:1000'],
            'city' => ['nullable', 'string', 'max:100'],
            'state' => ['nullable', 'string', 'max:100'],
            'country' => ['nullable', 'string', 'max:100'],
            'pincode' => ['nullable', 'string', 'max:20'],
            'status' => ['sometimes', Rule::in([0, 1])],
        ];
    }
}
