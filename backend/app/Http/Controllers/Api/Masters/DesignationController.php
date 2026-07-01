<?php

namespace App\Http\Controllers\Api\Masters;

use App\Http\Controllers\Api\BaseCrudController;
use App\Http\Requests\Masters\DesignationRequest;
use App\Http\Resources\DesignationResource;
use App\Models\Designation;
use App\Support\CodeGenerator;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DesignationController extends BaseCrudController
{
    protected array $searchable = ['name', 'code', 'description'];

    protected array $sortable = ['id', 'name', 'code', 'level', 'status', 'created_at'];

    protected string $defaultSort = 'level';

    protected string $defaultSortDir = 'asc';

    protected array $relations = ['company', 'department'];

    protected array $filterable = ['status', 'company_id', 'department_id'];

    protected array $optionFilterable = ['company_id', 'department_id'];

    protected string $label = 'Designation';

    /**
     * GET /designations/next-code?company_id=1
     * Returns the next code that would be auto-generated for a new designation.
     */
    public function nextCode(Request $request): JsonResponse
    {
        $companyId = $request->filled('company_id') ? (int) $request->input('company_id') : null;
        $code = CodeGenerator::forName(
            $request->input('name'),
            Designation::class,
            'code',
            ['company_id' => $companyId],
            'DES'
        );

        return $this->successResponse(['code' => $code], 'Next designation code generated.');
    }

    protected function modelClass(): string
    {
        return Designation::class;
    }

    protected function resourceClass(): string
    {
        return DesignationResource::class;
    }

    protected function storeRequestClass(): string
    {
        return DesignationRequest::class;
    }

    protected function updateRequestClass(): string
    {
        return DesignationRequest::class;
    }

    /**
     * Auto-generate a meaningful designation code from the name (e.g.
     * "Software Engineer" -> "SE") when none is supplied on create. On edit a
     * blank code is dropped so the existing code is preserved.
     */
    protected function beforeSave(array $data, ?Model $record): array
    {
        if (empty($data['code'])) {
            if ($record === null) {
                $data['code'] = CodeGenerator::forName(
                    $data['name'] ?? null,
                    Designation::class,
                    'code',
                    ['company_id' => $data['company_id'] ?? null],
                    'DES'
                );
            } else {
                unset($data['code']);
            }
        }

        return $data;
    }
}
