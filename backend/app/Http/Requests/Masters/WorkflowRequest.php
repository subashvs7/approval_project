<?php

namespace App\Http\Requests\Masters;

use App\Models\WorkflowStep;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class WorkflowRequest extends FormRequest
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
            'name' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string', 'max:255'],
            'min_amount' => ['nullable', 'numeric', 'min:0'],
            'max_amount' => ['nullable', 'numeric', 'min:0', 'gte:min_amount'],
            'is_default' => ['sometimes', 'boolean'],
            'status' => ['sometimes', Rule::in([0, 1])],

            'steps' => ['required', 'array', 'min:1'],
            'steps.*.name' => ['required', 'string', 'max:150'],
            'steps.*.approver_type' => ['required', Rule::in(WorkflowStep::APPROVER_TYPES)],
            'steps.*.approver_id' => ['nullable', 'integer'],
        ];
    }

    /**
     * Cross-field rule: every step that is not a reporting-manager step must
     * reference an existing approver of the correct kind.
     */
    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $v) {
            $steps = $this->input('steps', []);

            $tableFor = [
                'role' => 'roles',
                'designation' => 'designations',
                'user' => 'users',
            ];

            foreach ($steps as $i => $step) {
                $type = $step['approver_type'] ?? null;
                $approverId = $step['approver_id'] ?? null;

                if (in_array($type, ['reporting_manager', 'escalate_by_limit'], true)) {
                    continue;
                }

                if (! isset($tableFor[$type])) {
                    continue; // invalid type already caught by rules()
                }

                if (empty($approverId)) {
                    $v->errors()->add("steps.{$i}.approver_id", 'An approver is required for this step.');
                    continue;
                }

                $exists = DB::table($tableFor[$type])
                    ->where('id', $approverId)
                    ->where('is_deleted', 0)
                    ->exists();

                if (! $exists) {
                    $v->errors()->add("steps.{$i}.approver_id", 'The selected approver is invalid.');
                }
            }
        });
    }
}
