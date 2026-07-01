<?php

namespace App\Http\Controllers\Api\Masters;

use App\Http\Controllers\Api\BaseCrudController;
use App\Http\Requests\Masters\EmployeeRequest;
use App\Http\Resources\EmployeeResource;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;

class EmployeeController extends BaseCrudController
{
    protected array $searchable = ['name', 'email', 'employee_code', 'phone'];

    protected array $sortable = ['id', 'name', 'employee_code', 'email', 'status', 'created_at'];

    protected string $defaultSort = 'name';

    protected string $defaultSortDir = 'asc';

    protected array $relations = ['role', 'company', 'branch', 'department', 'designation', 'reportingManager'];

    protected array $filterable = [
        'status', 'company_id', 'branch_id', 'department_id',
        'designation_id', 'role_id', 'reporting_manager_id',
    ];

    protected string $label = 'Employee';

    protected function modelClass(): string
    {
        return User::class;
    }

    protected function resourceClass(): string
    {
        return EmployeeResource::class;
    }

    protected function storeRequestClass(): string
    {
        return EmployeeRequest::class;
    }

    protected function updateRequestClass(): string
    {
        return EmployeeRequest::class;
    }

    /**
     * Handle password (blank = keep on update) and auto-generate the
     * employee code on create. The User model's `hashed` cast hashes the
     * password automatically when it is set.
     */
    protected function beforeSave(array $data, ?Model $record): array
    {
        // Never overwrite the password with a blank value.
        if (empty($data['password'])) {
            unset($data['password']);
        } else {
            $data['plain_password'] = $data['password'];
        }

        // The confirmation field is validation-only.
        unset($data['password_confirmation']);

        // Generate an employee code on create when not supplied.
        if ($record === null && empty($data['employee_code'])) {
            $data['employee_code'] = $this->generateEmployeeCode();
        }

        return $data;
    }

    private function generateEmployeeCode(): string
    {
        $next = (int) (User::withoutGlobalScopes()->max('id') ?? 0) + 1;

        do {
            $code = 'EMP' . str_pad((string) $next, 4, '0', STR_PAD_LEFT);
            $next++;
        } while (User::withoutGlobalScopes()->where('employee_code', $code)->exists());

        return $code;
    }
}
