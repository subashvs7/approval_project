<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('workflows', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('approval_type_id')->index();
            $table->string('name', 150);
            $table->string('description')->nullable();

            // Amount-based conditions (used when the approval type requires an amount).
            // A request is routed to the workflow whose [min,max] range contains its amount.
            $table->decimal('min_amount', 15, 2)->nullable();
            $table->decimal('max_amount', 15, 2)->nullable();

            $table->boolean('is_default')->default(false)
                ->comment('Fallback workflow when no amount condition matches');

            $table->tinyInteger('status')->default(1)->comment('1 = Active, 0 = Inactive');
            $table->tinyInteger('is_deleted')->default(0)->comment('0 = Not Deleted, 1 = Deleted');
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->timestamps();

            $table->index(['status', 'is_deleted']);
            $table->foreign('approval_type_id')->references('id')->on('approval_types')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('workflows');
    }
};
