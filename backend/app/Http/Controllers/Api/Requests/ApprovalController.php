<?php

namespace App\Http\Controllers\Api\Requests;

use App\Http\Controllers\Controller;
use App\Http\Requests\Requests\ApprovalActionRequest;
use App\Http\Requests\Requests\ReassignRequest;
use App\Http\Resources\RequestResource;
use App\Models\ApprovalRequest;
use App\Services\ApprovalWorkflowService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ApprovalController extends Controller
{
    public function __construct(private readonly ApprovalWorkflowService $engine)
    {
    }

    private const DETAIL_RELATIONS = [
        'requester', 'approvalType', 'workflow',
        'approvals.assignedUser', 'approvals.actor', 'activityLogs.user', 'attachments.uploader',
    ];

    /**
     * GET /approvals/pending — requests currently awaiting the user's action.
     */
    public function pending(Request $request): JsonResponse
    {
        $uid = $request->user()->id;

        $ids = DB::table('request_approvals')
            ->join('requests', 'requests.id', '=', 'request_approvals.request_id')
            ->where('request_approvals.assigned_to', $uid)
            ->where('request_approvals.approval_status', 'pending')
            ->where('requests.request_status', 'pending')
            ->where('requests.is_deleted', 0)
            ->whereColumn('request_approvals.step_order', 'requests.current_step')
            ->pluck('requests.id');

        return $this->listRequests($request, ApprovalRequest::whereIn('id', $ids));
    }

    /**
     * GET /approvals/history — requests the user has acted upon.
     */
    public function history(Request $request): JsonResponse
    {
        $uid = $request->user()->id;

        $ids = DB::table('request_approvals')
            ->where('acted_by', $uid)
            ->distinct()
            ->pluck('request_id');

        return $this->listRequests($request, ApprovalRequest::whereIn('id', $ids));
    }

    /**
     * GET /approvals/{id}
     */
    public function show(Request $request, int $id): JsonResponse
    {
        $model = ApprovalRequest::with(self::DETAIL_RELATIONS)->findOrFail($id);
        $this->authorizeInvolved($request, $model);

        return $this->successResponse(new RequestResource($model), 'Request fetched successfully.');
    }

    public function approve(ApprovalActionRequest $request, int $id): JsonResponse
    {
        $model = ApprovalRequest::findOrFail($id);
        $model = $this->engine->approve($model, $request->user(), $request->validated()['remarks'] ?? null);

        return $this->respond($model, 'Request approved.');
    }

    public function reject(Request $request, int $id): JsonResponse
    {
        $data = $request->validate(['remarks' => ['required', 'string', 'max:1000']]);
        $model = ApprovalRequest::findOrFail($id);
        $model = $this->engine->reject($model, $request->user(), $data['remarks']);

        return $this->respond($model, 'Request rejected.');
    }

    public function returnRequest(Request $request, int $id): JsonResponse
    {
        $data = $request->validate(['remarks' => ['required', 'string', 'max:1000']]);
        $model = ApprovalRequest::findOrFail($id);
        $model = $this->engine->returnToRequester($model, $request->user(), $data['remarks']);

        return $this->respond($model, 'Request returned to the requester.');
    }

    public function forward(ReassignRequest $request, int $id): JsonResponse
    {
        $data = $request->validated();
        $model = ApprovalRequest::findOrFail($id);
        $model = $this->engine->reassign($model, $request->user(), (int) $data['to_user_id'], 'forwarded', $data['remarks'] ?? null);

        return $this->respond($model, 'Request forwarded.');
    }

    public function delegate(ReassignRequest $request, int $id): JsonResponse
    {
        $data = $request->validated();
        $model = ApprovalRequest::findOrFail($id);
        $model = $this->engine->reassign($model, $request->user(), (int) $data['to_user_id'], 'delegated', $data['remarks'] ?? null);

        return $this->respond($model, 'Request delegated.');
    }

    /* ------------------------------------------------------------------ */

    private function respond(ApprovalRequest $model, string $message): JsonResponse
    {
        return $this->successResponse(
            new RequestResource($model->load(self::DETAIL_RELATIONS)),
            $message
        );
    }

    private function listRequests(Request $request, $query): JsonResponse
    {
        $query->with(['requester', 'approvalType']);

        if ($search = trim((string) $request->input('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('request_number', 'like', "%{$search}%");
            });
        }
        foreach (['approval_type_id', 'priority', 'request_status'] as $filter) {
            if ($request->filled($filter)) {
                $query->where($filter, $request->input($filter));
            }
        }

        $sortBy = in_array($request->input('sort_by'), ['created_at', 'submitted_at', 'title', 'request_number', 'amount'], true)
            ? $request->input('sort_by') : 'submitted_at';
        $dir = strtolower((string) $request->input('sort_dir', 'desc')) === 'asc' ? 'asc' : 'desc';
        $query->orderBy($sortBy, $dir);

        $perPage = max(1, min((int) $request->input('per_page', 10), 100));

        return $this->paginatedResponse(
            RequestResource::collection($query->paginate($perPage)->withQueryString()),
            'Approvals fetched successfully.'
        );
    }

    private function authorizeInvolved(Request $request, ApprovalRequest $model): void
    {
        $user = $request->user();
        if ($user->isSuperAdmin()) {
            return;
        }
        $involved = $model->approvals()
            ->where(fn ($q) => $q->where('assigned_to', $user->id)->orWhere('acted_by', $user->id))
            ->exists();
        if (! $involved && $user->id !== $model->requester_id) {
            abort(403, 'You are not allowed to view this request.');
        }
    }
}
