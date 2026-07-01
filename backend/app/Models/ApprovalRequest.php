<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A submitted approval request. Mapped to the `requests` table; named
 * ApprovalRequest to avoid colliding with Illuminate\Http\Request.
 */
class ApprovalRequest extends BaseModel
{
    protected $table = 'requests';

    protected $fillable = [
        'request_number', 'requester_id', 'approval_type_id', 'workflow_id',
        'title', 'description', 'amount', 'priority', 'current_step',
        'request_status', 'submitted_at', 'completed_at',
        'status', 'is_deleted', 'created_by', 'updated_by',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'current_step' => 'integer',
        'submitted_at' => 'datetime',
        'completed_at' => 'datetime',
        'status' => 'integer',
        'is_deleted' => 'integer',
    ];

    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requester_id');
    }

    public function approvalType(): BelongsTo
    {
        return $this->belongsTo(ApprovalType::class, 'approval_type_id');
    }

    public function workflow(): BelongsTo
    {
        return $this->belongsTo(Workflow::class, 'workflow_id');
    }

    public function approvals(): HasMany
    {
        return $this->hasMany(RequestApproval::class, 'request_id')->orderBy('step_order');
    }

    public function activityLogs(): HasMany
    {
        return $this->hasMany(RequestActivityLog::class, 'request_id')->latest();
    }

    public function attachments(): HasMany
    {
        return $this->hasMany(RequestAttachment::class, 'request_id')->latest();
    }

    /**
     * The approval row for the step currently awaiting action.
     */
    public function currentApproval(): ?RequestApproval
    {
        return $this->approvals()->where('step_order', $this->current_step)->first();
    }

    public function isEditable(): bool
    {
        return in_array($this->request_status, ['draft', 'returned'], true);
    }

    public function isPending(): bool
    {
        return $this->request_status === 'pending';
    }
}
