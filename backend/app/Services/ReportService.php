<?php

namespace App\Services;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

/**
 * Builds the data for every report from a single, filterable base query.
 * A "group_by" dimension drives the employee/department/designation/type/
 * status/monthly/yearly reports; the detailed list powers financial/rejected/
 * pending and export views.
 */
class ReportService
{
    /** Allowed grouping dimensions => [select expression, group expression]. */
    private const DIMENSIONS = [
        'approval_type' => ["COALESCE(approval_types.name, '—')", 'approval_types.name'],
        'department' => ["COALESCE(rdept.name, '—')", 'rdept.name'],
        'designation' => ["COALESCE(rdesig.name, '—')", 'rdesig.name'],
        'employee' => ['requester.name', 'requester.name'],
        'status' => ['requests.request_status', 'requests.request_status'],
        'month' => ["DATE_FORMAT(requests.created_at, '%Y-%m')", "DATE_FORMAT(requests.created_at, '%Y-%m')"],
        'year' => ['YEAR(requests.created_at)', 'YEAR(requests.created_at)'],
    ];

    public static function dimensions(): array
    {
        return array_keys(self::DIMENSIONS);
    }

    /**
     * Aggregated report grouped by a dimension.
     *
     * @return array{rows: array, totals: array}
     */
    public function summary(string $groupBy, array $filters): array
    {
        if (! isset(self::DIMENSIONS[$groupBy])) {
            $groupBy = 'approval_type';
        }
        [$selectExpr, $groupExpr] = self::DIMENSIONS[$groupBy];

        $rows = $this->base($filters)
            ->selectRaw("{$selectExpr} as label")
            ->selectRaw('count(*) as total')
            ->selectRaw("sum(requests.request_status = 'pending') as pending")
            ->selectRaw("sum(requests.request_status = 'approved') as approved")
            ->selectRaw("sum(requests.request_status = 'rejected') as rejected")
            ->selectRaw("sum(requests.request_status = 'returned') as returned")
            ->selectRaw("sum(requests.request_status = 'cancelled') as cancelled")
            ->selectRaw('coalesce(sum(requests.amount), 0) as total_amount')
            ->groupByRaw($groupExpr)
            ->orderByDesc('total')
            ->get()
            ->map(fn ($r) => [
                'label' => $r->label ?? '—',
                'total' => (int) $r->total,
                'pending' => (int) $r->pending,
                'approved' => (int) $r->approved,
                'rejected' => (int) $r->rejected,
                'returned' => (int) $r->returned,
                'cancelled' => (int) $r->cancelled,
                'total_amount' => (float) $r->total_amount,
            ])->all();

        $totals = [
            'total' => array_sum(array_column($rows, 'total')),
            'pending' => array_sum(array_column($rows, 'pending')),
            'approved' => array_sum(array_column($rows, 'approved')),
            'rejected' => array_sum(array_column($rows, 'rejected')),
            'total_amount' => array_sum(array_column($rows, 'total_amount')),
        ];

        return ['rows' => $rows, 'totals' => $totals];
    }

    /**
     * Detailed request rows for the current filters.
     */
    public function detailed(array $filters, int $limit = 1000): array
    {
        return $this->base($filters)
            ->select([
                'requests.request_number',
                'requests.title',
                'requester.name as requester',
                'approval_types.name as type',
                'rdept.name as department',
                'requests.request_status as status',
                'requests.amount',
                'requests.priority',
                'requests.created_at',
                'requests.submitted_at',
                'requests.completed_at',
            ])
            ->orderByDesc('requests.created_at')
            ->limit($limit)
            ->get()
            ->map(fn ($r) => (array) $r)
            ->all();
    }

    /**
     * Base query with all joins and filters applied.
     */
    private function base(array $filters): Builder
    {
        $query = DB::table('requests')
            ->leftJoin('approval_types', 'approval_types.id', '=', 'requests.approval_type_id')
            ->leftJoin('users as requester', 'requester.id', '=', 'requests.requester_id')
            ->leftJoin('departments as rdept', 'rdept.id', '=', 'requester.department_id')
            ->leftJoin('designations as rdesig', 'rdesig.id', '=', 'requester.designation_id')
            ->where('requests.is_deleted', 0);

        if (! empty($filters['date_from'])) {
            $query->whereDate('requests.created_at', '>=', $filters['date_from']);
        }
        if (! empty($filters['date_to'])) {
            $query->whereDate('requests.created_at', '<=', $filters['date_to']);
        }
        if (! empty($filters['request_status'])) {
            $query->where('requests.request_status', $filters['request_status']);
        }
        if (! empty($filters['approval_type_id'])) {
            $query->where('requests.approval_type_id', $filters['approval_type_id']);
        }
        if (! empty($filters['department_id'])) {
            $query->where('requester.department_id', $filters['department_id']);
        }
        if (! empty($filters['designation_id'])) {
            $query->where('requester.designation_id', $filters['designation_id']);
        }
        if (! empty($filters['requester_id'])) {
            $query->where('requests.requester_id', $filters['requester_id']);
        }

        return $query;
    }
}
