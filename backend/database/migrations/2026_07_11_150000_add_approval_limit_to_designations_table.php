<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Max amount a user holding this designation may approve on their own.
     * Null = unlimited approval authority (e.g. top-level designations).
     */
    public function up(): void
    {
        Schema::table('designations', function (Blueprint $table) {
            $table->decimal('approval_limit', 15, 2)->nullable()->after('level')
                ->comment('Max amount this designation can approve; null = unlimited');
        });
    }

    public function down(): void
    {
        Schema::table('designations', function (Blueprint $table) {
            $table->dropColumn('approval_limit');
        });
    }
};
