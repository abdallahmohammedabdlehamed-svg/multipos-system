<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Laravel\Sanctum\PersonalAccessToken;

class AdminGateController extends Controller
{
    public function verify(Request $request): JsonResponse
    {
        $posUser = $request->user();
        $requestedStoreId = $request->header('X-Store-Id') ? (int) $request->header('X-Store-Id') : null;
        $store = $posUser->resolveStore($requestedStoreId);

        if (! $store) {
            return response()->json(['message' => 'لا يوجد نشاط تجاري مرتبط بالحساب.'], 404);
        }

        $validated = $request->validate([
            'identifier' => ['required_without:pin', 'nullable', 'string', 'max:255'],
            'password' => ['required_without:pin', 'nullable', 'string'],
            'pin' => ['required_without:identifier', 'nullable', 'string', 'min:4', 'max:6'],
        ]);

        $owner = User::where('id', $store->user_id)
            ->where('role', 'owner')
            ->where('is_active', true)
            ->first();

        if (! $owner) {
            return response()->json(['message' => 'تعذر العثور على حساب مدير النشاط.'], 403);
        }

        $verified = false;

        if (! empty($validated['pin'])) {
            $verified = ! empty($owner->admin_pin) && Hash::check($validated['pin'], $owner->admin_pin);
        } else {
            $identifier = trim((string) $validated['identifier']);
            $matchesIdentity = strcasecmp($owner->email, $identifier) === 0
                || ($owner->username && strcasecmp($owner->username, $identifier) === 0);

            $verified = $matchesIdentity && Hash::check((string) $validated['password'], $owner->password);
        }

        if (! $verified) {
            return response()->json([
                'message' => 'بيانات دخول لوحة الإدارة غير صحيحة أو لا تملك صلاحية المدير.',
            ], 422);
        }

        // تنظيف التوكنات القديمة المنتهية لنفس المالك
        $owner->tokens()
            ->where('name', 'admin-gate')
            ->where('expires_at', '<', now())
            ->delete();

        $expiresAt = now()->addMinutes(30);
        $token = $owner->createToken('admin-gate', ['admin:access'], $expiresAt);

        return response()->json([
            'message' => 'تم فتح جلسة لوحة الإدارة بنجاح.',
            'admin_token' => $token->plainTextToken,
            'expires_at' => $expiresAt->toIso8601String(),
            'admin' => [
                'id' => $owner->id,
                'name' => $owner->name,
                'email' => $owner->email,
                'username' => $owner->username,
            ],
        ]);
    }

    public function lock(Request $request): JsonResponse
    {
        $rawAdminToken = $request->header('X-Admin-Token');
        if ($rawAdminToken) {
            $accessToken = PersonalAccessToken::findToken($rawAdminToken);
            $accessToken?->delete();
        }

        return response()->json(['message' => 'تم قفل جلسة لوحة الإدارة.']);
    }

    public function updatePin(Request $request): JsonResponse
    {
        /** @var User $adminUser */
        $adminUser = $request->attributes->get('admin_user') ?? $request->user();

        $validated = $request->validate([
            'pin' => ['required', 'digits_between:4,6'],
        ], [
            'pin.required' => 'يرجى إدخال رمز PIN.',
            'pin.digits_between' => 'رمز PIN يجب أن يتكون من 4 إلى 6 أرقام.',
        ]);

        $adminUser->update([
            'admin_pin' => $validated['pin'],
        ]);

        $freshUser = $adminUser->fresh();

        return response()->json([
            'message' => 'تم تحديث رمز الدخول السريع (PIN) للإدارة بنجاح.',
            'permissions' => $freshUser->permissionsPayload(),
        ]);
    }

    public function updateCredentials(Request $request): JsonResponse
    {
        /** @var User $adminUser */
        $adminUser = $request->attributes->get('admin_user') ?? $request->user();

        $validated = $request->validate([
            'username' => [
                'nullable',
                'string',
                'min:3',
                'max:50',
                'regex:/^[a-zA-Z0-9._-]+$/',
                Rule::unique('users', 'username')->ignore($adminUser->id),
            ],
            'new_password' => ['nullable', 'string', 'min:6', 'confirmed'],
            'pin' => ['nullable', 'digits_between:4,6'],
        ], [
            'username.min' => 'اسم المستخدم يجب ألا يقل عن 3 أحرف.',
            'username.max' => 'اسم المستخدم يجب ألا يتجاوز 50 حرفاً.',
            'username.regex' => 'اسم المستخدم يقبل حروفاً إنجليزية وأرقاماً و (._-) فقط.',
            'username.unique' => 'اسم المستخدم مستخدم بالفعل، اختر اسماً آخر.',
            'new_password.min' => 'كلمة المرور الجديدة يجب ألا تقل عن 6 أحرف.',
            'new_password.confirmed' => 'تأكيد كلمة المرور غير متطابق.',
            'pin.digits_between' => 'رمز PIN يجب أن يتكون من 4 إلى 6 أرقام.',
        ]);

        $updates = [];

        if (array_key_exists('username', $validated) && filled($validated['username'])) {
            $updates['username'] = trim($validated['username']);
        }

        if (! empty($validated['new_password'])) {
            $updates['password'] = $validated['new_password'];
        }

        if (array_key_exists('pin', $validated) && filled($validated['pin'])) {
            $updates['admin_pin'] = $validated['pin'];
        }

        if (empty($updates)) {
            return response()->json([
                'message' => 'لم يتم إدخال أي بيانات جديدة للتحديث.',
            ], 422);
        }

        $adminUser->update($updates);
        $freshUser = $adminUser->fresh();

        return response()->json([
            'message' => 'تم تحديث بيانات أمان المدير بنجاح.',
            'user' => $freshUser,
            'permissions' => $freshUser->permissionsPayload(),
        ]);
    }
}