<?php

namespace Database\Seeders;

use App\Models\ApprovalCategory;
use App\Models\ApprovalType;
use App\Models\Role;
use App\Models\Workflow;
use App\Models\WorkflowStep;
use Illuminate\Database\Seeder;

class ApprovalConfigSeeder extends Seeder
{
    public function run(): void
    {
        $roles = Role::withoutGlobalScopes()->pluck('id', 'slug');

        // Categories
        $financial = $this->category('Financial', 'FIN', 'Approvals that involve a monetary amount');
        $nonFinancial = $this->category('Non-Financial', 'NONFIN', 'Approvals without a monetary amount');

        // Types
        $leave = $this->type($nonFinancial, 'Leave', 'LEAVE', false, 'bi-calendar-check');
        $meeting = $this->type($nonFinancial, 'Meeting', 'MEETING', false, 'bi-people');
        $resign = $this->type($nonFinancial, 'Resignation', 'RESIGN', false, 'bi-box-arrow-right');
        $purchase = $this->type($financial, 'Purchase', 'PURCHASE', true, 'bi-cart');
        $travel = $this->type($financial, 'Travel', 'TRAVEL', true, 'bi-airplane');

        // --- Leave workflow: HR -> Manager ---------------------------------
        $this->workflow($leave, 'Leave Approval', null, null, true, [
            ['name' => 'HR Review', 'approver_type' => 'role', 'approver_id' => $roles['hr'] ?? null],
            ['name' => 'Manager Approval', 'approver_type' => 'role', 'approver_id' => $roles['manager'] ?? null],
        ]);

        // --- Meeting workflow: Team Leader -> Manager ----------------------
        $this->workflow($meeting, 'Meeting Approval', null, null, true, [
            ['name' => 'Team Leader Approval', 'approver_type' => 'role', 'approver_id' => $roles['team-leader'] ?? null],
            ['name' => 'Manager Approval', 'approver_type' => 'role', 'approver_id' => $roles['manager'] ?? null],
        ]);

        // --- Resignation: Reporting Manager -> HR -> Manager ---------------
        $this->workflow($resign, 'Resignation Approval', null, null, true, [
            ['name' => 'Reporting Manager', 'approver_type' => 'reporting_manager', 'approver_id' => null],
            ['name' => 'HR Clearance', 'approver_type' => 'role', 'approver_id' => $roles['hr'] ?? null],
            ['name' => 'Manager Approval', 'approver_type' => 'role', 'approver_id' => $roles['manager'] ?? null],
        ]);

        // --- Purchase: amount-conditioned workflows ------------------------
        // Up to 1,000 -> Reporting Manager only (default fallback)
        $this->workflow($purchase, 'Purchase up to 1,000', 0, 1000, true, [
            ['name' => 'Reporting Manager', 'approver_type' => 'reporting_manager', 'approver_id' => null],
        ]);
        // Above 1,000 -> Reporting Manager -> Manager
        $this->workflow($purchase, 'Purchase above 1,000', 1000.01, null, false, [
            ['name' => 'Reporting Manager', 'approver_type' => 'reporting_manager', 'approver_id' => null],
            ['name' => 'Manager Approval', 'approver_type' => 'role', 'approver_id' => $roles['manager'] ?? null],
        ]);

        // --- Travel: Reporting Manager -> Manager --------------------------
        $this->workflow($travel, 'Travel Approval', null, null, true, [
            ['name' => 'Reporting Manager', 'approver_type' => 'reporting_manager', 'approver_id' => null],
            ['name' => 'Manager Approval', 'approver_type' => 'role', 'approver_id' => $roles['manager'] ?? null],
        ]);
    }

    private function category(string $name, string $code, string $desc): ApprovalCategory
    {
        return ApprovalCategory::withoutGlobalScopes()->updateOrCreate(
            ['code' => $code],
            ['name' => $name, 'description' => $desc, 'status' => 1, 'is_deleted' => 0]
        );
    }

    private function type(ApprovalCategory $cat, string $name, string $code, bool $requiresAmount, string $icon): ApprovalType
    {
        return ApprovalType::withoutGlobalScopes()->updateOrCreate(
            ['code' => $code],
            [
                'approval_category_id' => $cat->id,
                'name' => $name,
                'requires_amount' => $requiresAmount,
                'icon' => $icon,
                'status' => 1,
                'is_deleted' => 0,
            ]
        );
    }

    /**
     * @param  array<int, array<string, mixed>>  $steps
     */
    private function workflow(
        ApprovalType $type,
        string $name,
        ?float $min,
        ?float $max,
        bool $isDefault,
        array $steps
    ): void {
        $workflow = Workflow::withoutGlobalScopes()->updateOrCreate(
            ['approval_type_id' => $type->id, 'name' => $name],
            [
                'min_amount' => $min,
                'max_amount' => $max,
                'is_default' => $isDefault,
                'status' => 1,
                'is_deleted' => 0,
            ]
        );

        WorkflowStep::where('workflow_id', $workflow->id)->delete();

        foreach ($steps as $i => $step) {
            WorkflowStep::create([
                'workflow_id' => $workflow->id,
                'step_order' => $i + 1,
                'name' => $step['name'],
                'approver_type' => $step['approver_type'],
                'approver_id' => $step['approver_id'],
                'status' => 1,
                'is_deleted' => 0,
            ]);
        }
    }
}
