<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Employee (user) representation for the Employee management module.
 * Lighter than UserResource — no permission slugs — and includes related
 * organisation names for list/detail display.
 */
class EmployeeResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'employee_code' => $this->employee_code,
            'name' => $this->name,
            'email' => $this->email,
            'plain_password' => $request->user()?->isSuperAdmin() ? $this->plain_password : null,
            'phone' => $this->phone,
            'gender' => $this->gender,
            'date_of_birth' => optional($this->date_of_birth)->toDateString(),
            'joining_date' => optional($this->joining_date)->toDateString(),
            'address' => $this->address,

            'company_id' => $this->company_id,
            'branch_id' => $this->branch_id,
            'department_id' => $this->department_id,
            'designation_id' => $this->designation_id,
            'role_id' => $this->role_id,
            'reporting_manager_id' => $this->reporting_manager_id,

            'company' => $this->relationName('company'),
            'branch' => $this->relationName('branch'),
            'department' => $this->relationName('department'),
            'designation' => $this->relationName('designation'),
            'role' => $this->whenLoaded('role', fn () => $this->role ? [
                'id' => $this->role->id,
                'name' => $this->role->name,
                'slug' => $this->role->slug,
            ] : null),
            'reporting_manager' => $this->whenLoaded('reportingManager', fn () => $this->reportingManager ? [
                'id' => $this->reportingManager->id,
                'name' => $this->reportingManager->name,
            ] : null),

            'status' => $this->status,
            'created_at' => optional($this->created_at)->toIso8601String(),
        ];
    }

    /**
     * Helper: return { id, name } for a loaded belongsTo relation, or null.
     */
    private function relationName(string $relation): mixed
    {
        return $this->whenLoaded($relation, fn () => $this->{$relation} ? [
            'id' => $this->{$relation}->id,
            'name' => $this->{$relation}->name,
        ] : null);
    }
}
