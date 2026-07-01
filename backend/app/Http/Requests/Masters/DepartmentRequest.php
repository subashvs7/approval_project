<?php

namespace App\Http\Requests\Masters;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DepartmentRequest extends FormRequest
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
            $codeRules[] = Rule::unique('departments', 'code')
                ->where(fn ($q) => $q->where('company_id', $this->input('company_id')))
                ->ignore($id);
        }

        return [
            'company_id' => ['required', Rule::exists('companies', 'id')->where('is_deleted', 0)],
            'branch_id' => [
                'nullable',
                Rule::exists('branches', 'id')->where('is_deleted', 0),
            ],
            'name' => ['required', 'string', 'max:150'],
            'code' => $codeRules,
            'description' => ['nullable', 'string', 'max:255'],
            'status' => ['sometimes', Rule::in([0, 1])],
        ];
    }
}
