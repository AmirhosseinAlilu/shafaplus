<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('prescriptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->constrained('users')->cascadeOnDelete();
            $table->string('national_id', 10);
            $table->string('insurance_type')->default('none');
            $table->string('tracking_code')->unique();
            $table->string('status')->default('pending_review')->index();
            $table->string('image_url')->nullable();
            $table->text('notes')->nullable();
            $table->foreignId('reviewed_by_pharmacist_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('prescriptions');
    }
};
