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
    /**
     * All commonly-needed reference data in a single response.
     *
     * Form dropdowns (especially the employee form) otherwise fire a cascade
     * of separate lookup requests — companies, roles, managers, then branches/
     * departments/designations per selected company — which serialise on the
     * dev server. This returns every set once (with the scoping keys the SPA
     * needs to filter locally), so the whole form needs just one cached call.
     */
    public function bootstrap(Request $request): JsonResponse
    {
        $data = [
            'companies' => Company::active()->orderBy('name')
                ->get(['id', 'name'])
                ->map(fn ($c) => ['id' => $c->id, 'label' => $c->name])->values(),

            'branches' => Branch::active()->orderBy('name')
                ->get(['id', 'name', 'company_id'])
                ->map(fn ($b) => ['id' => $b->id, 'label' => $b->name, 'company_id' => $b->company_id])->values(),

            'departments' => Department::active()->orderBy('name')
                ->get(['id', 'name', 'company_id', 'branch_id'])
                ->map(fn ($d) => [
                    'id' => $d->id, 'label' => $d->name,
                    'company_id' => $d->company_id, 'branch_id' => $d->branch_id,
                ])->values(),

            'designations' => Designation::active()->orderBy('level')->orderBy('name')
                ->get(['id', 'name', 'company_id', 'department_id'])
                ->map(fn ($d) => [
                    'id' => $d->id, 'label' => $d->name,
                    'company_id' => $d->company_id, 'department_id' => $d->department_id,
                ])->values(),

            'roles' => Role::active()->orderBy('name')
                ->get(['id', 'name'])
                ->map(fn ($r) => ['id' => $r->id, 'label' => $r->name])->values(),

            'managers' => User::active()->orderBy('name')
                ->get(['id', 'name', 'employee_code', 'company_id', 'department_id'])
                ->map(fn ($u) => [
                    'id' => $u->id,
                    'label' => trim(($u->employee_code ? $u->employee_code . ' — ' : '') . $u->name),
                    'company_id' => $u->company_id, 'department_id' => $u->department_id,
                ])->values(),
        ];

        return $this->successResponse($data, 'Reference data fetched successfully.');
    }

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
