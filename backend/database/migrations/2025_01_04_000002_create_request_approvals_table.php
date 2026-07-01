<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * One row per workflow step, materialised when a request is submitted.
     * The step's approver rule is snapshotted and a concrete approver is
     * resolved into `assigned_to`.
     */
    public function up(): void
    {
        Schema::create('request_approvals', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('request_id')->index();
            $table->unsignedInteger('step_order');
            $table->string('step_name', 150);
            $table->enum('approver_type', ['reporting_manager', 'role', 'designation', 'user']);
            $table->unsignedBigInteger('rule_approver_id')->nullable()
                ->comment('role_id / designation_id / user_id from the workflow step');
            $table->unsignedBigInteger('assigned_to')->nullable()->index()
                ->comment('Concrete user currently expected to act');

            $table->enum('approval_status', ['pending', 'approved', 'rejected', 'returned', 'skipped'])
                ->default('pending')->index();
            $table->text('remarks')->nullable();
            $table->unsignedBigInteger('acted_by')->nullable();
            $table->timestamp('acted_at')->nullable();

            $table->tinyInteger('status')->default(1);
            $table->tinyInteger('is_deleted')->default(0);
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->timestamps();

            $table->index(['request_id', 'step_order']);
            $table->foreign('request_id')->references('id')->on('requests')->cascadeOnDelete();
            $table->foreign('assigned_to')->references('id')->on('users')->nullOnDelete();
            $table->foreign('acted_by')->references('id')->on('users')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('request_approvals');
    }
};
