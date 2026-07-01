<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class WorkflowResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'approval_type_id' => $this->approval_type_id,
            'approval_type' => $this->whenLoaded('approvalType', fn () => $this->approvalType ? [
                'id' => $this->approvalType->id,
                'name' => $this->approvalType->name,
                'requires_amount' => (bool) $this->approvalType->requires_amount,
            ] : null),
            'name' => $this->name,
            'description' => $this->description,
            'min_amount' => $this->min_amount,
            'max_amount' => $this->max_amount,
            'is_default' => (bool) $this->is_default,
            'status' => $this->status,
            'steps_count' => $this->whenCounted('steps'),
            'steps' => WorkflowStepResource::collection($this->whenLoaded('steps')),
            'created_at' => optional($this->created_at)->toIso8601String(),
        ];
    }
}
