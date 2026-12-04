<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Store;
use App\Services\StoreStarterService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class StoreController extends Controller
{
    /**
     * جلب بيانات المتجر النشط (للمدير أو الكاشير) عند فتح الصفحة أو عمل Refresh
     */
    public function show(Request $request)
    {
        $user = $request->user();
        $requestedStoreId = $request->header('X-Store-Id') ? (int) $request->header('X-Store-Id') : null;
        $store = $user->resolveStore($requestedStoreId);

        $stores = $user->isOwner()
            ? $user->ownedStores()->get()
            : ($store ? collect([$store]) : collect());

        return response()->json([
            'status' => true,
            'store' => $store,
            'stores' => $stores,
            'permissions' => $user->permissionsPayload(),
        ]);
    }

    /**
     * الخطوة 2: حفظ نوع النشاط التجاري المختار (أو النشاط المخصص custom)
     */
    public function selectBusiness(Request $request)
    {
        $user = $request->user();
        abort_unless($user->isOwner(), 403, 'غير مصرح بتعديل نوع النشاط التجاري.');

        $validated = $request->validate([
            'business_type' => [
                'required',
                'string',
                Rule::in(['supermarket', 'clothing', 'electronics', 'cafe', 'custom']),
            ],
            'business_label' => ['required', 'string', 'max:100'],
        ], [
            'business_type.required' => 'يرجى اختيار نوع النشاط التجاري.',
            'business_type.in' => 'نوع النشاط المختار غير مدعوم.',
            'business_label.required' => 'اسم النشاط التجاري مطلوب.',
        ]);

        $requestedStoreId = $request->header('X-Store-Id') ? (int) $request->header('X-Store-Id') : null;
        $store = $user->resolveStore($requestedStoreId) ?? Store::firstOrNew(['user_id' => $user->id]);

        $store->business_type = $validated['business_type'];
        $store->business_label = trim($validated['business_label']);

        if (! $store->exists || (int) $store->onboarding_step < 3) {
            $store->onboarding_step = 3;
        }

        $store->save();

        return response()->json([
            'status' => true,
            'message' => 'تم حفظ نوع النشاط التجاري بنجاح.',
            'store' => $store,
        ]);
    }

    /**
     * الخطوة 3: حفظ إعدادات المتجر الأساسية وتهيئة الفروع والمنتجات الافتراضية
     */
    public function updateSettings(Request $request, StoreStarterService $starterService)
    {
        $user = $request->user();
        abort_unless($user->isOwner(), 403, 'غير مصرح بتعديل إعدادات النشاط التجاري.');

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'currency' => ['required', 'string', 'max:10'],
            'tax_rate' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'branches_count' => ['nullable', 'integer', 'min:1', 'max:500'],
            'settings' => ['nullable', 'array'],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:255'],
            'receipt_footer' => ['nullable', 'string', 'max:500'],
        ], [
            'name.required' => 'اسم المحل أو النشاط التجاري مطلوب.',
            'currency.required' => 'يرجى تحديد العملة الأساسية.',
        ]);

        $requestedStoreId = $request->header('X-Store-Id') ? (int) $request->header('X-Store-Id') : null;
        $store = $user->resolveStore($requestedStoreId) ?? Store::firstOrNew(['user_id' => $user->id]);

        if (! $store->business_type) {
            $store->business_type = 'clothing';
            $store->business_label = 'ملابس وأزياء';
        }

        $mergedSettings = array_merge(
            is_array($store->settings) ? $store->settings : [],
            $validated['settings'] ?? []
        );

        $store->fill([
            'name' => trim($validated['name']),
            'currency' => $validated['currency'],
            'tax_rate' => $validated['tax_rate'] ?? 14,
            'branches_count' => $validated['branches_count'] ?? 1,
            'settings' => $mergedSettings,
            'phone' => $validated['phone'] ?? $store->phone,
            'address' => $validated['address'] ?? $store->address,
            'receipt_footer' => $validated['receipt_footer'] ?? $store->receipt_footer,
            'onboarding_step' => 4,
        ]);

        $store->save();

        // إنشاء الفروع والمنتجات المبدئية تلقائياً حسب نوع النشاط وعدد الفروع
        $starterService->initializeStoreData($store);

        return response()->json([
            'status' => true,
            'message' => 'تم حفظ إعدادات النشاط وتجهيز الفروع والمنتجات بنجاح.',
            'store' => $store->fresh(),
            'branches' => $store->branches()->get(),
        ]);
    }
}