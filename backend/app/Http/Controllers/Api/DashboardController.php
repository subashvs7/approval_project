<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ApprovalRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Role-aware dashboard data.
 *
 * Every user sees their personal request stats. Users who can approve also
 * receive a pending-approvals widget. Users with reporting access additionally
 * receive organisation-wide metrics. Nothing is hardcoded — all figures are
 * derived from live data.
 */
class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $uid = $user->id;

        $isGlobal = $user->isSuperAdmin() || $user->hasPermission('reports.view');
        $canApprove = $user->isSuperAdmin() || $user->hasPermission('approvals.view');

        $payload = [
            'scope' => $isGlobal ? 'global' : 'personal',
            'role' => $user->role?->name,
            'my' => [
                'by_status' => $this->byStatus($uid),
                'recent' => $this->recentRequests($uid),
            ],
            'charts' => [
                'by_status' => $this->chartByStatus($isGlobal ? null : $uid),
                'by_type' => $this->chartByType($isGlobal ? null : $uid),
                'by_month' => $this->chartByMonth($isGlobal ? null : $uid),
            ],
        ];

        // Pending approvals widget.
        $payload['approvals'] = $canApprove ? $this->pendingApprovals($uid) : null;

        // Organisation-wide cards for elevated roles.
        if ($isGlobal) {
            $payload['global'] = [
                'total_employees' => User::active()->count(),
                'total_requests' => ApprovalRequest::count(),
                'pending_requests' => ApprovalRequest::where('request_status', 'pending')->count(),
                'approved_requests' => ApprovalRequest::where('request_status', 'approved')->count(),
            ];
        }

        return $this->successResponse($payload, 'Dashboard data fetched successfully.');
    }

    /**
     * Count of the user's own requests grouped by status.
     *
     * @return array<string, int>
     */
    private function byStatus(int $uid): array
    {
        $base = ['draft' => 0, 'pending' => 0, 'approved' => 0, 'rejected' => 0, 'returned' => 0, 'cancelled' => 0];
        $counts = ApprovalRequest::where('requester_id', $uid)
            ->select('request_status', DB::raw('count(*) as c'))
            ->groupBy('request_status')
            ->pluck('c', 'request_status')
            ->toArray();

        return array_merge($base, array_map('intval', $counts)) + ['total' => array_sum($counts)];
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function recentRequests(int $uid): array
    {
        return ApprovalRequest::where('requester_id', $uid)
            ->with('approvalType')
            ->latest()
            ->limit(5)
            ->get()
            ->map(fn ($r) => [
                'id' => $r->id,
                'request_number' => $r->request_number,
                'title' => $r->title,
                'type' => $r->approvalType?->name,
                'status' => $r->request_status,
                'created_at' => optional($r->created_at)->toIso8601String(),
            ])->all();
    }

    /**
     * @return array{count: int, items: array<int, array<string, mixed>>}
     */
    private function pendingApprovals(int $uid): array
    {
        $ids = DB::table('request_approvals')
            ->join('requests', 'requests.id', '=', 'request_approvals.request_id')
            ->where('request_approvals.assigned_to', $uid)
            ->where('request_approvals.approval_status', 'pending')
            ->where('requests.request_status', 'pending')
            ->where('requests.is_deleted', 0)
            ->whereColumn('request_approvals.step_order', 'requests.current_step')
            ->pluck('requests.id');

        $items = ApprovalRequest::whereIn('id', $ids)
            ->with(['requester', 'approvalType'])
            ->latest('submitted_at')
            ->limit(5)
            ->get()
            ->map(fn ($r) => [
                'id' => $r->id,
                'request_number' => $r->request_number,
                'title' => $r->title,
                'requester' => $r->requester?->name,
                'type' => $r->approvalType?->name,
                'amount' => $r->amount,
            ])->all();

        return ['count' => $ids->count(), 'items' => $items];
    }

    /**
     * @return array<int, array{label: string, count: int}>
     */
    private function chartByStatus(?int $uid): array
    {
        $rows = ApprovalRequest::when($uid, fn ($q) => $q->where('requester_id', $uid))
            ->select('request_status', DB::raw('count(*) as c'))
            ->groupBy('request_status')
            ->pluck('c', 'request_status');

        $order = ['draft', 'pending', 'approved', 'rejected', 'returned', 'cancelled'];

        return collect($order)
            ->map(fn ($s) => ['label' => ucfirst($s), 'count' => (int) ($rows[$s] ?? 0)])
            ->filter(fn ($x) => $x['count'] > 0)
            ->values()
            ->all();
    }

    /**
     * @return array<int, array{label: string, count: int}>
     */
    private function chartByType(?int $uid): array
    {
        return ApprovalRequest::when($uid, fn ($q) => $q->where('requester_id', $uid))
            ->join('approval_types', 'approval_types.id', '=', 'requests.approval_type_id')
            ->select('approval_types.name as label', DB::raw('count(*) as count'))
            ->groupBy('approval_types.name')
            ->orderByDesc('count')
            ->get()
            ->map(fn ($r) => ['label' => $r->label, 'count' => (int) $r->count])
            ->all();
    }

    /**
     * Requests per month for the last 6 months.
     *
     * @return array<int, array{label: string, count: int}>
     */
    private function chartByMonth(?int $uid): array
    {
        $start = Carbon::now()->subMonths(5)->startOfMonth();

        $rows = ApprovalRequest::when($uid, fn ($q) => $q->where('requester_id', $uid))
            ->where('created_at', '>=', $start)
            ->select(DB::raw("DATE_FORMAT(created_at, '%Y-%m') as ym"), DB::raw('count(*) as c'))
            ->groupBy('ym')
            ->pluck('c', 'ym');

        $series = [];
        for ($i = 0; $i < 6; $i++) {
            $month = (clone $start)->addMonths($i);
            $key = $month->format('Y-m');
            $series[] = ['label' => $month->format('M'), 'count' => (int) ($rows[$key] ?? 0)];
        }

        return $series;
    }
}
