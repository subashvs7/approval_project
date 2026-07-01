<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * DB-driven notification templates. Subject/body support {{placeholders}}
     * such as {{request_number}}, {{title}}, {{requester}}, {{step_name}}.
     */
    public function up(): void
    {
        Schema::create('notification_templates', function (Blueprint $table) {
            $table->id();
            $table->string('code', 80)->unique();
            $table->string('name', 150);
            $table->enum('channel', ['in_app', 'email', 'both'])->default('both');
            $table->string('subject', 255);
            $table->text('body');

            $table->tinyInteger('status')->default(1);
            $table->tinyInteger('is_deleted')->default(0);
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->timestamps();

            $table->index(['status', 'is_deleted']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notification_templates');
    }
};
