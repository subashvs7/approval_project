<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('requests', function (Blueprint $table) {
            $table->id();
            $table->string('request_number', 40)->unique();
            $table->unsignedBigInteger('requester_id')->index();
            $table->unsignedBigInteger('approval_type_id')->index();
            $table->unsignedBigInteger('workflow_id')->nullable()->index()
                ->comment('Workflow selected at submit time (snapshot)');

            $table->string('title', 200);
            $table->text('description')->nullable();
            $table->decimal('amount', 15, 2)->nullable();
            $table->enum('priority', ['low', 'medium', 'high'])->default('medium');

            $table->unsignedInteger('current_step')->default(0)
                ->comment('step_order currently awaiting action; 0 = not submitted');
            $table->enum('request_status', ['draft', 'pending', 'approved', 'rejected', 'returned', 'cancelled'])
                ->default('draft')->index();

            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('completed_at')->nullable();

            $table->tinyInteger('status')->default(1)->comment('1 = Active, 0 = Inactive');
            $table->tinyInteger('is_deleted')->default(0)->comment('0 = Not Deleted, 1 = Deleted');
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->timestamps();

            $table->index(['status', 'is_deleted']);
            $table->foreign('requester_id')->references('id')->on('users')->cascadeOnDelete();
            $table->foreign('approval_type_id')->references('id')->on('approval_types')->cascadeOnDelete();
            $table->foreign('workflow_id')->references('id')->on('workflows')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('requests');
    }
};
