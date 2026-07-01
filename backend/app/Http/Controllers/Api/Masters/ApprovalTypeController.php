<?php

namespace App\Http\Controllers\Api\Masters;

use App\Http\Controllers\Api\BaseCrudController;
use App\Http\Requests\Masters\ApprovalTypeRequest;
use App\Http\Resources\ApprovalTypeResource;
use App\Models\ApprovalType;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;

class ApprovalTypeController extends BaseCrudController
{
    protected array $searchable = ['name', 'code', 'description'];

    protected array $sortable = ['id', 'name', 'code', 'status', 'created_at'];

    protected string $defaultSort = 'name';

    protected string $defaultSortDir = 'asc';

    protected array $relations = ['category'];

    protected array $withCount = ['workflows'];

    protected array $filterable = ['status', 'approval_category_id', 'requires_amount'];

    protected string $label = 'Approval Type';

    /**
     * GET /approval-types/next-code
     * Returns the next code that would be auto-generated.
     */
    public function nextCode(): JsonResponse
    {
        return $this->successResponse(
            ['code' => $this->generateTypeCode()],
            'Next approval type code generated.'
        );
    }

    protected function modelClass(): string
    {
        return ApprovalType::class;
    }

    protected function resourceClass(): string
    {
        return ApprovalTypeResource::class;
    }

    protected function storeRequestClass(): string
    {
        return ApprovalTypeRequest::class;
    }

    protected function updateRequestClass(): string
    {
        return ApprovalTypeRequest::class;
    }

    /**
     * Auto-generate the approval type code (APT0001, APT0002, ...) when none
     * is supplied on create. On edit, a blank code preserves the existing one.
     */
    protected function beforeSave(array $data, ?Model $record): array
    {
        if (empty($data['code'])) {
            if ($record === null) {
                $data['code'] = $this->generateTypeCode();
            } else {
                unset($data['code']);
            }
        }

        return $data;
    }

    private function generateTypeCode(): string
    {
        $next = (int) (ApprovalType::withoutGlobalScopes()->max('id') ?? 0) + 1;

        do {
            $code = 'APT' . str_pad((string) $next, 4, '0', STR_PAD_LEFT);
            $next++;
        } while (ApprovalType::withoutGlobalScopes()->where('code', $code)->exists());

        return $code;
    }
}
