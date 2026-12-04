<?php

use App\Http\Controllers\Api\AdminGateController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BranchController;
use App\Http\Controllers\Api\EmployeeController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\StoreController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/google', [AuthController::class, 'googleAuth']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::post('/verify-admin', [AdminGateController::class, 'verify']);
        Route::post('/lock-admin', [AdminGateController::class, 'lock']);
    });
});

Route::middleware('auth:sanctum')->group(function () {
    // بيانات وإعدادات المتجر (أثناء التجهيز الأولي أو العرض)
    Route::get('/store', [StoreController::class, 'show']);
    Route::post('/store/business-type', [StoreController::class, 'selectBusiness']);
    Route::post('/store/settings', [StoreController::class, 'updateSettings']);

    // مسارات شاشة الكاشير (متاحة للمدير والموظف حسب صلاحية الفرع)
    Route::get('/branches', [BranchController::class, 'index']);
    Route::get('/products', [ProductController::class, 'index']);
    Route::get('/orders', [OrderController::class, 'index']);
    Route::post('/orders', [OrderController::class, 'store']);
    Route::get('/orders/{order}', [OrderController::class, 'show']);
    Route::post('/orders/{order}/recall', [OrderController::class, 'recall']);

    // مسارات لوحة الإدارة المحمية ببوابة تحقق المدير (X-Admin-Token)
    Route::middleware('admin.gate')->prefix('admin')->group(function () {
        Route::post('/pin', [AdminGateController::class, 'updatePin']);
        Route::put('/credentials', [AdminGateController::class, 'updateCredentials']);
        // إدارة الفروع
        Route::post('/branches', [BranchController::class, 'store']);
        Route::put('/branches/{branch}', [BranchController::class, 'update']);
        Route::delete('/branches/{branch}', [BranchController::class, 'destroy']);

        // إدارة المنتجات والمخزون
        Route::post('/products', [ProductController::class, 'store']);
        Route::put('/products/{product}', [ProductController::class, 'update']);
        Route::post('/products/{product}/stock', [ProductController::class, 'adjustStock']);
        Route::delete('/products/{product}', [ProductController::class, 'destroy']);

        // إلغاء/استرجاع الفواتير المكتملة
        Route::post('/orders/{order}/cancel', [OrderController::class, 'cancel']);

        // إدارة موظفي الكاشير
        Route::apiResource('employees', EmployeeController::class)->except(['show']);
    });
});