<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('drug_interactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('drug_id')->constrained('drugs')->cascadeOnDelete();
            $table->foreignId('interacts_with_drug_id')->constrained('drugs')->cascadeOnDelete();
            $table->string('severity')->default('moderate'); // high, moderate, low
            $table->text('warning_message_fa');
            $table->timestamps();

            $table->unique(['drug_id', 'interacts_with_drug_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('drug_interactions');
    }
};
