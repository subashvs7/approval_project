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
}
