<?php

namespace App\Http\Controllers\Api\Masters;

use App\Http\Controllers\Api\BaseCrudController;
use App\Http\Requests\Masters\BranchRequest;
use App\Http\Resources\BranchResource;
use App\Models\Branch;
use App\Support\CodeGenerator;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BranchController extends BaseCrudController
{
    protected array $searchable = ['name', 'code', 'email', 'phone', 'city'];

    protected array $sortable = ['id', 'name', 'code', 'status', 'created_at'];

    protected string $defaultSort = 'name';

    protected string $defaultSortDir = 'asc';

    protected array $relations = ['company'];

    protected array $filterable = ['status', 'company_id', 'is_head_office'];

    protected array $optionFilterable = ['company_id'];

    protected string $label = 'Branch';

    /**
     * GET /branches/next-code?name=Head+Office&company_id=1
     * Returns the meaningful code that would be auto-generated for the name.
     */
    public function nextCode(Request $request): JsonResponse
    {
        $companyId = $request->filled('company_id') ? (int) $request->input('company_id') : null;
        $code = CodeGenerator::forName(
            $request->input('name'),
            Branch::class,
            'code',
            ['company_id' => $companyId],
            'BRN'
        );

        return $this->successResponse(['code' => $code], 'Next branch code generated.');
    }

    protected function modelClass(): string
    {
        return Branch::class;
    }

    protected function resourceClass(): string
    {
        return BranchResource::class;
    }

    protected function storeRequestClass(): string
    {
        return BranchRequest::class;
    }

    protected function updateRequestClass(): string
    {
        return BranchRequest::class;
    }

    /**
     * Auto-generate the branch code (BRN0001, BRN0002, ...) when none is
     * supplied on create. On edit a blank code is dropped so the existing
     * code is preserved.
     */
    protected function beforeSave(array $data, ?Model $record): array
    {
        if (empty($data['code'])) {
            if ($record === null) {
                // Meaningful code from the name, unique within the company.
                $data['code'] = CodeGenerator::forName(
                    $data['name'] ?? null,
                    Branch::class,
                    'code',
                    ['company_id' => $data['company_id'] ?? null],
                    'BRN'
                );
            } else {
                // On edit, keep existing code if nothing was supplied
                unset($data['code']);
            }
        }

        return $data;
    }
}
