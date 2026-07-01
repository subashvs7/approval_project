<?php

namespace App\Http\Controllers\Api\Masters;

use App\Http\Controllers\Api\BaseCrudController;
use App\Http\Requests\Masters\CompanyRequest;
use App\Http\Resources\CompanyResource;
use App\Models\Company;
use Illuminate\Database\Eloquent\Model;

class CompanyController extends BaseCrudController
{
    protected array $searchable = ['name', 'code', 'email', 'phone', 'city'];

    protected array $sortable = ['id', 'name', 'code', 'status', 'created_at'];

    protected string $defaultSort = 'name';

    protected string $defaultSortDir = 'asc';

    protected array $filterable = ['status', 'country', 'city'];

    protected string $label = 'Company';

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
     * Auto-generate the company code (COM0001, COM0002, ...) when none is
     * supplied on create. On edit a blank code is dropped so the existing
     * code is preserved.
     */
    protected function beforeSave(array $data, ?Model $record): array
    {
        if (empty($data['code'])) {
            if ($record === null) {
                $data['code'] = $this->generateCompanyCode();
            } else {
                unset($data['code']);
            }
        }

        return $data;
    }

    private function generateCompanyCode(): string
    {
        $next = (int) (Company::withoutGlobalScopes()->max('id') ?? 0) + 1;

        do {
            $code = 'COM' . str_pad((string) $next, 4, '0', STR_PAD_LEFT);
            $next++;
        } while (Company::withoutGlobalScopes()->where('code', $code)->exists());

        return $code;
    }
}
