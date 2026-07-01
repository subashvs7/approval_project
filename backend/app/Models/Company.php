<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\HasMany;

class Company extends BaseModel
{
    protected $fillable = [
        'name', 'code', 'email', 'phone', 'website', 'tax_number',
        'address', 'city', 'state', 'country', 'pincode', 'logo',
        'status', 'is_deleted', 'created_by', 'updated_by',
    ];

    public function branches(): HasMany
    {
        return $this->hasMany(Branch::class, 'company_id');
    }

    public function departments(): HasMany
    {
        return $this->hasMany(Department::class, 'company_id');
    }

    public function designations(): HasMany
    {
        return $this->hasMany(Designation::class, 'company_id');
    }

    public function employees(): HasMany
    {
        return $this->hasMany(User::class, 'company_id');
    }
}
