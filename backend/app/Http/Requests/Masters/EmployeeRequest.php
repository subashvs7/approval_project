<?php

namespace App\Http\Requests\Masters;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class EmployeeRequest extends FormRequest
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
        $isUpdate = in_array($this->method(), ['PUT', 'PATCH'], true);

        $exists = fn (string $table) => Rule::exists($table, 'id')->where('is_deleted', 0);

        return [
            'employee_code' => ['nullable', 'string', 'max:50', Rule::unique('users', 'employee_code')->ignore($id)],
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($id)],

            // Required on create; optional on update (blank = keep existing).
            'password' => $isUpdate
                ? ['nullable', 'confirmed', Password::min(8)->mixedCase()->numbers()]
                : ['required', 'confirmed', Password::min(8)->mixedCase()->numbers()],

            'phone' => ['nullable', 'string', 'max:30'],
            'gender' => ['nullable', Rule::in(['male', 'female', 'other'])],
            'date_of_birth' => ['nullable', 'date'],
            'joining_date' => ['nullable', 'date'],
            'address' => ['nullable', 'string', 'max:1000'],

            'company_id' => ['nullable', $exists('companies')],
            'branch_id' => ['nullable', $exists('branches')],
            'department_id' => ['nullable', $exists('departments')],
            'designation_id' => ['nullable', $exists('designations')],
            'role_id' => ['required', $exists('roles')],
            'reporting_manager_id' => [
                'nullable',
                $exists('users'),
                // An employee cannot report to themselves.
                $id ? Rule::notIn([$id]) : 'string',
            ],

            'status' => ['sometimes', Rule::in([0, 1])],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'reporting_manager_id.not_in' => 'An employee cannot report to themselves.',
            'role_id.required' => 'A role is required so the employee can sign in.',
        ];
    }
}
