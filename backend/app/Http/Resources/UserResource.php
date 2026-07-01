<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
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
            'phone' => $this->phone,
            'gender' => $this->gender,
            'date_of_birth' => optional($this->date_of_birth)->toDateString(),
            'joining_date' => optional($this->joining_date)->toDateString(),
            'avatar' => $this->avatar,
            'address' => $this->address,
            'company_id' => $this->company_id,
            'branch_id' => $this->branch_id,
            'department_id' => $this->department_id,
            'designation_id' => $this->designation_id,
            'role_id' => $this->role_id,
            'reporting_manager_id' => $this->reporting_manager_id,
            'status' => $this->status,
            'role' => new RoleResource($this->whenLoaded('role')),
            'reporting_manager' => new UserResource($this->whenLoaded('reportingManager')),
            // Flat permission slug list for SPA gating (only when role is loaded)
            'permissions' => $this->when(
                $this->relationLoaded('role'),
                fn () => $this->permissionSlugs()
            ),
            'created_at' => optional($this->created_at)->toIso8601String(),
        ];
    }
}
