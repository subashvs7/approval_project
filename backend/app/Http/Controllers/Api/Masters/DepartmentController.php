<?php

namespace App\Http\Controllers\Api\Masters;

use App\Http\Controllers\Api\BaseCrudController;
use App\Http\Requests\Masters\DepartmentRequest;
use App\Http\Resources\DepartmentResource;
use App\Models\Department;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DepartmentController extends BaseCrudController
{
    protected array $searchable = ['name', 'code', 'description'];

    protected array $sortable = ['id', 'name', 'code', 'status', 'created_at'];

    protected string $defaultSort = 'name';

    protected string $defaultSortDir = 'asc';

    protected array $relations = ['company', 'branch'];

    protected array $filterable = ['status', 'company_id', 'branch_id'];

    protected array $optionFilterable = ['company_id', 'branch_id'];

    protected string $label = 'Department';

    /**
     * GET /departments/next-code?company_id=1
     * Returns the next code that would be auto-generated for a new department.
     */
    public function nextCode(Request $request): JsonResponse
    {
        $companyId = $request->filled('company_id') ? (int) $request->input('company_id') : null;
        $code = $this->generateDepartmentCode($companyId);

        return $this->successResponse(['code' => $code], 'Next department code generated.');
    }

    protected function modelClass(): string
    {
        return Department::class;
    }

    protected function resourceClass(): string
    {
        return DepartmentResource::class;
    }

    protected function storeRequestClass(): string
    {
        return DepartmentRequest::class;
    }

    protected function updateRequestClass(): string
    {
        return DepartmentRequest::class;
    }

    /**
     * Auto-generate the department code (DEP0001, DEP0002, ...) when none is
     * supplied on create. On edit a blank code is dropped so the existing
     * code is preserved.
     */
    protected function beforeSave(array $data, ?Model $record): array
    {
        if (empty($data['code'])) {
            if ($record === null) {
                $data['code'] = $this->generateDepartmentCode($data['company_id'] ?? null);
            } else {
                unset($data['code']);
            }
        }

        return $data;
    }

    private function generateDepartmentCode(?int $companyId = null): string
    {
        $next = (int) (Department::withoutGlobalScopes()->max('id') ?? 0) + 1;

        do {
            $code = 'DEP' . str_pad((string) $next, 4, '0', STR_PAD_LEFT);
            $next++;

            $exists = Department::withoutGlobalScopes()
                ->where('code', $code)
                ->when($companyId, fn ($q) => $q->where('company_id', $companyId))
                ->exists();
        } while ($exists);

        return $code;
    }
}
