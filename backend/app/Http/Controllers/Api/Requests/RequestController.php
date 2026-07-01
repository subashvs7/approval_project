<?php

namespace App\Http\Controllers\Api\Requests;

use App\Http\Controllers\Controller;
use App\Http\Requests\Requests\StoreRequestRequest;
use App\Http\Resources\RequestResource;
use App\Models\ApprovalRequest;
use App\Services\ApprovalWorkflowService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RequestController extends Controller
{
    public function __construct(private readonly ApprovalWorkflowService $engine)
    {
    }

    private const DETAIL_RELATIONS = [
        'requester', 'approvalType', 'workflow',
        'approvals.assignedUser', 'approvals.actor', 'activityLogs.user', 'attachments.uploader',
    ];

    /**
     * GET /requests — the authenticated user's own requests.
     */
    public function index(Request $request): JsonResponse
    {
        $query = ApprovalRequest::query()
            ->where('requester_id', $request->user()->id)
            ->with(['approvalType', 'workflow']);

        if ($search = trim((string) $request->input('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('request_number', 'like', "%{$search}%");
            });
        }
        foreach (['request_status', 'approval_type_id', 'priority'] as $filter) {
            if ($request->filled($filter)) {
                $query->where($filter, $request->input($filter));
            }
        }
        if ($request->filled('date_from')) {
            $query->whereDate('created_at', '>=', $request->input('date_from'));
        }
        if ($request->filled('date_to')) {
            $query->whereDate('created_at', '<=', $request->input('date_to'));
        }

        $sortBy = in_array($request->input('sort_by'), ['created_at', 'title', 'request_number', 'request_status', 'amount'], true)
            ? $request->input('sort_by') : 'created_at';
        $dir = strtolower((string) $request->input('sort_dir', 'desc')) === 'asc' ? 'asc' : 'desc';
        $query->orderBy($sortBy, $dir);

        $perPage = max(1, min((int) $request->input('per_page', 10), 100));

        return $this->paginatedResponse(
            RequestResource::collection($query->paginate($perPage)->withQueryString()),
            'Requests fetched successfully.'
        );
    }

    /**
     * POST /requests — create a draft request.
     */
    public function store(StoreRequestRequest $request): JsonResponse
    {
        $data = $request->validated();

        $model = ApprovalRequest::create([
            'request_number' => $this->engine->generateRequestNumber(),
            'requester_id' => $request->user()->id,
            'approval_type_id' => $data['approval_type_id'],
            'title' => $data['title'],
            'description' => $data['description'] ?? null,
            'amount' => $data['amount'] ?? null,
            'priority' => $data['priority'] ?? 'medium',
            'request_status' => 'draft',
            'current_step' => 0,
        ]);

        $this->engine->log($model, $request->user()->id, 'created', null, null, 'draft');

        return $this->createdResponse(
            new RequestResource($model->load(self::DETAIL_RELATIONS)),
            'Request created successfully.'
        );
    }

    /**
     * GET /requests/{id}
     */
    public function show(Request $request, int $id): JsonResponse
    {
        $model = ApprovalRequest::with(self::DETAIL_RELATIONS)->findOrFail($id);
        $this->authorizeView($request, $model);

        return $this->successResponse(new RequestResource($model), 'Request fetched successfully.');
    }

    /**
     * PUT /requests/{id} — edit a draft/returned request.
     */
    public function update(StoreRequestRequest $request, int $id): JsonResponse
    {
        $model = ApprovalRequest::findOrFail($id);
        $this->authorizeOwner($request, $model);

        if (! $model->isEditable()) {
            return $this->errorResponse('Only draft or returned requests can be edited.', 422);
        }

        $data = $request->validated();
        $model->update([
            'approval_type_id' => $data['approval_type_id'],
            'title' => $data['title'],
            'description' => $data['description'] ?? null,
            'amount' => $data['amount'] ?? null,
            'priority' => $data['priority'] ?? $model->priority,
        ]);
        $this->engine->log($model, $request->user()->id, 'updated', null, null, $model->request_status);

        return $this->successResponse(
            new RequestResource($model->load(self::DETAIL_RELATIONS)),
            'Request updated successfully.'
        );
    }

    /**
     * DELETE /requests/{id} — logical delete (draft only).
     */
    public function destroy(Request $request, int $id): JsonResponse
    {
        $model = ApprovalRequest::findOrFail($id);
        $this->authorizeOwner($request, $model);

        if ($model->request_status !== 'draft') {
            return $this->errorResponse('Only draft requests can be deleted.', 422);
        }

        $model->markAsDeleted();

        return $this->noContentResponse('Request deleted successfully.');
    }

    /**
     * POST /requests/{id}/submit — run the approval engine.
     */
    public function submit(Request $request, int $id): JsonResponse
    {
        $model = ApprovalRequest::findOrFail($id);
        $this->authorizeOwner($request, $model);

        if (! $model->isEditable()) {
            return $this->errorResponse('Only draft or returned requests can be submitted.', 422);
        }

        $model = $this->engine->submit($model);

        return $this->successResponse(
            new RequestResource($model->load(self::DETAIL_RELATIONS)),
            'Request submitted for approval.'
        );
    }

    /**
     * POST /requests/{id}/cancel
     */
    public function cancel(Request $request, int $id): JsonResponse
    {
        $model = ApprovalRequest::findOrFail($id);
        $this->authorizeOwner($request, $model);

        $model = $this->engine->cancel($model, $request->user());

        return $this->successResponse(
            new RequestResource($model->load(self::DETAIL_RELATIONS)),
            'Request cancelled.'
        );
    }

    /**
     * POST /requests/{id}/clone — duplicate as a new draft.
     */
    public function clone(Request $request, int $id): JsonResponse
    {
        $model = ApprovalRequest::findOrFail($id);
        $this->authorizeView($request, $model);

        $copy = ApprovalRequest::create([
            'request_number' => $this->engine->generateRequestNumber(),
            'requester_id' => $request->user()->id,
            'approval_type_id' => $model->approval_type_id,
            'title' => $model->title . ' (Copy)',
            'description' => $model->description,
            'amount' => $model->amount,
            'priority' => $model->priority,
            'request_status' => 'draft',
            'current_step' => 0,
        ]);
        $this->engine->log($copy, $request->user()->id, 'cloned', null, null, 'draft', "Cloned from {$model->request_number}");

        return $this->createdResponse(
            new RequestResource($copy->load(self::DETAIL_RELATIONS)),
            'Request cloned successfully.'
        );
    }

    /* ------------------------------------------------------------------ */

    private function authorizeOwner(Request $request, ApprovalRequest $model): void
    {
        $user = $request->user();
        if ($user->id !== $model->requester_id && ! $user->isSuperAdmin()) {
            abort(403, 'You do not own this request.');
        }
    }

    private function authorizeView(Request $request, ApprovalRequest $model): void
    {
        $user = $request->user();
        if ($user->id === $model->requester_id || $user->isSuperAdmin()) {
            return;
        }
        // Approvers (current or past) may view it too.
        $involved = $model->approvals()
            ->where(fn ($q) => $q->where('assigned_to', $user->id)->orWhere('acted_by', $user->id))
            ->exists();
        if (! $involved) {
            abort(403, 'You are not allowed to view this request.');
        }
    }
}
