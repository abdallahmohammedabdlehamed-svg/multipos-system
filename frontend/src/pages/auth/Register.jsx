import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, Eye, EyeOff, ArrowLeft, Loader2, AlertCircle } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import { authService } from '../../services/authService';
import { setOnboardingCompleted } from '../../utils/onboardingFlow';

export default function Register() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await authService.register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
      });

      const createdUser =
        res?.user ||
        authService.getUser?.() ||
        JSON.parse(
          localStorage.getItem('multipos_user') ||
            sessionStorage.getItem('multipos_user') ||
            'null'
        );

      setOnboardingCompleted(createdUser, false);
      navigate('/');
    } catch (err) {
      setError(err.message || 'فشل إنشاء الحساب، تأكد من البيانات وحاول مرة أخرى.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleRegister = () => {
    setError('');
    authService.triggerGooglePopup({
      onSuccess: async (accessToken) => {
        setGoogleLoading(true);
        try {
          const res = await authService.loginWithGoogle(accessToken, true, 'register');

          const createdUser =
            res?.user ||
            authService.getUser?.() ||
            JSON.parse(
              localStorage.getItem('multipos_user') ||
                sessionStorage.getItem('multipos_user') ||
                'null'
            );

          setOnboardingCompleted(createdUser, false);
          navigate('/');
        } catch (err) {
          setError(err.message || 'فشل التسجيل عبر Google.');
        } finally {
          setGoogleLoading(false);
        }
      },
      onError: (msg) => setError(msg),
    });
  };

  return (
    <AuthLayout
      bannerTitle="أهلاً بك في MultiPOS"
      bannerSubtitle="كل أدوات إدارة نشاطك التجاري في مكان واحد"
    >
      <div className="text-center mb-7">
        <h2 className="text-[28px] sm:text-[32px] font-extrabold text-[#1A1D38]">
          إنشاء حساب جديد
        </h2>
        <p className="text-[#5A5E78] text-sm mt-1 font-medium">
          ابدأ رحلتك مع نظام الكاشير الذكي
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* رسالة الخطأ */}
        {error && (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-bold text-red-600">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            {error.includes('مسجل بالفعل') && (
              <Link to="/login" className="underline text-[#4B3EC4] shrink-0">
                تسجيل الدخول
              </Link>
            )}
          </div>
        )}

        {/* الاسم الكامل */}
        <div>
          <label className="flex items-center gap-2 text-sm font-bold text-[#1A1D38] mb-1.5">
            <User className="w-4 h-4 text-[#4B3EC4]" />
            <span>الاسم الكامل</span>
          </label>
          <input
            type="text"
            required
            placeholder="مثال: أحمد محمد"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="w-full rounded-xl bg-[#EEF1F8] border border-transparent px-4 py-3 text-sm text-right text-slate-800 placeholder:text-[#8E95A9] focus:bg-white focus:border-[#4B3EC4] focus:ring-4 focus:ring-indigo-500/10 outline-none transition"
          />
        </div>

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
              minLength={6}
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

        {/* زر إنشاء حساب */}
        <button
          type="submit"
          disabled={loading || googleLoading}
          className="w-full mt-2 bg-linear-to-l from-[#4535C1] via-[#5344D6] to-[#6355E8] hover:opacity-95 disabled:opacity-70 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-xl shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-3 transition cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>جاري إنشاء الحساب...</span>
            </>
          ) : (
            <>
              <span>إنشاء حساب</span>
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

      {/* التسجيل باستخدام Google */}
      <button
        type="button"
        onClick={handleGoogleRegister}
        disabled={loading || googleLoading}
        className="w-full border border-slate-400/80 hover:bg-slate-50 disabled:opacity-60 disabled:cursor-not-allowed text-[#1A1D38] font-bold text-sm py-3 rounded-xl flex items-center justify-center gap-2.5 transition cursor-pointer"
      >
        {googleLoading ? (
          <Loader2 className="w-5 h-5 animate-spin text-[#4B3EC4]" />
        ) : (
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z" />
            <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z" />
            <path fill="#FBBC05" d="M5.3 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.6 7.4C.6 9.4 0 11.6 0 14s.6 4.6 1.6 6.6l3.7-2.8z" />
            <path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 20.4 7.4 23 12 23z" />
          </svg>
        )}
        <span>{googleLoading ? 'جاري التسجيل عبر Google...' : 'التسجيل باستخدام Google'}</span>
      </button>

      {/* رابط تسجيل الدخول */}
      <p className="text-center text-sm text-[#1A1D38] font-medium mt-6">
        لديك حساب بالفعل؟{' '}
        <Link to="/login" className="text-[#4B3EC4] font-bold hover:underline">
          تسجيل الدخول
        </Link>
      </p>
    </AuthLayout>
  );
}
