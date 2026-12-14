<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('health_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('family_id')->constrained('families')->cascadeOnDelete();
            $table->foreignId('member_id')->constrained('family_members')->cascadeOnDelete();
            $table->date('log_date');
            $table->decimal('weight_kg', 5, 2)->nullable();
            $table->decimal('height_cm', 5, 2)->nullable();
            $table->decimal('bmi', 5, 2)->nullable();
            $table->string('blood_pressure', 20)->nullable();
            $table->decimal('body_temp', 4, 1)->nullable();
            $table->enum('condition_type', ['routine_check', 'sick', 'checkup'])->default('routine_check');
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['family_id', 'member_id', 'log_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('health_logs');
    }
};
