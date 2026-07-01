<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ApprovalCategory;
use App\Models\ApprovalType;
use App\Models\Branch;
use App\Models\Company;
use App\Models\Department;
use App\Models\Designation;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Read-only reference data ({id,label}) used to populate form dropdowns
 * across modules. Gated by authentication only — this decouples form
 * building from master-management permissions (e.g. HR can create an
 * employee without holding companies.view / roles.view).
 */
class LookupController extends Controller
{
    public function companies(Request $request): JsonResponse
    {
        return $this->options(Company::active()->orderBy('name'));
    }

    public function branches(Request $request): JsonResponse
    {
        $query = Branch::active()->orderBy('name');
        $this->filterBy($query, $request, ['company_id']);

        return $this->options($query);
    }

    public function departments(Request $request): JsonResponse
    {
        $query = Department::active()->orderBy('name');
        $this->filterBy($query, $request, ['company_id', 'branch_id']);

        return $this->options($query);
    }

    public function designations(Request $request): JsonResponse
    {
        $query = Designation::active()->orderBy('level')->orderBy('name');
        $this->filterBy($query, $request, ['company_id', 'department_id']);

        return $this->options($query);
    }

    public function roles(Request $request): JsonResponse
    {
        return $this->options(Role::active()->orderBy('name'));
    }

    public function approvalCategories(Request $request): JsonResponse
    {
        return $this->options(ApprovalCategory::active()->orderBy('name'));
    }

    public function approvalTypes(Request $request): JsonResponse
    {
        $query = ApprovalType::active()->orderBy('name');
        $this->filterBy($query, $request, ['approval_category_id']);

        // Includes requires_amount so request forms can show the amount field.
        $options = $query->get()->map(fn ($t) => [
            'id' => $t->id,
            'label' => $t->name,
            'requires_amount' => (bool) $t->requires_amount,
        ])->values();

        return $this->successResponse($options, 'Options fetched successfully.');
    }

    /**
     * Active employees, used for reporting-manager selection. `exclude`
     * removes a specific user (e.g. the employee being edited).
     */
    public function managers(Request $request): JsonResponse
    {
        $query = User::active()->orderBy('name');

        if ($request->filled('exclude')) {
            $query->where('id', '!=', $request->input('exclude'));
        }
        $this->filterBy($query, $request, ['company_id', 'department_id']);

        return $this->options($query, fn ($u) => trim(($u->employee_code ? $u->employee_code . ' — ' : '') . $u->name));
    }

    /**
     * @param  callable|null  $label  Custom label resolver (defaults to ->name).
     */
    private function options(Builder $query, ?callable $label = null): JsonResponse
    {
        $rows = $query->get();
        $options = $rows->map(fn ($r) => [
            'id' => $r->id,
            'label' => $label ? $label($r) : $r->name,
        ])->values();

        return $this->successResponse($options, 'Options fetched successfully.');
    }

    /**
     * @param  array<int, string>  $columns
     */
    private function filterBy(Builder $query, Request $request, array $columns): void
    {
        foreach ($columns as $col) {
            if ($request->filled($col)) {
                $query->where($col, $request->input($col));
            }
        }
    }
}
