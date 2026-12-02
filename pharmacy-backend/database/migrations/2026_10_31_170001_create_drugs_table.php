<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('drugs', function (Blueprint $table) {
            $table->id();
            $table->string('name_fa');
            $table->string('name_en');
            $table->string('generic_name');
            $table->string('category')->index();
            $table->text('description_fa')->nullable();
            $table->unsignedBigInteger('price'); // Stored in minor units (USD cents)
            $table->unsignedInteger('stock')->default(0);
            $table->boolean('is_otc')->default(true)->index();
            $table->string('dosage_form')->default('Tablet');
            $table->string('image_url')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('drugs');
    }
};
