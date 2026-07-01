<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\HasMany;

class ApprovalCategory extends BaseModel
{
    protected $fillable = [
        'name', 'code', 'description',
        'status', 'is_deleted', 'created_by', 'updated_by',
    ];

    public function approvalTypes(): HasMany
    {
        return $this->hasMany(ApprovalType::class, 'approval_category_id');
    }
}
