<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\BranchProductStock;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $requestedStoreId = $request->header('X-Store-Id') ? (int) $request->header('X-Store-Id') : null;
        $store = $user->resolveStore($requestedStoreId);

        if (! $store) {
            return response()->json(['orders' => []]);
        }

        $query = $store->orders()
            ->with(['items', 'payments', 'branch:id,name', 'cashier:id,name'])
            ->latest();

        if (! $user->isOwner() && ! $user->can_switch_branches && $user->branch_id) {
            if ($request->filled('branch_id')) {
                abort_unless(
                    $user->canAccessBranch($store, $request->integer('branch_id')),
                    403,
                    'غير مصرح لك بعرض فواتير فرع آخر.'
                );
            }
            $query->where('branch_id', $user->branch_id);
        } elseif ($request->filled('branch_id')) {
            $requestedBranchId = $request->integer('branch_id');
            abort_unless($user->canAccessBranch($store, $requestedBranchId), 403);
            $query->where('branch_id', $requestedBranchId);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }

        return response()->json([
            'orders' => $query->paginate(20),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        $requestedStoreId = $request->header('X-Store-Id') ? (int) $request->header('X-Store-Id') : null;
        $store = $user->resolveStore($requestedStoreId);
        abort_unless($store, 404, 'المتجر غير موجود.');

        $validated = $request->validate([
            'branch_id' => ['required', 'integer'],
            'status' => ['nullable', 'in:completed,held'],
            'order_type' => ['nullable', 'string', 'max:30'],
            'table_number' => ['nullable', 'string', 'max:30'],
            'kitchen_note' => ['nullable', 'string', 'max:500'],
            'discount_amount' => ['nullable', 'numeric', 'min:0'],
            'payment_method' => ['required_if:status,completed', 'in:cash,card,wallet,split'],
            'paid_amount' => ['nullable', 'numeric', 'min:0'],
            'payments' => ['nullable', 'array'],
            'payments.*.method' => ['required_with:payments', 'in:cash,card,wallet'],
            'payments.*.amount' => ['required_with:payments', 'numeric', 'min:0'],
            'payments.*.reference' => ['nullable', 'string', 'max:100'],
            'allow_negative_stock' => ['sometimes', 'boolean'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'integer'],
            'items.*.quantity' => ['required', 'numeric', 'gt:0'],
            'items.*.unit_price' => ['required', 'numeric', 'min:0'],
            'items.*.meta' => ['nullable', 'array'],
        ]);

        abort_unless(
            $user->canAccessBranch($store, (int) $validated['branch_id']),
            403,
            'غير مصرح لك بتسجيل فواتير على هذا الفرع.'
        );

        $branch = Branch::where('id', $validated['branch_id'])
            ->where('store_id', $store->id)
            ->firstOrFail();

        $status = $validated['status'] ?? 'completed';
        $storeSettings = is_array($store->settings) ? $store->settings : [];
        $allowNegative = (bool) ($storeSettings['allow_negative_stock'] ?? false);

        $order = DB::transaction(function () use ($user, $store, $branch, $validated, $status, $allowNegative) {
            $subtotal = 0;
            $preparedItems = [];

            foreach ($validated['items'] as $row) {
                $product = Product::where('id', $row['product_id'])
                    ->where('store_id', $store->id)
                    ->firstOrFail();

                $qty = round((float) $row['quantity'], 2);
                $unitPrice = round((float) $row['unit_price'], 2);
                $lineTotal = round($qty * $unitPrice, 2);
                $subtotal += $lineTotal;

                if ($status === 'completed') {
                    $stock = BranchProductStock::where('branch_id', $branch->id)
                        ->where('product_id', $product->id)
                        ->lockForUpdate()
                        ->first();

                    $available = $stock ? (float) $stock->quantity : 0;

                    if (! $allowNegative && $qty > $available) {
                        throw ValidationException::withMessages([
                            'items' => ["الكمية المتاحة في {$branch->name} من \"{$product->name}\" هي ({$available}) فقط."],
                        ]);
                    }

                    if ($stock) {
                        $stock->update(['quantity' => round($available - $qty, 2)]);
                    }
                }

                $preparedItems[] = [
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'unit_price' => $unitPrice,
                    'quantity' => $qty,
                    'line_total' => $lineTotal,
                    'meta' => $row['meta'] ?? null,
                ];
            }

            $discount = min($subtotal, round((float) ($validated['discount_amount'] ?? 0), 2));
            $taxable = max(0, $subtotal - $discount);
            $taxRate = (float) ($store->tax_rate ?? 0);
            $taxAmount = round(($taxable * $taxRate) / 100, 2);
            $total = round($taxable + $taxAmount, 2);

            $paymentMethod = $validated['payment_method'] ?? 'cash';
            $paidAmount = round((float) ($validated['paid_amount'] ?? $total), 2);
            $changeDue = $paymentMethod === 'cash' ? max(0, round($paidAmount - $total, 2)) : 0;

            $order = Order::create([
                'store_id' => $store->id,
                'branch_id' => $branch->id,
                'user_id' => $user->id,
                'invoice_number' => $this->generateInvoiceNumber($store->id),
                'status' => $status,
                'order_type' => $validated['order_type'] ?? 'retail',
                'table_number' => $validated['table_number'] ?? null,
                'kitchen_note' => $validated['kitchen_note'] ?? null,
                'subtotal' => round($subtotal, 2),
                'discount_amount' => $discount,
                'tax_rate' => $taxRate,
                'tax_amount' => $taxAmount,
                'total' => $total,
                'payment_method' => $paymentMethod,
                'paid_amount' => $status === 'completed' ? $paidAmount : 0,
                'change_due' => $status === 'completed' ? $changeDue : 0,
                'completed_at' => $status === 'completed' ? now() : null,
            ]);

            $order->items()->createMany($preparedItems);

            if ($status === 'completed') {
                if (! empty($validated['payments'])) {
                    $order->payments()->createMany($validated['payments']);
                } else {
                    $order->payments()->create([
                        'method' => $paymentMethod === 'split' ? 'cash' : $paymentMethod,
                        'amount' => $total,
                    ]);
                }
            }

            return $order->load(['items', 'payments', 'branch:id,name']);
        });

        return response()->json([
            'message' => $status === 'held' ? 'تم تعليق الفاتورة كمسودة.' : 'تمت عملية البيع بنجاح.',
            'order' => $order,
        ], 201);
    }

    public function show(Request $request, Order $order): JsonResponse
    {
        $user = $request->user();
        $requestedStoreId = $request->header('X-Store-Id') ? (int) $request->header('X-Store-Id') : null;
        $store = $user->resolveStore($requestedStoreId);

        abort_unless(
            $store && (int) $order->store_id === (int) $store->id && $user->canAccessBranch($store, (int) $order->branch_id),
            403
        );

        return response()->json([
            'order' => $order->load(['items', 'payments', 'branch:id,name', 'cashier:id,name']),
        ]);
    }

    // استرجاع فاتورة معلقة إلى السلة وحذف المسودة
    public function recall(Request $request, Order $order): JsonResponse
    {
        $user = $request->user();
        $requestedStoreId = $request->header('X-Store-Id') ? (int) $request->header('X-Store-Id') : null;
        $store = $user->resolveStore($requestedStoreId);

        abort_unless(
            $store && (int) $order->store_id === (int) $store->id && $user->canAccessBranch($store, (int) $order->branch_id),
            403
        );

        if ($order->status !== 'held') {
            return response()->json(['message' => 'هذه الفاتورة ليست معلقة.'], 422);
        }

        $data = $order->load('items')->toArray();
        $order->delete();

        return response()->json([
            'message' => 'تم استرجاع الفاتورة المعلقة.',
            'order' => $data,
        ]);
    }

    // إلغاء أو استرجاع فاتورة مكتملة وإعادة الكميات للمخزون
    public function cancel(Request $request, Order $order): JsonResponse
    {
        $requestedStoreId = $request->header('X-Store-Id') ? (int) $request->header('X-Store-Id') : null;
        $store = $request->user()->resolveStore($requestedStoreId);
        abort_unless($store && (int) $order->store_id === (int) $store->id, 403);

        if ($order->status !== 'completed') {
            return response()->json(['message' => 'لا يمكن إلغاء هذه الفاتورة في حالتها الحالية.'], 422);
        }

        DB::transaction(function () use ($order) {
            foreach ($order->items as $item) {
                if (! $item->product_id) {
                    continue;
                }

                $stock = BranchProductStock::where('branch_id', $order->branch_id)
                    ->where('product_id', $item->product_id)
                    ->lockForUpdate()
                    ->first();

                if ($stock) {
                    $stock->update([
                        'quantity' => round($stock->quantity + $item->quantity, 2),
                    ]);
                }
            }

            $order->update(['status' => 'refunded']);
        });

        return response()->json([
            'message' => 'تم استرجاع الفاتورة وإعادة الأصناف إلى مخزون الفرع.',
            'order' => $order->fresh(['items', 'payments']),
        ]);
    }

    private function generateInvoiceNumber(int $storeId): string
    {
        $datePrefix = now()->format('Ymd');
        $countToday = Order::where('store_id', $storeId)
            ->whereDate('created_at', now()->toDateString())
            ->count() + 1;

        return sprintf('INV-%s-%04d-%s', $datePrefix, $countToday, strtoupper(Str::random(2)));
    }
}
