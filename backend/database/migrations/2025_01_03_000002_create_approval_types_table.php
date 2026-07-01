<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('approval_types', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('approval_category_id')->nullable()->index();
            $table->string('name', 120);
            $table->string('code', 50)->unique();
            $table->string('description')->nullable();
            $table->boolean('requires_amount')->default(false)
                ->comment('When true, requests of this type carry an amount used for workflow conditions');
            $table->string('icon', 60)->nullable();

            $table->tinyInteger('status')->default(1)->comment('1 = Active, 0 = Inactive');
            $table->tinyInteger('is_deleted')->default(0)->comment('0 = Not Deleted, 1 = Deleted');
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->timestamps();

            $table->index(['status', 'is_deleted']);
            $table->foreign('approval_category_id')->references('id')->on('approval_categories')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('approval_types');
    }
};
