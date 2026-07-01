<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RequestApproval extends BaseModel
{
    protected $fillable = [
        'request_id', 'step_order', 'step_name', 'approver_type', 'rule_approver_id',
        'assigned_to', 'approval_status', 'remarks', 'acted_by', 'acted_at',
        'status', 'is_deleted', 'created_by', 'updated_by',
    ];

    protected $casts = [
        'step_order' => 'integer',
        'acted_at' => 'datetime',
        'status' => 'integer',
        'is_deleted' => 'integer',
    ];

    public function request(): BelongsTo
    {
        return $this->belongsTo(ApprovalRequest::class, 'request_id');
    }

    public function assignedUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'acted_by');
    }
}
