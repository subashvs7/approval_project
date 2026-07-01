<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\ReportService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function __construct(private readonly ReportService $reports)
    {
    }

    private const FILTER_KEYS = [
        'date_from', 'date_to', 'request_status',
        'approval_type_id', 'department_id', 'designation_id', 'requester_id',
    ];

    private const DIMENSION_LABELS = [
        'approval_type' => 'Approval Type',
        'department' => 'Department',
        'designation' => 'Designation',
        'employee' => 'Employee',
        'status' => 'Status',
        'month' => 'Month',
        'year' => 'Year',
    ];

    /**
     * GET /reports/summary — aggregated report grouped by a dimension.
     */
    public function summary(Request $request): JsonResponse
    {
        $groupBy = $request->input('group_by', 'approval_type');
        $result = $this->reports->summary($groupBy, $this->filters($request));

        return $this->successResponse([
            'group_by' => $groupBy,
            'dimensions' => array_map(
                fn ($k) => ['value' => $k, 'label' => self::DIMENSION_LABELS[$k] ?? $k],
                ReportService::dimensions()
            ),
            'rows' => $result['rows'],
            'totals' => $result['totals'],
        ], 'Report generated successfully.');
    }

    /**
     * GET /reports/detailed — detailed request rows for the filters.
     */
    public function detailed(Request $request): JsonResponse
    {
        $rows = $this->reports->detailed($this->filters($request), 500);

        return $this->successResponse([
            'rows' => $rows,
            'count' => count($rows),
        ], 'Report generated successfully.');
    }

    /**
     * GET /reports/export — CSV or PDF download (summary or detailed).
     */
    public function export(Request $request): StreamedResponse|Response
    {
        $format = $request->input('format', 'csv');
        $report = $request->input('report', 'summary');
        $filters = $this->filters($request);

        if ($report === 'detailed') {
            $rows = $this->reports->detailed($filters, 5000);
            $headers = ['Number', 'Title', 'Requester', 'Type', 'Department', 'Status', 'Amount', 'Priority', 'Created'];
            $data = array_map(fn ($r) => [
                $r['request_number'], $r['title'], $r['requester'], $r['type'],
                $r['department'] ?? '—', $r['status'], $r['amount'] ?? '', $r['priority'],
                $this->fmtDate($r['created_at']),
            ], $rows);
            $title = 'Detailed Requests Report';
        } else {
            $groupBy = $request->input('group_by', 'approval_type');
            $result = $this->reports->summary($groupBy, $filters);
            $headers = [self::DIMENSION_LABELS[$groupBy] ?? 'Group', 'Total', 'Pending', 'Approved', 'Rejected', 'Returned', 'Cancelled', 'Amount'];
            $data = array_map(fn ($r) => [
                $r['label'], $r['total'], $r['pending'], $r['approved'],
                $r['rejected'], $r['returned'], $r['cancelled'], number_format($r['total_amount'], 2),
            ], $result['rows']);
            $title = (self::DIMENSION_LABELS[$groupBy] ?? '') . ' Summary Report';
        }

        return $format === 'pdf'
            ? $this->pdf($title, $headers, $data)
            : $this->csv($title, $headers, $data);
    }

    /* ------------------------------------------------------------------ */

    /**
     * @return array<string, mixed>
     */
    private function filters(Request $request): array
    {
        return array_filter(
            $request->only(self::FILTER_KEYS),
            fn ($v) => $v !== null && $v !== ''
        );
    }

    private function csv(string $title, array $headers, array $data): StreamedResponse
    {
        $filename = $this->filename($title, 'csv');

        return response()->streamDownload(function () use ($headers, $data) {
            $out = fopen('php://output', 'w');
            fputcsv($out, $headers);
            foreach ($data as $row) {
                fputcsv($out, $row);
            }
            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv']);
    }

    private function pdf(string $title, array $headers, array $data): Response
    {
        $pdf = Pdf::loadView('reports.pdf', [
            'title' => $title,
            'headers' => $headers,
            'data' => $data,
            'generatedAt' => now()->toDayDateTimeString(),
        ])->setPaper('a4', 'landscape');

        return $pdf->download($this->filename($title, 'pdf'));
    }

    private function filename(string $title, string $ext): string
    {
        $slug = strtolower(preg_replace('/[^a-z0-9]+/i', '-', trim($title)));

        return trim($slug, '-') . '-' . now()->format('Ymd-His') . '.' . $ext;
    }

    private function fmtDate(?string $date): string
    {
        return $date ? date('Y-m-d', strtotime($date)) : '';
    }
}
