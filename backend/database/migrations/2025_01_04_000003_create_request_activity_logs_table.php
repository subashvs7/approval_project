<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Append-only timeline / audit trail for a request.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('request_activity_logs', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('request_id')->index();
            $table->unsignedBigInteger('user_id')->nullable()->comment('Actor');
            $table->string('action', 40)->comment('created/submitted/approved/rejected/returned/forwarded/delegated/cancelled/cloned/updated');
            $table->unsignedInteger('step_order')->nullable();
            $table->string('from_status', 20)->nullable();
            $table->string('to_status', 20)->nullable();
            $table->text('remarks')->nullable();
            $table->timestamps();

            $table->index(['request_id', 'created_at']);
            $table->foreign('request_id')->references('id')->on('requests')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('request_activity_logs');
    }
};
