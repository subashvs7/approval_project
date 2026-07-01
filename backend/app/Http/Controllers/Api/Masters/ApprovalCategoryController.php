<?php

namespace App\Http\Controllers\Api\Masters;

use App\Http\Controllers\Api\BaseCrudController;
use App\Http\Requests\Masters\ApprovalCategoryRequest;
use App\Http\Resources\ApprovalCategoryResource;
use App\Models\ApprovalCategory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;

class ApprovalCategoryController extends BaseCrudController
{
    protected array $searchable = ['name', 'code', 'description'];

    protected array $sortable = ['id', 'name', 'code', 'status', 'created_at'];

    protected string $defaultSort = 'name';

    protected string $defaultSortDir = 'asc';

    protected array $filterable = ['status'];

    protected string $label = 'Approval Category';

    /**
     * GET /approval-categories/next-code
     * Returns the next code that would be auto-generated.
     */
    public function nextCode(): JsonResponse
    {
        return $this->successResponse(
            ['code' => $this->generateCategoryCode()],
            'Next approval category code generated.'
        );
    }

    protected function modelClass(): string
    {
        return ApprovalCategory::class;
    }

    protected function resourceClass(): string
    {
        return ApprovalCategoryResource::class;
    }

    protected function storeRequestClass(): string
    {
        return ApprovalCategoryRequest::class;
    }

    protected function updateRequestClass(): string
    {
        return ApprovalCategoryRequest::class;
    }

    /**
     * Auto-generate the approval category code (CAT0001, CAT0002, ...) when
     * none is supplied on create. On edit, a blank code preserves the existing one.
     */
    protected function beforeSave(array $data, ?Model $record): array
    {
        if (empty($data['code'])) {
            if ($record === null) {
                $data['code'] = $this->generateCategoryCode();
            } else {
                unset($data['code']);
            }
        }

        return $data;
    }

    private function generateCategoryCode(): string
    {
        $next = (int) (ApprovalCategory::withoutGlobalScopes()->max('id') ?? 0) + 1;

        do {
            $code = 'CAT' . str_pad((string) $next, 4, '0', STR_PAD_LEFT);
            $next++;
        } while (ApprovalCategory::withoutGlobalScopes()->where('code', $code)->exists());

        return $code;
    }
}
