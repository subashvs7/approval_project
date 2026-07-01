<?php

namespace App\Http\Requests\Masters;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class NotificationTemplateRequest extends FormRequest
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
            'code' => ['required', 'string', 'max:80', Rule::unique('notification_templates', 'code')->ignore($id)],
            'name' => ['required', 'string', 'max:150'],
            'channel' => ['required', Rule::in(['in_app', 'email', 'both'])],
            'subject' => ['required', 'string', 'max:255'],
            'body' => ['required', 'string', 'max:5000'],
            'status' => ['sometimes', Rule::in([0, 1])],
        ];
    }
}
