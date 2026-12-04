<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\BranchProductStock;
use App\Services\StoreStarterService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BranchController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $requestedStoreId = $request->header('X-Store-Id') ? (int) $request->header('X-Store-Id') : null;
        $store = $user->resolveStore($requestedStoreId);

        if (! $store) {
            return response()->json(['branches' => []]);
        }

        StoreStarterService::initializeStoreData($store);

        $query = $store->branches()->orderByDesc('is_main')->orderBy('id');

        if (! $user->isOwner() && ! $user->can_switch_branches && $user->branch_id) {
            $query->where('id', $user->branch_id);
        }

        return response()->json([
            'branches' => $query->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $requestedStoreId = $request->header('X-Store-Id') ? (int) $request->header('X-Store-Id') : null;
        $store = $request->user()->resolveStore($requestedStoreId);
        abort_unless($store, 404, 'المتجر غير موجود.');

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:255'],
        ]);

        $branch = $store->branches()->create([
            ...$validated,
            'is_main' => $store->branches()->count() === 0,
            'is_active' => true,
        ]);

        $store->update(['branches_count' => $store->branches()->count()]);

        // إنشاء سجلات مخزون مبدئية (0) لكل منتجات المتجر في الفرع الجديد
        $productIds = $store->products()->pluck('id');
        foreach ($productIds as $productId) {
            BranchProductStock::firstOrCreate(
                ['branch_id' => $branch->id, 'product_id' => $productId],
                ['quantity' => 0, 'low_stock_threshold' => 5]
            );
        }

        return response()->json([
            'message' => 'تمت إضافة الفرع بنجاح.',
            'branch' => $branch,
        ], 201);
    }

    public function update(Request $request, Branch $branch): JsonResponse
    {
        $requestedStoreId = $request->header('X-Store-Id') ? (int) $request->header('X-Store-Id') : null;
        $store = $request->user()->resolveStore($requestedStoreId);
        abort_unless($store && (int) $branch->store_id === (int) $store->id, 403);

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:255'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $branch->update($validated);

        return response()->json([
            'message' => 'تم تحديث بيانات الفرع.',
            'branch' => $branch->fresh(),
        ]);
    }

    public function destroy(Request $request, Branch $branch): JsonResponse
    {
        $requestedStoreId = $request->header('X-Store-Id') ? (int) $request->header('X-Store-Id') : null;
        $store = $request->user()->resolveStore($requestedStoreId);
        abort_unless($store && (int) $branch->store_id === (int) $store->id, 403);

        if ($store->branches()->count() <= 1) {
            return response()->json(['message' => 'لا يمكن حذف الفرع الوحيد للمتجر.'], 422);
        }

        $branch->delete();
        $store->update(['branches_count' => $store->branches()->count()]);

        return response()->json(['message' => 'تم حذف الفرع بنجاح.']);
    }
}