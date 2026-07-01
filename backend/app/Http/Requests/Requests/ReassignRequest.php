<?php

namespace App\Http\Requests\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ReassignRequest extends FormRequest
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
            'to_user_id' => ['required', Rule::exists('users', 'id')->where('is_deleted', 0)->where('status', 1)],
            'remarks' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
