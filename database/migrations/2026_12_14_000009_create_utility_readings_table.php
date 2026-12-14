<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('utility_readings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('family_id')->constrained('families')->cascadeOnDelete();
            $table->foreignId('recorded_by')->constrained('users')->cascadeOnDelete();
            $table->enum('utility_type', ['electricity', 'water']);
            $table->string('meter_name');
            $table->enum('reading_type', ['postpaid', 'prepaid'])->default('postpaid');
            $table->boolean('is_topup')->default(false);
            $table->decimal('reading_value', 12, 2);
            $table->decimal('usage_diff', 12, 2)->default(0);
            $table->decimal('rate_per_unit', 10, 2)->nullable();
            $table->decimal('estimated_cost', 15, 2)->nullable();
            $table->date('reading_date');
            $table->string('photo_path')->nullable();
            $table->text('note')->nullable();
            $table->timestamps();

            $table->index(['family_id', 'utility_type', 'reading_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('utility_readings');
    }
};
