<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RequestResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $user = $request->user();

        // The approval row currently awaiting action (loaded with approvals).
        $current = $this->relationLoaded('approvals')
            ? $this->approvals->firstWhere('step_order', $this->current_step)
            : null;

        $isRequester = $user && $user->id === $this->requester_id;
        $isCurrentApprover = $current && $user
            && ($current->assigned_to === $user->id || $user->isSuperAdmin())
            && $current->approval_status === 'pending';

        return [
            'id' => $this->id,
            'request_number' => $this->request_number,
            'requester_id' => $this->requester_id,
            'requester' => $this->whenLoaded('requester', fn () => $this->requester ? [
                'id' => $this->requester->id,
                'name' => $this->requester->name,
                'employee_code' => $this->requester->employee_code,
            ] : null),
            'approval_type_id' => $this->approval_type_id,
            'approval_type' => $this->whenLoaded('approvalType', fn () => $this->approvalType ? [
                'id' => $this->approvalType->id,
                'name' => $this->approvalType->name,
                'requires_amount' => (bool) $this->approvalType->requires_amount,
            ] : null),
            'workflow' => $this->whenLoaded('workflow', fn () => $this->workflow ? [
                'id' => $this->workflow->id,
                'name' => $this->workflow->name,
            ] : null),
            'title' => $this->title,
            'description' => $this->description,
            'amount' => $this->amount,
            'priority' => $this->priority,
            'current_step' => $this->current_step,
            'request_status' => $this->request_status,
            'current_approver' => $current && $current->relationLoaded('assignedUser') && $current->assignedUser
                ? ['id' => $current->assignedUser->id, 'name' => $current->assignedUser->name, 'step_name' => $current->step_name]
                : null,
            'submitted_at' => optional($this->submitted_at)->toIso8601String(),
            'completed_at' => optional($this->completed_at)->toIso8601String(),
            'created_at' => optional($this->created_at)->toIso8601String(),

            'approvals' => RequestApprovalResource::collection($this->whenLoaded('approvals')),
            'activity_logs' => RequestActivityLogResource::collection($this->whenLoaded('activityLogs')),
            'attachments' => RequestAttachmentResource::collection($this->whenLoaded('attachments')),

            // Capability flags for the current user.
            'can_edit' => $isRequester && in_array($this->request_status, ['draft', 'returned'], true),
            'can_submit' => $isRequester && in_array($this->request_status, ['draft', 'returned'], true),
            'can_cancel' => $isRequester && in_array($this->request_status, ['draft', 'pending', 'returned'], true),
            'can_upload' => $isRequester && in_array($this->request_status, ['draft', 'pending', 'returned'], true),
            'can_act' => (bool) $isCurrentApprover,
        ];
    }
}
