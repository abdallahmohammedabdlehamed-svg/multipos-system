<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdminGate
{
    public function handle(Request $request, Closure $next): Response
    {
        $posUser = $request->user();
        if (! $posUser) {
            return response()->json(['message' => 'غير مصرح بالدخول.'], 401);
        }

        $rawAdminToken = $request->header('X-Admin-Token');
        if (! $rawAdminToken) {
            return response()->json([
                'message' => 'يتطلب هذا الإجراء تسجيل الدخول إلى لوحة الإدارة.',
                'code' => 'ADMIN_GATE_REQUIRED',
            ], 403);
        }

        $accessToken = PersonalAccessToken::findToken($rawAdminToken);

        if (
            ! $accessToken ||
            ! $accessToken->can('admin:access') ||
            ($accessToken->expires_at && $accessToken->expires_at->isPast())
        ) {
            return response()->json([
                'message' => 'انتهت جلسة لوحة الإدارة أو رمز التحقق غير صالح.',
                'code' => 'ADMIN_GATE_EXPIRED',
            ], 403);
        }

        $adminUser = $accessToken->tokenable;
        $requestedStoreId = $request->header('X-Store-Id') ? (int) $request->header('X-Store-Id') : null;
        $activeStore = $posUser->resolveStore($requestedStoreId);

        if (! $adminUser || ! $adminUser->isOwner() || ! $activeStore || (int) $activeStore->user_id !== (int) $adminUser->id) {
            return response()->json([
                'message' => 'لا تملك صلاحية الإدارة لهذا النشاط التجاري.',
                'code' => 'ADMIN_GATE_FORBIDDEN',
            ], 403);
        }

        // تجديد صلاحية الجلسة تلقائياً لـ 30 دقيقة مع كل حركة داخل لوحة الإدارة
        $accessToken->forceFill(['expires_at' => now()->addMinutes(30)])->save();
        $request->attributes->set('admin_user', $adminUser);

        return $next($request);
    }
}