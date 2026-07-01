<?php

namespace App\Models\Concerns;

use App\Models\Scopes\NotDeletedScope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\Auth;

/**
 * Shared behaviour for every business table in the system.
 *
 * Guarantees the project-wide data standard:
 *   - status      (1 = Active, 0 = Inactive)
 *   - is_deleted  (0 = Not Deleted, 1 = Deleted)
 *   - created_by / updated_by audit stamps
 *
 * It applies the NotDeletedScope so soft-deleted rows are never returned,
 * auto-fills the audit columns, and exposes helpers for "active" filtering
 * (used by dropdowns) and logical deletion.
 */
trait HasAuditColumns
{
    public static function bootHasAuditColumns(): void
    {
        static::addGlobalScope(new NotDeletedScope());

        static::creating(function ($model): void {
            $userId = Auth::id();

            if ($userId !== null) {
                if (empty($model->created_by)) {
                    $model->created_by = $userId;
                }
                if (empty($model->updated_by)) {
                    $model->updated_by = $userId;
                }
            }

            if ($model->status === null) {
                $model->status = 1;
            }
            if ($model->is_deleted === null) {
                $model->is_deleted = 0;
            }
        });

        static::updating(function ($model): void {
            $userId = Auth::id();
            if ($userId !== null) {
                $model->updated_by = $userId;
            }
        });
    }

    /**
     * Restrict a query to active, non-deleted rows.
     * Dropdowns must always use this (status = 1, is_deleted = 0).
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->where($this->getTable() . '.status', 1);
    }

    /**
     * Restrict a query to a given status value.
     */
    public function scopeStatus(Builder $query, int $status): Builder
    {
        return $query->where($this->getTable() . '.status', $status);
    }

    /**
     * Logically delete the record (never a physical delete):
     * sets status = 0 and is_deleted = 1, stamping updated_by.
     */
    public function markAsDeleted(): bool
    {
        $this->status = 0;
        $this->is_deleted = 1;

        if (($userId = Auth::id()) !== null) {
            $this->updated_by = $userId;
        }

        return $this->save();
    }

    /**
     * Relationship: the user who created this record.
     */
    public function creator()
    {
        return $this->belongsTo(\App\Models\User::class, 'created_by');
    }

    /**
     * Relationship: the user who last updated this record.
     */
    public function updater()
    {
        return $this->belongsTo(\App\Models\User::class, 'updated_by');
    }
}
