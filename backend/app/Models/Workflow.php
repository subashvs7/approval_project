<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Workflow extends BaseModel
{
    protected $fillable = [
        'approval_type_id', 'name', 'description', 'min_amount', 'max_amount', 'is_default',
        'status', 'is_deleted', 'created_by', 'updated_by',
    ];

    protected $casts = [
        'min_amount' => 'decimal:2',
        'max_amount' => 'decimal:2',
        'is_default' => 'boolean',
        'status' => 'integer',
        'is_deleted' => 'integer',
    ];

    public function approvalType(): BelongsTo
    {
        return $this->belongsTo(ApprovalType::class, 'approval_type_id');
    }

    public function steps(): HasMany
    {
        return $this->hasMany(WorkflowStep::class, 'workflow_id')->orderBy('step_order');
    }
}
