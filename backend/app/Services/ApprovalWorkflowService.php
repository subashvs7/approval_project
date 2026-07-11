<?php

namespace App\Services;

use App\Models\ApprovalRequest;
use App\Models\ApprovalType;
use App\Models\RequestActivityLog;
use App\Models\RequestApproval;
use App\Models\User;
use App\Models\Workflow;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * The dynamic approval engine. Selects a workflow for a request, resolves
 * each configured step to a concrete approver, materialises the approval
 * chain and drives it through approve / reject / return / forward / delegate.
 *
 * Nothing here is hardcoded — every routing decision is derived from the
 * approval_types / workflows / workflow_steps configuration.
 */
class ApprovalWorkflowService
{
    public function __construct(private readonly NotificationService $notifications)
    {
    }

    /* ------------------------------------------------------------------ */
    /*  Workflow selection & approver resolution                           */
    /* ------------------------------------------------------------------ */

    /**
     * Choose the workflow for a request of the given type/amount.
     * When the type carries an amount, the workflow whose [min,max] band
     * contains the amount wins; otherwise the default (or first) applies.
     */
    public function selectWorkflow(ApprovalType $type, ?float $amount): ?Workflow
    {
        $workflows = $type->workflows()->active()->with('steps')->get();

        if ($workflows->isEmpty()) {
            return null;
        }

        if ($type->requires_amount && $amount !== null) {
            $match = $workflows->first(function (Workflow $w) use ($amount) {
                $minOk = $w->min_amount === null || $amount >= (float) $w->min_amount;
                $maxOk = $w->max_amount === null || $amount <= (float) $w->max_amount;

                return $minOk && $maxOk;
            });

            if ($match) {
                return $match;
            }
        }

        return $workflows->firstWhere('is_default', true) ?? $workflows->first();
    }

    /**
     * Resolve a workflow step's rule to a concrete approver user.
     * `$pivot` is the current point in the reporting chain (starts at the
     * requester and advances upward for each reporting-manager /
     * escalate-by-limit step). `$amount` is the request amount, used by
     * `escalate_by_limit` to decide how far up the chain to climb.
     */
    public function resolveApprover(string $approverType, ?int $ruleId, User $pivot, User $requester, ?float $amount = null): ?User
    {
        return match ($approverType) {
            'reporting_manager' => $pivot->reportingManager,
            'escalate_by_limit' => $this->resolveByLimit($pivot, $amount),
            'user' => $ruleId ? User::active()->find($ruleId) : null,
            'role' => $this->firstScopedUser('role_id', $ruleId, $requester),
            'designation' => $this->firstScopedUser('designation_id', $ruleId, $requester),
            default => null,
        };
    }

    /**
     * Climb the reporting-manager chain starting from `$pivot`, stopping at
     * the first manager whose designation.approval_limit covers `$amount`
     * (a null limit means unlimited authority). If nobody in the chain has
     * a sufficient limit, the topmost manager found acts as the approver.
     */
    private function resolveByLimit(User $pivot, ?float $amount): ?User
    {
        $amount ??= 0.0;
        $manager = $pivot->reportingManager;
        $hops = 0;

        while ($manager && $hops < 20) {
            $limit = optional($manager->designation)->approval_limit;
            if ($limit === null || $amount <= (float) $limit) {
                return $manager;
            }

            $next = $manager->reportingManager;
            if (! $next) {
                return $manager; // topmost manager, even though under-limit
            }
            $manager = $next;
            $hops++;
        }

        return $manager;
    }

    private function firstScopedUser(string $column, ?int $value, User $requester): ?User
    {
        if (! $value) {
            return null;
        }

        $base = User::active()->where($column, $value);

        // Prefer an approver from the requester's company, then fall back.
        if ($requester->company_id) {
            $scoped = (clone $base)->where('company_id', $requester->company_id)->orderBy('id')->first();
            if ($scoped) {
                return $scoped;
            }
        }

        return $base->orderBy('id')->first();
    }

    /* ------------------------------------------------------------------ */
    /*  Submission                                                         */
    /* ------------------------------------------------------------------ */

    /**
     * Materialise the approval chain for a request and move it to "pending".
     *
     * @throws ValidationException when no workflow/steps are configured.
     */
    public function submit(ApprovalRequest $request): ApprovalRequest
    {
        $type = $request->approvalType;
        $workflow = $this->selectWorkflow($type, $request->amount !== null ? (float) $request->amount : null);

        if (! $workflow) {
            throw ValidationException::withMessages([
                'approval_type_id' => ['No active workflow is configured for this approval type.'],
            ]);
        }

        $steps = $workflow->steps;
        if ($steps->isEmpty()) {
            throw ValidationException::withMessages([
                'approval_type_id' => ['The selected workflow has no approval steps.'],
            ]);
        }

        return DB::transaction(function () use ($request, $workflow, $steps) {
            // Clear any previous chain (e.g. resubmission after a return).
            RequestApproval::where('request_id', $request->id)->delete();

            $requester = $request->requester;
            $pivot = $requester;
            $amount = $request->amount !== null ? (float) $request->amount : null;

            foreach ($steps as $step) {
                $assignee = $this->resolveApprover($step->approver_type, $step->approver_id, $pivot, $requester, $amount);

                if (in_array($step->approver_type, ['reporting_manager', 'escalate_by_limit'], true) && $assignee) {
                    $pivot = $assignee; // climb the chain for subsequent manager steps
                }

                RequestApproval::create([
                    'request_id' => $request->id,
                    'step_order' => $step->step_order,
                    'step_name' => $step->name,
                    'approver_type' => $step->approver_type,
                    'rule_approver_id' => $step->approver_id,
                    'assigned_to' => $assignee?->id,
                    'approval_status' => 'pending',
                ]);
            }

            $fromStatus = $request->request_status;
            $request->forceFill([
                'workflow_id' => $workflow->id,
                'current_step' => $steps->first()->step_order,
                'request_status' => 'pending',
                'submitted_at' => now(),
                'completed_at' => null,
            ])->save();

            $this->log($request, $requester->id, 'submitted', $steps->first()->step_order, $fromStatus, 'pending');

            // Notify the first approver and confirm submission to the requester.
            $first = $request->approvals()->orderBy('step_order')->first();
            $this->notifyUser($first?->assigned_to, 'approval_assigned', $request, ['step_name' => $first?->step_name]);
            $this->notifyUser($request->requester_id, 'request_submitted', $request);

            return $request->fresh(['approvals', 'activityLogs']);
        });
    }

    /* ------------------------------------------------------------------ */
    /*  Approver actions                                                   */
    /* ------------------------------------------------------------------ */

    public function approve(ApprovalRequest $request, User $actor, ?string $remarks = null): ApprovalRequest
    {
        $approval = $this->currentApproval($request);
        $this->assertCanAct($approval, $actor);

        return DB::transaction(function () use ($request, $approval, $actor, $remarks) {
            $approval->update([
                'approval_status' => 'approved',
                'remarks' => $remarks,
                'acted_by' => $actor->id,
                'acted_at' => now(),
            ]);
            $this->log($request, $actor->id, 'approved', $approval->step_order, 'pending', null, $remarks);

            $next = $request->approvals()
                ->where('step_order', '>', $approval->step_order)
                ->orderBy('step_order')
                ->first();

            if ($next) {
                $request->update(['current_step' => $next->step_order]);
                $this->notifyUser($next->assigned_to, 'approval_assigned', $request, ['step_name' => $next->step_name]);
            } else {
                $request->update(['request_status' => 'approved', 'completed_at' => now()]);
                $this->log($request, $actor->id, 'approved', null, 'pending', 'approved', 'Final approval granted');
                $this->notifyUser($request->requester_id, 'request_approved', $request);
            }

            return $request->fresh(['approvals', 'activityLogs']);
        });
    }

    public function reject(ApprovalRequest $request, User $actor, ?string $remarks = null): ApprovalRequest
    {
        $approval = $this->currentApproval($request);
        $this->assertCanAct($approval, $actor);

        return DB::transaction(function () use ($request, $approval, $actor, $remarks) {
            $approval->update([
                'approval_status' => 'rejected',
                'remarks' => $remarks,
                'acted_by' => $actor->id,
                'acted_at' => now(),
            ]);
            $request->approvals()
                ->where('step_order', '>', $approval->step_order)
                ->update(['approval_status' => 'skipped']);

            $request->update(['request_status' => 'rejected', 'completed_at' => now()]);
            $this->log($request, $actor->id, 'rejected', $approval->step_order, 'pending', 'rejected', $remarks);
            $this->notifyUser($request->requester_id, 'request_rejected', $request, ['remarks' => $remarks]);

            return $request->fresh(['approvals', 'activityLogs']);
        });
    }

    public function returnToRequester(ApprovalRequest $request, User $actor, ?string $remarks = null): ApprovalRequest
    {
        $approval = $this->currentApproval($request);
        $this->assertCanAct($approval, $actor);

        return DB::transaction(function () use ($request, $approval, $actor, $remarks) {
            $approval->update([
                'approval_status' => 'returned',
                'remarks' => $remarks,
                'acted_by' => $actor->id,
                'acted_at' => now(),
            ]);
            $request->approvals()
                ->where('step_order', '>', $approval->step_order)
                ->update(['approval_status' => 'skipped']);

            $request->update(['request_status' => 'returned', 'current_step' => 0]);
            $this->log($request, $actor->id, 'returned', $approval->step_order, 'pending', 'returned', $remarks);
            $this->notifyUser($request->requester_id, 'request_returned', $request, ['remarks' => $remarks]);

            return $request->fresh(['approvals', 'activityLogs']);
        });
    }

    /**
     * Reassign the current step to another user (forward = re-route,
     * delegate = act on my behalf). Both keep the step pending.
     */
    public function reassign(ApprovalRequest $request, User $actor, int $toUserId, string $action, ?string $remarks = null): ApprovalRequest
    {
        $approval = $this->currentApproval($request);
        $this->assertCanAct($approval, $actor);

        $target = User::active()->find($toUserId);
        if (! $target) {
            throw ValidationException::withMessages(['to_user_id' => ['The selected user is invalid.']]);
        }

        return DB::transaction(function () use ($request, $approval, $actor, $target, $action, $remarks) {
            $approval->update(['assigned_to' => $target->id]);
            $this->log($request, $actor->id, $action, $approval->step_order, 'pending', 'pending',
                trim(($remarks ? $remarks . ' ' : '') . "({$action} to {$target->name})"));
            $this->notifyUser($target->id, 'approval_assigned', $request, ['step_name' => $approval->step_name]);

            return $request->fresh(['approvals', 'activityLogs']);
        });
    }

    public function cancel(ApprovalRequest $request, User $actor): ApprovalRequest
    {
        if (! in_array($request->request_status, ['draft', 'pending', 'returned'], true)) {
            throw ValidationException::withMessages([
                'request' => ['Only draft, pending or returned requests can be cancelled.'],
            ]);
        }

        return DB::transaction(function () use ($request, $actor) {
            $from = $request->request_status;
            $request->approvals()->where('approval_status', 'pending')->update(['approval_status' => 'skipped']);
            $request->update(['request_status' => 'cancelled', 'completed_at' => now()]);
            $this->log($request, $actor->id, 'cancelled', null, $from, 'cancelled');

            return $request->fresh(['approvals', 'activityLogs']);
        });
    }

    /* ------------------------------------------------------------------ */
    /*  Helpers                                                            */
    /* ------------------------------------------------------------------ */

    private function currentApproval(ApprovalRequest $request): RequestApproval
    {
        if ($request->request_status !== 'pending') {
            throw ValidationException::withMessages([
                'request' => ['This request is not awaiting approval.'],
            ]);
        }

        $approval = $request->approvals()
            ->where('step_order', $request->current_step)
            ->where('approval_status', 'pending')
            ->first();

        if (! $approval) {
            throw ValidationException::withMessages([
                'request' => ['No pending approval step was found for this request.'],
            ]);
        }

        return $approval;
    }

    /**
     * @throws AuthorizationException
     */
    private function assertCanAct(RequestApproval $approval, User $actor): void
    {
        if ($actor->isSuperAdmin()) {
            return;
        }

        if ($approval->assigned_to !== $actor->id) {
            throw new AuthorizationException('This request is not awaiting your approval.');
        }
    }

    public function log(ApprovalRequest $request, ?int $userId, string $action, ?int $stepOrder = null, ?string $from = null, ?string $to = null, ?string $remarks = null): void
    {
        RequestActivityLog::create([
            'request_id' => $request->id,
            'user_id' => $userId,
            'action' => $action,
            'step_order' => $stepOrder,
            'from_status' => $from,
            'to_status' => $to,
            'remarks' => $remarks,
        ]);
    }

    /**
     * Send a templated notification to a user related to this request.
     */
    private function notifyUser(?int $userId, string $code, ApprovalRequest $request, array $extra = []): void
    {
        if (! $userId) {
            return;
        }

        $user = User::find($userId);
        if (! $user) {
            return;
        }

        $link = $code === 'approval_assigned' ? '/approvals' : '/requests';

        $data = array_merge([
            'request_number' => $request->request_number,
            'title' => $request->title,
            'requester' => optional($request->requester)->name,
            'amount' => $request->amount,
            'link' => $link,
        ], $extra);

        $this->notifications->send($user, $code, $data, $request->id);
    }

    /**
     * Generate the next sequential request number, e.g. REQ-2026-0007.
     */
    public function generateRequestNumber(): string
    {
        $year = now()->year;
        $next = (int) (ApprovalRequest::withoutGlobalScopes()->max('id') ?? 0) + 1;

        do {
            $number = sprintf('REQ-%d-%04d', $year, $next);
            $next++;
        } while (ApprovalRequest::withoutGlobalScopes()->where('request_number', $number)->exists());

        return $number;
    }
}
