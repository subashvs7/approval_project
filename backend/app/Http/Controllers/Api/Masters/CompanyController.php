<?php

namespace App\Http\Controllers\Api\Masters;

use App\Http\Controllers\Api\BaseCrudController;
use App\Http\Requests\Masters\CompanyRequest;
use App\Http\Resources\CompanyResource;
use App\Models\Company;
use App\Support\CodeGenerator;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CompanyController extends BaseCrudController
{
    protected array $searchable = ['name', 'code', 'email', 'phone', 'city'];

    protected array $sortable = ['id', 'name', 'code', 'status', 'created_at'];

    protected string $defaultSort = 'name';

    protected string $defaultSortDir = 'asc';

    protected array $filterable = ['status', 'country', 'city'];

    protected string $label = 'Company';

    /**
     * GET /companies/next-code?name=Acme+Corporation
     * Returns the meaningful code that would be auto-generated for the name.
     */
    public function nextCode(Request $request): JsonResponse
    {
        $code = CodeGenerator::forName($request->input('name'), Company::class, 'code', [], 'COM');

        return $this->successResponse(['code' => $code], 'Next company code generated.');
    }

    protected function modelClass(): string
    {
        return Company::class;
    }

    protected function resourceClass(): string
    {
        return CompanyResource::class;
    }

    protected function storeRequestClass(): string
    {
        return CompanyRequest::class;
    }

    protected function updateRequestClass(): string
    {
        return CompanyRequest::class;
    }

    /**
     * Auto-generate a meaningful company code from the name (e.g. "Acme
     * Corporation" -> "AC") when none is supplied on create. On edit a blank
     * code is dropped so the existing code is preserved.
     */
    protected function beforeSave(array $data, ?Model $record): array
    {
        if (empty($data['code'])) {
            if ($record === null) {
                $data['code'] = CodeGenerator::forName($data['name'] ?? null, Company::class, 'code', [], 'COM');
            } else {
                unset($data['code']);
            }
        }

        return $data;
    }
}
