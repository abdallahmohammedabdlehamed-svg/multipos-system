<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('username', 60)->nullable()->unique()->after('name');
            $table->string('role', 20)->default('owner')->index()->after('password'); // owner أو cashier
            $table->foreignId('store_id')->nullable()->after('role')->constrained()->nullOnDelete();
            $table->foreignId('branch_id')->nullable()->after('store_id')->constrained()->nullOnDelete();
            $table->string('admin_pin')->nullable()->after('branch_id');
            $table->boolean('can_switch_branches')->default(false)->after('admin_pin');
            $table->boolean('is_active')->default(true)->after('can_switch_branches');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('branch_id');
            $table->dropConstrainedForeignId('store_id');
            $table->dropColumn([
                'username',
                'role',
                'admin_pin',
                'can_switch_branches',
                'is_active',
            ]);
        });
    }
};