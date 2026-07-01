<?php

namespace App\Http\Controllers\Api\Masters;

use App\Http\Controllers\Api\BaseCrudController;
use App\Http\Requests\Masters\EmployeeRequest;
use App\Http\Resources\EmployeeResource;
use App\Models\User;
use App\Support\CodeGenerator;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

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

    /**
     * GET /employees/next-code?name=John+Employee
     * Returns the meaningful employee code that would be auto-generated.
     */
    public function nextCode(Request $request): JsonResponse
    {
        $code = CodeGenerator::forName($request->input('name'), User::class, 'employee_code', [], 'EMP');

        return $this->successResponse(['code' => $code], 'Next employee code generated.');
    }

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

        // Generate a meaningful employee code from the name (e.g. "John
        // Employee" -> "JE") on create when not supplied.
        if ($record === null && empty($data['employee_code'])) {
            $data['employee_code'] = CodeGenerator::forName($data['name'] ?? null, User::class, 'employee_code', [], 'EMP');
        }

        return $data;
    }
}
