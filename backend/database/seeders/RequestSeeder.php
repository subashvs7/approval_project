<?php

namespace Database\Seeders;

use App\Models\ApprovalRequest;
use App\Models\ApprovalType;
use App\Models\User;
use App\Services\ApprovalWorkflowService;
use Illuminate\Database\Seeder;

class RequestSeeder extends Seeder
{
    public function run(): void
    {
        // Avoid duplicating sample data on re-seed.
        if (ApprovalRequest::withoutGlobalScopes()->exists()) {
            return;
        }

        $engine = app(ApprovalWorkflowService::class);

        $emp1 = User::withoutGlobalScopes()->where('email', 'emp1@approval.test')->first();
        $emp2 = User::withoutGlobalScopes()->where('email', 'emp2@approval.test')->first();
        if (! $emp1 || ! $emp2) {
            return;
        }

        $leave = ApprovalType::withoutGlobalScopes()->where('code', 'LEAVE')->first();
        $travel = ApprovalType::withoutGlobalScopes()->where('code', 'TRAVEL')->first();
        $purchase = ApprovalType::withoutGlobalScopes()->where('code', 'PURCHASE')->first();

        // A pending leave request (routes HR -> Manager).
        $this->makeAndSubmit($engine, $emp1, $leave, 'Annual leave (3 days)', 'Family vacation from the 10th to 12th.', null);

        // A pending travel request (financial, Reporting Manager -> Manager).
        $this->makeAndSubmit($engine, $emp1, $travel, 'Client visit travel', 'Flight and hotel for the on-site review.', 1850.00);

        // A small purchase (≤ 1000 -> Reporting Manager only).
        $this->makeAndSubmit($engine, $emp2, $purchase, 'New monitor', 'Replacement 27" monitor.', 320.00);
    }

    private function makeAndSubmit(
        ApprovalWorkflowService $engine,
        User $requester,
        ?ApprovalType $type,
        string $title,
        string $description,
        ?float $amount
    ): void {
        if (! $type) {
            return;
        }

        $request = ApprovalRequest::create([
            'request_number' => $engine->generateRequestNumber(),
            'requester_id' => $requester->id,
            'approval_type_id' => $type->id,
            'title' => $title,
            'description' => $description,
            'amount' => $amount,
            'priority' => 'medium',
            'request_status' => 'draft',
            'current_step' => 0,
        ]);

        $engine->log($request, $requester->id, 'created', null, null, 'draft');
        $engine->submit($request);
    }
}
