<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WorkflowStep extends BaseModel
{
    public const APPROVER_TYPES = ['reporting_manager', 'role', 'designation', 'user', 'escalate_by_limit'];

    protected $fillable = [
        'workflow_id', 'step_order', 'name', 'approver_type', 'approver_id',
        'status', 'is_deleted', 'created_by', 'updated_by',
    ];

    protected $casts = [
        'step_order' => 'integer',
        'status' => 'integer',
        'is_deleted' => 'integer',
    ];

    public function workflow(): BelongsTo
    {
        return $this->belongsTo(Workflow::class, 'workflow_id');
    }

    /**
     * Human label for the resolved approver target (used by resources/UI).
     */
    public function approverLabel(): ?string
    {
        return match ($this->approver_type) {
            'reporting_manager' => 'Reporting Manager',
            'escalate_by_limit' => 'Escalate by Designation Limit',
            'role' => optional(Role::find($this->approver_id))->name,
            'designation' => optional(Designation::find($this->approver_id))->name,
            'user' => optional(User::find($this->approver_id))->name,
            default => null,
        };
    }
}
