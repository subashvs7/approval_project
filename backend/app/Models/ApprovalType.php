<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ApprovalType extends BaseModel
{
    protected $fillable = [
        'approval_category_id', 'name', 'code', 'description', 'requires_amount', 'icon',
        'status', 'is_deleted', 'created_by', 'updated_by',
    ];

    protected $casts = [
        'requires_amount' => 'boolean',
        'status' => 'integer',
        'is_deleted' => 'integer',
    ];

    public function category(): BelongsTo
    {
        return $this->belongsTo(ApprovalCategory::class, 'approval_category_id');
    }

    public function workflows(): HasMany
    {
        return $this->hasMany(Workflow::class, 'approval_type_id');
    }
}
