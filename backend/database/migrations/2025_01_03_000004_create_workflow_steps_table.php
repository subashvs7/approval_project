<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Ordered steps of a workflow — these are the approval "levels".
     * Each step resolves an approver dynamically:
     *   - reporting_manager : the requester's reporting manager (approver_id null)
     *   - role              : any active user holding role_id = approver_id
     *   - designation       : any active user with designation_id = approver_id
     *   - user              : the specific user_id = approver_id
     */
    public function up(): void
    {
        Schema::create('workflow_steps', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('workflow_id')->index();
            $table->unsignedInteger('step_order')->default(1);
            $table->string('name', 150);
            $table->enum('approver_type', ['reporting_manager', 'role', 'designation', 'user']);
            $table->unsignedBigInteger('approver_id')->nullable()
                ->comment('role_id / designation_id / user_id depending on approver_type; null for reporting_manager');

            $table->tinyInteger('status')->default(1)->comment('1 = Active, 0 = Inactive');
            $table->tinyInteger('is_deleted')->default(0)->comment('0 = Not Deleted, 1 = Deleted');
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->timestamps();

            $table->index(['workflow_id', 'step_order']);
            $table->foreign('workflow_id')->references('id')->on('workflows')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('workflow_steps');
    }
};
