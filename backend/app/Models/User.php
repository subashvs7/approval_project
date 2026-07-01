<?php

namespace App\Models;

use App\Models\Concerns\HasAuditColumns;
use App\Notifications\ResetPasswordNotification;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

/**
 * Authenticatable Employee record.
 *
 * Uses HasAuditColumns directly (instead of extending BaseModel) because it
 * must extend Laravel's Authenticatable. This gives it the NotDeletedScope,
 * audit stamps and the status/is_deleted standard like every other table.
 */
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasAuditColumns, HasFactory, Notifiable;

    protected $fillable = [
        'employee_code',
        'name',
        'email',
        'password',
        'plain_password',
        'phone',
        'gender',
        'date_of_birth',
        'joining_date',
        'avatar',
        'address',
        'company_id',
        'branch_id',
        'department_id',
        'designation_id',
        'role_id',
        'reporting_manager_id',
        'status',
        'is_deleted',
        'created_by',
        'updated_by',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'date_of_birth' => 'date',
            'joining_date' => 'date',
            'password' => 'hashed',
            'status' => 'integer',
            'is_deleted' => 'integer',
        ];
    }

    /* -------------------------------------------------------------------- */
    /*  Relationships                                                        */
    /* -------------------------------------------------------------------- */

    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class, 'role_id');
    }

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class, 'company_id');
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class, 'branch_id');
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class, 'department_id');
    }

    public function designation(): BelongsTo
    {
        return $this->belongsTo(Designation::class, 'designation_id');
    }

    public function reportingManager(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reporting_manager_id');
    }

    public function subordinates(): HasMany
    {
        return $this->hasMany(User::class, 'reporting_manager_id');
    }

    public function loginHistories(): HasMany
    {
        return $this->hasMany(LoginHistory::class, 'user_id');
    }

    /* -------------------------------------------------------------------- */
    /*  Authorization helpers                                                */
    /* -------------------------------------------------------------------- */

    /**
     * The super-admin role bypasses all permission checks.
     */
    public function isSuperAdmin(): bool
    {
        return $this->role && $this->role->slug === 'super-admin';
    }

    public function hasRole(string|array $slugs): bool
    {
        if (! $this->role) {
            return false;
        }

        return in_array($this->role->slug, (array) $slugs, true);
    }

    public function hasPermission(string $slug): bool
    {
        if ($this->isSuperAdmin()) {
            return true;
        }

        return $this->role
            && $this->role->permissions()->where('slug', $slug)->exists();
    }

    /**
     * Flat list of permission slugs for the current user (used by the SPA).
     *
     * @return array<int, string>
     */
    public function permissionSlugs(): array
    {
        if (! $this->role) {
            return [];
        }

        return $this->role->permissions()->pluck('slug')->all();
    }

    /* -------------------------------------------------------------------- */
    /*  Notifications                                                        */
    /* -------------------------------------------------------------------- */

    public function sendPasswordResetNotification($token): void
    {
        $this->notify(new ResetPasswordNotification($token));
    }
}
