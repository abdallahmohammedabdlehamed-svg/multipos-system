import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowLeft, Loader2, AlertCircle } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import BrandLogo from '../../components/auth/BrandLogo';
import { authService } from '../../services/authService';
import { storeService } from '../../services/storeService';
import { getPostLoginTarget, setOnboardingCompleted } from '../../utils/onboardingFlow';

export default function Login() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    remember: true,
  });

  const redirectAfterAuth = async (authRes) => {
    const loggedInUser =
      authRes?.user ||
      authService.getUser?.() ||
      JSON.parse(
        localStorage.getItem('multipos_user') ||
          sessionStorage.getItem('multipos_user') ||
          'null'
      );

    let storeInfo =
      authRes?.store ||
      JSON.parse(localStorage.getItem('multipos_store') || 'null');

    try {
      const storeRes = await storeService.getStore();
      if (storeRes?.store) {
        storeInfo = storeRes.store;
        localStorage.setItem('multipos_store', JSON.stringify(storeRes.store));
      }
    } catch {
      // نعتمد على الحالة المحفوظة محلياً إذا تعذر جلب المتجر حالياً
    }

    if (Number(storeInfo?.onboarding_step ?? 0) >= 4) {
      setOnboardingCompleted(loggedInUser, true);
    }

    const target = getPostLoginTarget(loggedInUser, storeInfo);
    navigate(target === '/pos' ? '/pos' : '/', { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await authService.login({
        email: formData.email,
        password: formData.password,
        remember: formData.remember,
      });

      await redirectAfterAuth(res);
    } catch (err) {
      setError(err.message || 'فشل تسجيل الدخول، تأكد من البيانات وحاول مرة أخرى.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    setError('');
    authService.triggerGooglePopup({
      onSuccess: async (accessToken) => {
        setGoogleLoading(true);
        try {
          const res = await authService.loginWithGoogle(accessToken, formData.remember, 'login');
          await redirectAfterAuth(res);
        } catch (err) {
          setError(err.message || 'فشل تسجيل الدخول عبر Google.');
        } finally {
          setGoogleLoading(false);
        }
      },
      onError: (msg) => setError(msg),
    });
  };

  return (
    <AuthLayout
      bannerTitle="مرحباً بعودتك!"
      bannerSubtitle="أدر نشاطك التجاري بكل سهولة وكفاءة"
    >
      {/* شعار MultiPOS أعلى كارت تسجيل الدخول */}
      <div className="flex flex-col items-center text-center mb-6">
        <BrandLogo variant="dark" stacked />
        <h2 className="text-[22px] sm:text-[25px] font-extrabold text-[#1A1D38] mt-3">
          تسجيل الدخول إلى حسابك
        </h2>
        <div className="flex items-center gap-2 w-52 mt-2">
          <span className="h-px flex-1 bg-indigo-200" />
          <span className="w-2.5 h-2.5 rotate-45 border-2 border-[#4B3EC4]" />
          <span className="h-px flex-1 bg-indigo-200" />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* رسالة الخطأ */}
        {error && (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-bold text-red-600">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            {error.includes('غير مسجل') && (
              <Link to="/register" className="underline text-[#4B3EC4] shrink-0">
                إنشاء حساب
              </Link>
            )}
          </div>
        )}

        {/* البريد الإلكتروني */}
        <div>
          <label className="flex items-center gap-2 text-sm font-bold text-[#1A1D38] mb-1.5">
            <Mail className="w-4 h-4 text-[#4B3EC4]" />
            <span>البريد الإلكتروني</span>
          </label>
          <input
            type="email"
            required
            dir="ltr"
            placeholder="name@example.com"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            className="w-full rounded-xl bg-[#EEF1F8] border border-transparent px-4 py-3 text-sm text-right text-slate-800 placeholder:text-[#8E95A9] focus:bg-white focus:border-[#4B3EC4] focus:ring-4 focus:ring-indigo-500/10 outline-none transition"
          />
        </div>

        {/* كلمة المرور */}
        <div>
          <label className="flex items-center gap-2 text-sm font-bold text-[#1A1D38] mb-1.5">
            <Lock className="w-4 h-4 text-[#4B3EC4]" />
            <span>كلمة المرور</span>
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              placeholder="أدخل كلمة المرور"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="w-full rounded-xl bg-[#EEF1F8] border border-transparent pr-4 pl-11 py-3 text-sm text-right text-slate-800 placeholder:text-[#8E95A9] focus:bg-white focus:border-[#4B3EC4] focus:ring-4 focus:ring-indigo-500/10 outline-none transition"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 left-3.5 flex items-center text-slate-400 hover:text-[#4B3EC4] transition cursor-pointer"
              aria-label="إظهار أو إخفاء كلمة المرور"
            >
              {showPassword ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* تذكرني */}
        <div className="flex items-center justify-between pt-0.5">
          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={formData.remember}
              onChange={(e) => setFormData({ ...formData, remember: e.target.checked })}
              className="w-4 h-4 rounded accent-[#4B3EC4] cursor-pointer"
            />
            <span className="text-sm font-bold text-[#1A1D38]">تذكرني</span>
          </label>
        </div>

        {/* زر تسجيل الدخول */}
        <button
          type="submit"
          disabled={loading || googleLoading}
          className="w-full bg-linear-to-l from-[#4535C1] via-[#5344D6] to-[#6355E8] hover:opacity-95 disabled:opacity-70 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-xl shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-3 transition cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>جاري تسجيل الدخول...</span>
            </>
          ) : (
            <>
              <span>تسجيل الدخول</span>
              <span className="w-6 h-6 rounded-full bg-white text-[#4B3EC4] flex items-center justify-center">
                <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
              </span>
            </>
          )}
        </button>
      </form>

      {/* فاصل "أو" */}
      <div className="relative my-5 flex items-center justify-center">
        <div className="border-t border-slate-200 w-full" />
        <span className="bg-white px-3 text-xs font-semibold text-slate-400">أو</span>
        <div className="border-t border-slate-200 w-full" />
      </div>

      {/* أزرار Google و Apple */}
      <div className="grid grid-cols-2 gap-3" dir="ltr">
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading || googleLoading}
          className="border border-indigo-300 hover:bg-indigo-50/50 disabled:opacity-60 disabled:cursor-not-allowed text-[#1A1D38] font-bold text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-2 transition cursor-pointer"
        >
          {googleLoading ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#4B3EC4]" />
          ) : (
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z" />
              <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z" />
              <path fill="#FBBC05" d="M5.3 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.6 7.4C.6 9.4 0 11.6 0 14s.6 4.6 1.6 6.6l3.7-2.8z" />
              <path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 20.4 7.4 23 12 23z" />
            </svg>
          )}
          <span>{googleLoading ? 'Connecting...' : 'Continue with Google'}</span>
        </button>

        <button
          type="button"
          className="border border-indigo-300 hover:bg-indigo-50/50 text-[#1A1D38] font-bold text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <svg className="w-4 h-4 shrink-0 fill-current text-slate-900" viewBox="0 0 24 24">
            <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
          </svg>
          <span>Continue with Apple</span>
        </button>
      </div>

      {/* رابط إنشاء حساب جديد */}
      <p className="text-center text-sm text-[#1A1D38] font-medium mt-6">
        ليس لديك حساب بالفعل؟{' '}
        <Link to="/register" className="text-[#4B3EC4] font-bold hover:underline">
          إنشاء حساب جديد
        </Link>
      </p>
    </AuthLayout>
  );
}
