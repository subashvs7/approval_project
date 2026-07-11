<?php

namespace App\Http\Requests\Masters;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DesignationRequest extends FormRequest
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
            $codeRules[] = Rule::unique('designations', 'code')
                ->where(fn ($q) => $q->where('company_id', $this->input('company_id')))
                ->ignore($id);
        }

        return [
            'company_id' => ['nullable', Rule::exists('companies', 'id')->where('is_deleted', 0)],
            'department_id' => ['nullable', Rule::exists('departments', 'id')->where('is_deleted', 0)],
            'name' => ['required', 'string', 'max:150'],
            'code' => $codeRules,
            'level' => ['sometimes', 'integer', 'min:1', 'max:99'],
            'approval_limit' => ['nullable', 'numeric', 'min:0'],
            'description' => ['nullable', 'string', 'max:255'],
            'status' => ['sometimes', Rule::in([0, 1])],
        ];
    }
}
