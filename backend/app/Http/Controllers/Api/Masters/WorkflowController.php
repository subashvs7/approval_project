<?php

namespace App\Http\Controllers\Api\Masters;

use App\Http\Controllers\Api\BaseCrudController;
use App\Http\Requests\Masters\WorkflowRequest;
use App\Http\Resources\WorkflowResource;
use App\Models\Workflow;
use App\Models\WorkflowStep;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

/**
 * Workflows own an ordered list of steps. Listing/showing/deleting reuse the
 * BaseCrudController; create/update are overridden to persist the nested
 * steps atomically. Steps are configuration value-objects of a workflow, so
 * they are rebuilt on each save (a request snapshots its steps in Phase 4,
 * so historical integrity does not depend on retaining old step rows).
 */
class WorkflowController extends BaseCrudController
{
    protected array $searchable = ['name', 'description'];

    protected array $sortable = ['id', 'name', 'status', 'created_at'];

    protected string $defaultSort = 'name';

    protected string $defaultSortDir = 'asc';

    protected array $relations = ['approvalType'];

    protected array $withCount = ['steps'];

    protected array $filterable = ['status', 'approval_type_id', 'is_default'];

    protected string $label = 'Workflow';

    protected function modelClass(): string
    {
        return Workflow::class;
    }

    protected function resourceClass(): string
    {
        return WorkflowResource::class;
    }

    protected function storeRequestClass(): string
    {
        return WorkflowRequest::class;
    }

    protected function updateRequestClass(): string
    {
        return WorkflowRequest::class;
    }

    public function show(int $id): JsonResponse
    {
        $workflow = Workflow::with(['approvalType', 'steps'])->findOrFail($id);

        return $this->successResponse(new WorkflowResource($workflow), 'Workflow fetched successfully.');
    }

    public function store(): JsonResponse
    {
        $data = app(WorkflowRequest::class)->validated();
        $steps = $data['steps'];
        unset($data['steps']);

        $workflow = DB::transaction(function () use ($data, $steps) {
            $workflow = Workflow::create($data);
            $this->syncSteps($workflow, $steps);
            $this->ensureSingleDefault($workflow);

            return $workflow;
        });

        $workflow->load(['approvalType', 'steps']);

        return $this->createdResponse(new WorkflowResource($workflow), 'Workflow created successfully.');
    }

    public function update(int $id): JsonResponse
    {
        $workflow = Workflow::findOrFail($id);

        $data = app(WorkflowRequest::class)->validated();
        $steps = $data['steps'];
        unset($data['steps']);

        DB::transaction(function () use ($workflow, $data, $steps) {
            $workflow->update($data);
            $this->syncSteps($workflow, $steps);
            $this->ensureSingleDefault($workflow);
        });

        $workflow->load(['approvalType', 'steps']);

        return $this->successResponse(new WorkflowResource($workflow), 'Workflow updated successfully.');
    }

    /**
     * Rebuild a workflow's steps from the payload, ordering them as supplied.
     *
     * @param  array<int, array<string, mixed>>  $steps
     */
    private function syncSteps(Workflow $workflow, array $steps): void
    {
        WorkflowStep::where('workflow_id', $workflow->id)->delete();

        foreach (array_values($steps) as $index => $step) {
            WorkflowStep::create([
                'workflow_id' => $workflow->id,
                'step_order' => $index + 1,
                'name' => $step['name'],
                'approver_type' => $step['approver_type'],
                'approver_id' => in_array($step['approver_type'], ['reporting_manager', 'escalate_by_limit'], true)
                    ? null
                    : ($step['approver_id'] ?? null),
                'status' => 1,
                'is_deleted' => 0,
            ]);
        }
    }

    /**
     * Only one default workflow may exist per approval type.
     */
    private function ensureSingleDefault(Workflow $workflow): void
    {
        if (! $workflow->is_default) {
            return;
        }

        Workflow::where('approval_type_id', $workflow->approval_type_id)
            ->where('id', '!=', $workflow->id)
            ->update(['is_default' => false]);
    }
}
