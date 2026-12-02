<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('prescription_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('prescription_id')->constrained('prescriptions')->cascadeOnDelete();
            $table->foreignId('drug_id')->constrained('drugs')->cascadeOnDelete();
            $table->unsignedInteger('quantity')->default(1);
            $table->string('instructions')->nullable();
            $table->boolean('is_available')->nullable();
            $table->foreignId('suggested_alternative_drug_id')->nullable()->constrained('drugs')->nullOnDelete();
            $table->text('pharmacist_note')->nullable();
            $table->boolean('patient_accepted_alternative')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('prescription_items');
    }
};
