<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Designation extends BaseModel
{
    protected $fillable = [
        'company_id', 'department_id', 'name', 'code', 'level', 'approval_limit', 'description',
        'status', 'is_deleted', 'created_by', 'updated_by',
    ];

    protected $casts = [
        'level' => 'integer',
        'approval_limit' => 'decimal:2',
        'status' => 'integer',
        'is_deleted' => 'integer',
    ];

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class, 'company_id');
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class, 'department_id');
    }

    public function employees(): HasMany
    {
        return $this->hasMany(User::class, 'designation_id');
    }
}
