<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class EmployeeController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $requestedStoreId = $request->header('X-Store-Id') ? (int) $request->header('X-Store-Id') : null;
        $store = $request->user()->resolveStore($requestedStoreId);
        abort_unless($store, 404, 'المتجر غير موجود.');

        $employees = User::where('store_id', $store->id)
            ->where('role', 'cashier')
            ->with('assignedBranch:id,name')
            ->latest('id')
            ->get()
            ->map(fn (User $emp) => [
                'id' => $emp->id,
                'name' => $emp->name,
                'username' => $emp->username,
                'email' => $emp->email,
                'branch_id' => $emp->branch_id,
                'branch_name' => $emp->assignedBranch?->name,
                'can_switch_branches' => $emp->can_switch_branches,
                'is_active' => $emp->is_active,
                'created_at' => $emp->created_at?->toDateString(),
            ]);

        return response()->json(['employees' => $employees]);
    }

    public function store(Request $request): JsonResponse
    {
        $requestedStoreId = $request->header('X-Store-Id') ? (int) $request->header('X-Store-Id') : null;
        $store = $request->user()->resolveStore($requestedStoreId);
        abort_unless($store, 404, 'المتجر غير موجود.');

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'username' => ['nullable', 'string', 'max:60', 'unique:users,username'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:6'],
            'branch_id' => ['required', 'integer'],
            'can_switch_branches' => ['sometimes', 'boolean'],
        ]);

        $branch = Branch::where('id', $validated['branch_id'])
            ->where('store_id', $store->id)
            ->firstOrFail();

        $employee = User::create([
            'name' => $validated['name'],
            'username' => $validated['username'] ?? null,
            'email' => $validated['email'],
            'password' => $validated['password'],
            'role' => 'cashier',
            'store_id' => $store->id,
            'branch_id' => $branch->id,
            'can_switch_branches' => $validated['can_switch_branches'] ?? false,
            'is_active' => true,
        ]);

        return response()->json([
            'message' => 'تم إضافة موظف الكاشير وتعيينه على الفرع بنجاح.',
            'employee' => $employee->load('assignedBranch:id,name'),
        ], 201);
    }

    public function update(Request $request, User $employee): JsonResponse
    {
        $requestedStoreId = $request->header('X-Store-Id') ? (int) $request->header('X-Store-Id') : null;
        $store = $request->user()->resolveStore($requestedStoreId);
        abort_unless($store && (int) $employee->store_id === (int) $store->id && $employee->isCashier(), 403);

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'username' => ['nullable', 'string', 'max:60', Rule::unique('users', 'username')->ignore($employee->id)],
            'email' => ['sometimes', 'required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($employee->id)],
            'password' => ['nullable', 'string', 'min:6'],
            'branch_id' => ['sometimes', 'required', 'integer'],
            'can_switch_branches' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        if (isset($validated['branch_id'])) {
            Branch::where('id', $validated['branch_id'])
                ->where('store_id', $store->id)
                ->firstOrFail();
        }

        if (empty($validated['password'])) {
            unset($validated['password']);
        }

        $employee->update($validated);

        return response()->json([
            'message' => 'تم تحديث بيانات الموظف.',
            'employee' => $employee->fresh('assignedBranch:id,name'),
        ]);
    }

    public function destroy(Request $request, User $employee): JsonResponse
    {
        $requestedStoreId = $request->header('X-Store-Id') ? (int) $request->header('X-Store-Id') : null;
        $store = $request->user()->resolveStore($requestedStoreId);
        abort_unless($store && (int) $employee->store_id === (int) $store->id && $employee->isCashier(), 403);

        $employee->tokens()->delete();
        $employee->delete();

        return response()->json(['message' => 'تم حذف حساب الموظف.']);
    }
}