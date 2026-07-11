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
use Illuminate\Support\Facades\DB;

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

    /**
     * PUT /designations/reorder — bulk-set the `level` of one or more
     * designations (used by the drag-and-drop hierarchy chart so the UI
     * never has to ask a user to type a level number by hand).
     */
    public function reorder(Request $request): JsonResponse
    {
        $data = $request->validate([
            'items' => ['required', 'array', 'min:1'],
            'items.*.id' => ['required', 'integer', 'distinct', 'exists:designations,id'],
            'items.*.level' => ['required', 'integer', 'min:1', 'max:99'],
        ]);

        DB::transaction(function () use ($data) {
            $designations = Designation::active()->whereIn('id', array_column($data['items'], 'id'))->get()->keyBy('id');

            foreach ($data['items'] as $item) {
                $designation = $designations->get($item['id']);
                if ($designation && $designation->level !== $item['level']) {
                    $designation->level = $item['level'];
                    $designation->save();
                }
            }
        });

        return $this->successResponse(null, 'Hierarchy updated successfully.');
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
