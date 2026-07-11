<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Adds the 'escalate_by_limit' approver type: a step that climbs the
     * requester's reporting-manager chain and stops at the first manager
     * whose designation.approval_limit covers the request amount.
     */
    public function up(): void
    {
        DB::statement("ALTER TABLE workflow_steps MODIFY approver_type ENUM('reporting_manager', 'role', 'designation', 'user', 'escalate_by_limit') NOT NULL");
        DB::statement("ALTER TABLE request_approvals MODIFY approver_type ENUM('reporting_manager', 'role', 'designation', 'user', 'escalate_by_limit') NOT NULL");
    }

    public function down(): void
    {
        DB::statement("ALTER TABLE workflow_steps MODIFY approver_type ENUM('reporting_manager', 'role', 'designation', 'user') NOT NULL");
        DB::statement("ALTER TABLE request_approvals MODIFY approver_type ENUM('reporting_manager', 'role', 'designation', 'user') NOT NULL");
    }
};
