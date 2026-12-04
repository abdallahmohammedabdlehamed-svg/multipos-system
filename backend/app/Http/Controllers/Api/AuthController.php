<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:6'],
        ], [
            'name.required' => 'الاسم الكامل مطلوب.',
            'email.required' => 'البريد الإلكتروني مطلوب.',
            'email.email' => 'صيغة البريد الإلكتروني غير صحيحة.',
            'email.unique' => 'هذا البريد الإلكتروني مسجل بالفعل، يرجى تسجيل الدخول من صفحة تسجيل الدخول.',
            'password.required' => 'كلمة المرور مطلوبة.',
            'password.min' => 'كلمة المرور يجب ألا تقل عن 6 أحرف.',
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'username' => $this->generateUniqueUsername($validated['email']),
            'email' => $validated['email'],
            'password' => $validated['password'],
            'role' => 'owner',
            'is_active' => true,
        ]);

        $token = $user->createToken('multipos-auth-token')->plainTextToken;

        return response()->json([
            'status' => true,
            'message' => 'تم إنشاء الحساب بنجاح.',
            'user' => $user,
            'permissions' => $user->permissionsPayload(),
            'token' => $token,
        ], 201);
    }

    public function login(Request $request)
    {
        $validated = $request->validate([
            'email' => ['required', 'string'],
            'password' => ['required', 'string'],
        ], [
            'email.required' => 'البريد الإلكتروني أو اسم المستخدم مطلوب.',
            'password.required' => 'كلمة المرور مطلوبة.',
        ]);

        $identifier = trim($validated['email']);
        $user = User::where('email', $identifier)
            ->orWhere('username', $identifier)
            ->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'status' => false,
                'message' => 'بيانات الدخول غير صحيحة.',
            ], 401);
        }

        if (! $user->is_active) {
            return response()->json([
                'status' => false,
                'message' => 'تم إيقاف هذا الحساب، يرجى مراجعة مدير النظام.',
            ], 403);
        }

        $token = $user->createToken('multipos-auth-token')->plainTextToken;

        return response()->json([
            'status' => true,
            'message' => 'تم تسجيل الدخول بنجاح.',
            'user' => $user,
            'permissions' => $user->permissionsPayload(),
            'token' => $token,
        ]);
    }

    public function me(Request $request)
    {
        $user = $request->user();

        if (! $user->is_active) {
            return response()->json([
                'status' => false,
                'message' => 'تم إيقاف هذا الحساب.',
            ], 403);
        }

        return response()->json([
            'status' => true,
            'user' => $user,
            'permissions' => $user->permissionsPayload(),
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json([
            'status' => true,
            'message' => 'تم تسجيل الخروج بنجاح.',
        ]);
    }

    public function googleAuth(Request $request)
    {
        $request->validate([
            'access_token' => 'required|string',
            'intent' => 'nullable|in:login,register',
        ]);

        $intent = $request->input('intent', 'login');

        $googleResponse = Http::withOptions([
            'verify' => app()->isProduction(),
        ])->withToken($request->access_token)
          ->get('https://www.googleapis.com/oauth2/v3/userinfo');

        if ($googleResponse->failed()) {
            return response()->json([
                'status' => false,
                'message' => 'فشل التحقق من حساب Google، يرجى المحاولة مرة أخرى.',
            ], 401);
        }

        $googleUser = $googleResponse->json();

        if (empty($googleUser['email'])) {
            return response()->json([
                'status' => false,
                'message' => 'لم يتم العثور على بريد إلكتروني مرتبط بحساب Google.',
            ], 422);
        }

        $user = User::where('email', $googleUser['email'])->first();

        if ($intent === 'login' && ! $user) {
            return response()->json([
                'status' => false,
                'message' => 'هذا الحساب غير مسجل لدينا، يرجى إنشاء حساب جديد أولاً.',
            ], 404);
        }

        if ($intent === 'register' && $user) {
            return response()->json([
                'status' => false,
                'message' => 'هذا الحساب مسجل بالفعل، يرجى تسجيل الدخول من صفحة تسجيل الدخول.',
            ], 409);
        }

        if (! $user) {
            $user = User::create([
                'name' => $googleUser['name'] ?? explode('@', $googleUser['email'])[0],
                'username' => $this->generateUniqueUsername($googleUser['email']),
                'email' => $googleUser['email'],
                'password' => Hash::make(Str::random(24)),
                'role' => 'owner',
                'is_active' => true,
            ]);
            $user->email_verified_at = now();
            $user->save();
        }

        if (! $user->is_active) {
            return response()->json([
                'status' => false,
                'message' => 'تم إيقاف هذا الحساب، يرجى مراجعة مدير النظام.',
            ], 403);
        }

        $token = $user->createToken('multipos-auth-token')->plainTextToken;

        return response()->json([
            'status' => true,
            'message' => 'تم تسجيل الدخول عبر Google بنجاح.',
            'user' => $user,
            'permissions' => $user->permissionsPayload(),
            'token' => $token,
        ]);
    }

    private function generateUniqueUsername(string $email): string
    {
        $base = preg_replace('/[^a-zA-Z0-9._-]/', '', Str::before($email, '@'));
        if (strlen($base) < 3) {
            $base = 'owner';
        }
        $base = Str::limit($base, 40, '');

        $candidate = $base;
        $counter = 1;

        while (User::where('username', $candidate)->exists()) {
            $candidate = $base . $counter;
            $counter++;
        }

        return $candidate;
    }
}