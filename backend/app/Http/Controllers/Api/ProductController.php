<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\BranchProductStock;
use App\Models\Product;
use App\Services\StoreStarterService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ProductController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $requestedStoreId = $request->header('X-Store-Id') ? (int) $request->header('X-Store-Id') : null;
        $store = $user->resolveStore($requestedStoreId);

        if (! $store) {
            return response()->json(['products' => [], 'categories' => []]);
        }

        StoreStarterService::initializeStoreData($store);

        $requestedBranchId = $request->integer('branch_id');
        if ($requestedBranchId) {
            abort_unless(
                $user->canAccessBranch($store, $requestedBranchId),
                403,
                'غير مصرح لك بالوصول إلى مخزون هذا الفرع.'
            );
            $branchId = $requestedBranchId;
        } else {
            $branchId = (! $user->isOwner() && ! $user->can_switch_branches && $user->branch_id)
                ? (int) $user->branch_id
                : (int) $store->branches()->value('id');
        }

        $filter = $request->string('filter')->toString();
        $search = trim($request->string('search')->toString());

        $query = $store->products()
            ->where('is_active', true)
            ->with(['stocks' => fn ($q) => $q->where('branch_id', $branchId)]);

        if ($filter === 'featured') {
            $query->where('is_featured', true);
        } elseif ($filter === 'offers') {
            $query->where('has_offer', true);
        } elseif ($filter && $filter !== 'all') {
            $query->where('category', $filter);
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('barcode', 'like', "%{$search}%")
                    ->orWhere('category', 'like', "%{$search}%");
            });
        }

        $products = $query->orderBy('id')->get()->map(function (Product $product) {
            $stockRow = $product->stocks->first();
            return [
                'id' => $product->id,
                'name' => $product->name,
                'barcode' => $product->barcode,
                'category' => $product->category,
                'price' => $product->price,
                'wholesale_price' => $product->wholesale_price ?? round($product->price * 0.85, 2),
                'cost_price' => $product->cost_price,
                'unit' => $product->unit,
                'weighted' => $product->is_weighted,
                'featured' => $product->is_featured,
                'offer' => $product->has_offer,
                'warranty' => $product->warranty_period,
                'prepArea' => $product->prep_area,
                'attributes' => $product->attributes,
                'stock' => $stockRow ? $stockRow->quantity : 0,
                'low_stock_threshold' => $stockRow ? $stockRow->low_stock_threshold : 5,
            ];
        });

        $categories = $store->products()
            ->where('is_active', true)
            ->distinct()
            ->pluck('category')
            ->filter()
            ->values();

        return response()->json([
            'branch_id' => $branchId,
            'products' => $products,
            'categories' => $categories,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $requestedStoreId = $request->header('X-Store-Id') ? (int) $request->header('X-Store-Id') : null;
        $store = $request->user()->resolveStore($requestedStoreId);
        abort_unless($store, 404, 'المتجر غير موجود.');

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'barcode' => [
                'nullable',
                'string',
                'max:100',
                Rule::unique('products', 'barcode')->where('store_id', $store->id),
            ],
            'category' => ['nullable', 'string', 'max:100'],
            'price' => ['required', 'numeric', 'min:0'],
            'wholesale_price' => ['nullable', 'numeric', 'min:0'],
            'cost_price' => ['nullable', 'numeric', 'min:0'],
            'unit' => ['nullable', 'string', 'max:30'],
            'is_weighted' => ['sometimes', 'boolean'],
            'is_featured' => ['sometimes', 'boolean'],
            'has_offer' => ['sometimes', 'boolean'],
            'warranty_period' => ['nullable', 'string', 'max:50'],
            'prep_area' => ['nullable', 'string', 'max:50'],
            'attributes' => ['nullable', 'array'],
            'branch_id' => ['nullable', 'integer'],
            'initial_stock' => ['nullable', 'numeric', 'min:0'],
            'low_stock_threshold' => ['nullable', 'numeric', 'min:0'],
        ]);

        $normalizedAttributes = $this->normalizeAttributes($validated['attributes'] ?? null);

        $product = DB::transaction(function () use ($store, $validated, $normalizedAttributes) {
            $product = $store->products()->create([
                'name' => $validated['name'],
                'barcode' => $validated['barcode'] ?? null,
                'category' => $validated['category'] ?? 'عام',
                'price' => $validated['price'],
                'wholesale_price' => $validated['wholesale_price'] ?? round($validated['price'] * 0.85, 2),
                'cost_price' => $validated['cost_price'] ?? null,
                'unit' => $validated['unit'] ?? 'قطعة',
                'is_weighted' => $validated['is_weighted'] ?? false,
                'is_featured' => $validated['is_featured'] ?? false,
                'has_offer' => $validated['has_offer'] ?? false,
                'warranty_period' => $validated['warranty_period'] ?? null,
                'prep_area' => $validated['prep_area'] ?? null,
                'attributes' => $normalizedAttributes,
            ]);

            $targetBranchId = $validated['branch_id'] ?? $store->branches()->value('id');
            $initialStock = (float) ($validated['initial_stock'] ?? 0);
            $threshold = (float) ($validated['low_stock_threshold'] ?? 5);

            foreach ($store->branches as $branch) {
                BranchProductStock::create([
                    'branch_id' => $branch->id,
                    'product_id' => $product->id,
                    'quantity' => $branch->id === $targetBranchId ? $initialStock : 0,
                    'low_stock_threshold' => $threshold,
                ]);
            }

            return $product;
        });

        return response()->json([
            'message' => 'تمت إضافة المنتج بنجاح.',
            'product' => $product->load('stocks'),
        ], 201);
    }

    public function update(Request $request, Product $product): JsonResponse
    {
        $requestedStoreId = $request->header('X-Store-Id') ? (int) $request->header('X-Store-Id') : null;
        $store = $request->user()->resolveStore($requestedStoreId);
        abort_unless($store && (int) $product->store_id === (int) $store->id, 403);

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'barcode' => [
                'nullable',
                'string',
                'max:100',
                Rule::unique('products', 'barcode')
                    ->where('store_id', $store->id)
                    ->ignore($product->id),
            ],
            'category' => ['nullable', 'string', 'max:100'],
            'price' => ['sometimes', 'numeric', 'min:0'],
            'wholesale_price' => ['nullable', 'numeric', 'min:0'],
            'cost_price' => ['nullable', 'numeric', 'min:0'],
            'unit' => ['nullable', 'string', 'max:30'],
            'is_weighted' => ['sometimes', 'boolean'],
            'is_featured' => ['sometimes', 'boolean'],
            'has_offer' => ['sometimes', 'boolean'],
            'warranty_period' => ['nullable', 'string', 'max:50'],
            'prep_area' => ['nullable', 'string', 'max:50'],
            'attributes' => ['nullable', 'array'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        if (array_key_exists('attributes', $validated)) {
            $validated['attributes'] = $this->normalizeAttributes($validated['attributes']);
        }

        $product->update($validated);

        return response()->json([
            'message' => 'تم تحديث المنتج بنجاح.',
            'product' => $product->fresh(),
        ]);
    }

    public function adjustStock(Request $request, Product $product): JsonResponse
    {
        $requestedStoreId = $request->header('X-Store-Id') ? (int) $request->header('X-Store-Id') : null;
        $store = $request->user()->resolveStore($requestedStoreId);
        abort_unless($store && (int) $product->store_id === (int) $store->id, 403);

        $validated = $request->validate([
            'branch_id' => ['required', 'integer'],
            'mode' => ['required', 'in:set,add,subtract'],
            'quantity' => ['required', 'numeric', 'min:0'],
            'low_stock_threshold' => ['nullable', 'numeric', 'min:0'],
        ]);

        $branch = Branch::where('id', $validated['branch_id'])
            ->where('store_id', $store->id)
            ->firstOrFail();

        $stock = BranchProductStock::firstOrCreate(
            ['branch_id' => $branch->id, 'product_id' => $product->id],
            ['quantity' => 0, 'low_stock_threshold' => 5]
        );

        $qty = (float) $validated['quantity'];
        $newQty = match ($validated['mode']) {
            'set' => $qty,
            'add' => $stock->quantity + $qty,
            'subtract' => max(0, $stock->quantity - $qty),
        };

        $stock->update([
            'quantity' => round($newQty, 2),
            'low_stock_threshold' => $validated['low_stock_threshold'] ?? $stock->low_stock_threshold,
        ]);

        return response()->json([
            'message' => 'تم تحديث رصيد المخزون.',
            'stock' => $stock->fresh(),
        ]);
    }

    public function destroy(Request $request, Product $product): JsonResponse
    {
        $requestedStoreId = $request->header('X-Store-Id') ? (int) $request->header('X-Store-Id') : null;
        $store = $request->user()->resolveStore($requestedStoreId);
        abort_unless($store && (int) $product->store_id === (int) $store->id, 403);

        $product->update(['is_active' => false]);

        return response()->json(['message' => 'تم حذف المنتج بنجاح.']);
    }

    private function normalizeAttributes(?array $raw): ?array
    {
        if (! $raw) {
            return null;
        }

        $sizes = collect($raw['sizes'] ?? [])
            ->map(fn ($v) => trim((string) $v))
            ->filter()
            ->unique()
            ->values()
            ->all();

        $colors = collect($raw['colors'] ?? [])
            ->map(fn ($v) => trim((string) $v))
            ->filter()
            ->unique()
            ->values()
            ->all();

        $hasVariants = (bool) ($raw['has_variants'] ?? (! empty($sizes) || ! empty($colors)));

        if (! $hasVariants && empty($sizes) && empty($colors)) {
            return null;
        }

        return [
            'has_variants' => $hasVariants,
            'sizes' => $sizes,
            'colors' => $colors,
        ];
    }
}