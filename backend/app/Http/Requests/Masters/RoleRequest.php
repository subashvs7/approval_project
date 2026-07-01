<?php

namespace App\Http\Requests\Masters;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RoleRequest extends FormRequest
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

        return [
            'name' => ['required', 'string', 'max:100'],
            'slug' => ['nullable', 'string', 'max:100', 'alpha_dash', Rule::unique('roles', 'slug')->ignore($id)],
            'description' => ['nullable', 'string', 'max:255'],
            'status' => ['sometimes', Rule::in([0, 1])],
            'permissions' => ['nullable', 'array'],
            'permissions.*' => [Rule::exists('permissions', 'id')->where('is_deleted', 0)],
        ];
    }
}
