<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Branch extends BaseModel
{
    protected $fillable = [
        'company_id', 'name', 'code', 'email', 'phone', 'is_head_office',
        'address', 'city', 'state', 'country', 'pincode',
        'status', 'is_deleted', 'created_by', 'updated_by',
    ];

    protected $casts = [
        'is_head_office' => 'boolean',
        'status' => 'integer',
        'is_deleted' => 'integer',
    ];

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class, 'company_id');
    }

    public function departments(): HasMany
    {
        return $this->hasMany(Department::class, 'branch_id');
    }
}
