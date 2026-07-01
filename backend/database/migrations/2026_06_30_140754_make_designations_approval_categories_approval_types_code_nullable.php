<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('designations', function (Blueprint $table) {
            $table->string('code', 50)->nullable()->change();
        });

        Schema::table('approval_categories', function (Blueprint $table) {
            $table->string('code', 50)->nullable()->change();
        });

        Schema::table('approval_types', function (Blueprint $table) {
            $table->string('code', 50)->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('designations', function (Blueprint $table) {
            $table->string('code', 50)->nullable(false)->change();
        });

        Schema::table('approval_categories', function (Blueprint $table) {
            $table->string('code', 50)->nullable(false)->change();
        });

        Schema::table('approval_types', function (Blueprint $table) {
            $table->string('code', 50)->nullable(false)->change();
        });
    }
};
