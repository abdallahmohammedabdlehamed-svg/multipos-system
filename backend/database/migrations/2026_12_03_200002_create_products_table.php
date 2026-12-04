<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('store_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('barcode', 100)->nullable()->index();
            $table->string('category', 100)->default('عام')->index();
            $table->decimal('price', 10, 2);
            $table->decimal('wholesale_price', 10, 2)->nullable();
            $table->decimal('cost_price', 10, 2)->nullable();
            $table->string('unit', 30)->default('قطعة'); // قطعة، كيلو، علبة...
            $table->boolean('is_weighted')->default(false); // للأصناف الوزنية
            $table->boolean('is_featured')->default(false); // الأكثر مبيعاً
            $table->boolean('has_offer')->default(false);   // العروض
            $table->string('warranty_period', 50)->nullable(); // للإلكترونيات
            $table->string('prep_area', 50)->nullable();       // البار أو المطبخ للكافيه
            $table->json('attributes')->nullable(); // المقاسات والألوان المتاحة
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['store_id', 'barcode']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};