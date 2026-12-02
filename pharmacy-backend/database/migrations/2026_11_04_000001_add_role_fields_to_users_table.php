<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('medical_council_code', 50)->nullable()->after('national_id');
            $table->string('medical_center_name', 255)->nullable()->after('medical_council_code');
            $table->string('insurance_type', 50)->nullable()->after('medical_center_name');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['medical_council_code', 'medical_center_name', 'insurance_type']);
        });
    }
};
