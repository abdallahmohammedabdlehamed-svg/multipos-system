<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stores', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('business_type', 50); // supermarket, clothing, electronics, cafe, custom
            $table->string('business_label', 100); // الاسم المعروض للنشاط
            $table->string('name')->nullable(); // اسم المتجر (يُملأ في الخطوة 3)
            $table->string('phone', 30)->nullable();
            $table->string('address')->nullable();
            $table->string('currency', 10)->default('EGP');
            $table->decimal('tax_rate', 5, 2)->default(0);
            $table->text('receipt_footer')->nullable();
            $table->unsignedTinyInteger('onboarding_step')->default(3); // 3 = إعدادات المتجر، 4 = مكتمل
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stores');
    }
};