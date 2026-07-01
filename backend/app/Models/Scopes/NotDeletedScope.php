<?php

namespace App\Models\Scopes;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Scope;

/**
 * Global scope that automatically excludes logically-deleted records
 * (is_deleted = 1) from every query. The project never physically
 * deletes business records; deletion is a status change instead.
 */
class NotDeletedScope implements Scope
{
    public function apply(Builder $builder, Model $model): void
    {
        $builder->where($model->getTable() . '.is_deleted', 0);
    }
}
