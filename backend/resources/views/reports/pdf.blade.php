<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <style>
        * { font-family: DejaVu Sans, sans-serif; }
        body { font-size: 11px; color: #1e293b; }
        h1 { font-size: 16px; margin: 0 0 2px; }
        .muted { color: #64748b; font-size: 10px; margin-bottom: 12px; }
        table { width: 100%; border-collapse: collapse; }
        th, td { border: 1px solid #cbd5e1; padding: 5px 7px; text-align: left; }
        th { background: #2563eb; color: #fff; font-size: 10px; text-transform: uppercase; }
        tr:nth-child(even) td { background: #f1f5f9; }
        .footer { margin-top: 14px; font-size: 9px; color: #94a3b8; text-align: right; }
    </style>
</head>
<body>
    <h1>{{ $title }}</h1>
    <div class="muted">Generated: {{ $generatedAt }}</div>

    <table>
        <thead>
            <tr>
                @foreach ($headers as $h)
                    <th>{{ $h }}</th>
                @endforeach
            </tr>
        </thead>
        <tbody>
            @forelse ($data as $row)
                <tr>
                    @foreach ($row as $cell)
                        <td>{{ $cell }}</td>
                    @endforeach
                </tr>
            @empty
                <tr><td colspan="{{ count($headers) }}" style="text-align:center">No data for the selected filters.</td></tr>
            @endforelse
        </tbody>
    </table>

    <div class="footer">Approval System — {{ count($data) }} row(s)</div>
</body>
</html>
