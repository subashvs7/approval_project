<?php

namespace App\Http\Controllers\Api\Masters;

use App\Http\Controllers\Api\BaseCrudController;
use App\Http\Requests\Masters\NotificationTemplateRequest;
use App\Http\Resources\NotificationTemplateResource;
use App\Models\NotificationTemplate;

class NotificationTemplateController extends BaseCrudController
{
    protected array $searchable = ['code', 'name', 'subject'];

    protected array $sortable = ['id', 'code', 'name', 'channel', 'status', 'created_at'];

    protected string $defaultSort = 'name';

    protected string $defaultSortDir = 'asc';

    protected array $filterable = ['status', 'channel'];

    protected string $label = 'Notification Template';

    protected function modelClass(): string
    {
        return NotificationTemplate::class;
    }

    protected function resourceClass(): string
    {
        return NotificationTemplateResource::class;
    }

    protected function storeRequestClass(): string
    {
        return NotificationTemplateRequest::class;
    }

    protected function updateRequestClass(): string
    {
        return NotificationTemplateRequest::class;
    }

    public function nextCode()
    {
        return response()->json(['code' => $this->generateCode()]);
    }

    protected function beforeSave(array $data, ?\Illuminate\Database\Eloquent\Model $record): array
    {
        if ($record === null && empty($data['code'])) {
            $data['code'] = $this->generateCode();
        }

        return $data;
    }

    private function generateCode(): string
    {
        $next = (int) (NotificationTemplate::max('id') ?? 0) + 1;

        do {
            $code = 'TMP' . str_pad((string) $next, 3, '0', STR_PAD_LEFT);
            $next++;
        } while (NotificationTemplate::where('code', $code)->exists());

        return $code;
    }
}
