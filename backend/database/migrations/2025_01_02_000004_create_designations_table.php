<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('designations', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('company_id')->nullable()->index();
            $table->unsignedBigInteger('department_id')->nullable()->index();
            $table->string('name', 150);
            $table->string('code', 50);
            $table->unsignedInteger('level')->default(1)
                ->comment('Seniority level; lower number = more senior (used for hierarchy/ordering)');
            $table->string('description')->nullable();

            $table->tinyInteger('status')->default(1)->comment('1 = Active, 0 = Inactive');
            $table->tinyInteger('is_deleted')->default(0)->comment('0 = Not Deleted, 1 = Deleted');
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->timestamps();

            $table->unique(['company_id', 'code']);
            $table->index(['status', 'is_deleted']);
            $table->foreign('company_id')->references('id')->on('companies')->cascadeOnDelete();
            $table->foreign('department_id')->references('id')->on('departments')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('designations');
    }
};
