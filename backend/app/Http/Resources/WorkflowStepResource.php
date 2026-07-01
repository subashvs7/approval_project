<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class WorkflowStepResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'workflow_id' => $this->workflow_id,
            'step_order' => $this->step_order,
            'name' => $this->name,
            'approver_type' => $this->approver_type,
            'approver_id' => $this->approver_id,
            'approver_label' => $this->approverLabel(),
            'status' => $this->status,
        ];
    }
}
