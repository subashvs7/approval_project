<?php

namespace Database\Seeders;

use App\Models\NotificationTemplate;
use Illuminate\Database\Seeder;

class NotificationTemplateSeeder extends Seeder
{
    public function run(): void
    {
        $templates = [
            [
                'code' => 'approval_assigned',
                'name' => 'Approval Assigned',
                'subject' => 'Approval required: {{request_number}}',
                'body' => "Request {{request_number}} ({{title}}) from {{requester}} is awaiting your approval at step \"{{step_name}}\".",
            ],
            [
                'code' => 'request_submitted',
                'name' => 'Request Submitted',
                'subject' => 'Request submitted: {{request_number}}',
                'body' => "Your request {{request_number}} ({{title}}) has been submitted for approval.",
            ],
            [
                'code' => 'request_approved',
                'name' => 'Request Approved',
                'subject' => 'Request approved: {{request_number}}',
                'body' => "Good news! Your request {{request_number}} ({{title}}) has been fully approved.",
            ],
            [
                'code' => 'request_rejected',
                'name' => 'Request Rejected',
                'subject' => 'Request rejected: {{request_number}}',
                'body' => "Your request {{request_number}} ({{title}}) was rejected.\nRemarks: {{remarks}}",
            ],
            [
                'code' => 'request_returned',
                'name' => 'Request Returned',
                'subject' => 'Request returned: {{request_number}}',
                'body' => "Your request {{request_number}} ({{title}}) was returned for changes.\nRemarks: {{remarks}}\nPlease update and resubmit.",
            ],
        ];

        foreach ($templates as $tpl) {
            NotificationTemplate::withoutGlobalScopes()->updateOrCreate(
                ['code' => $tpl['code']],
                $tpl + ['channel' => 'both', 'status' => 1, 'is_deleted' => 0]
            );
        }
    }
}
