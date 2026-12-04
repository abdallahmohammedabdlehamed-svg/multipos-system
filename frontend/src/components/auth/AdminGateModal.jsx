import { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  KeyRound,
  Mail,
  Eye,
  EyeOff,
  X,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { authService } from '../../services/authService';

export default function AdminGateModal({
  isOpen,
  onClose,
  onVerified,
  targetLabel = 'لوحة الإدارة',
}) {
  const [mode, setMode] = useState('password'); // 'password' | 'pin'
  const [identifier, setIdentifier] = useState(() =>
    authService.isOwner()
      ? authService.getUser()?.email || authService.getUser()?.username || ''
      : ''
  );
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const resetAndClose = () => {
    setError('');
    setPassword('');
    setPin('');
    onClose?.();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'pin') {
      if (!/^\d{4,6}$/.test(pin.trim())) {
        setError('أدخل رمز PIN مكوّن من 4 إلى 6 أرقام.');
        return;
      }
    } else if (!identifier.trim() || !password) {
      setError('يرجى إدخال البريد الإلكتروني أو اسم المستخدم وكلمة المرور.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await authService.verifyAdmin(
        mode === 'pin'
          ? { pin: pin.trim() }
          : { identifier: identifier.trim(), password }
      );

      setPassword('');
      setPin('');
      onVerified?.(res);
    } catch (err) {
      setError(err.message || 'تعذر التحقق من صلاحية الإدارة.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-5 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#ECE8FF] text-[#4B3EC4] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#1A1D38]">
                التحقق من صلاحية المدير
              </h2>
              <p className="text-xs text-[#646A85] mt-0.5">
                مطلوب تأكيد هوية مالك النشاط للوصول إلى <strong>{targetLabel}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={resetAndClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* تنبيه استمرار جلسة الكاشير */}
        <div className="rounded-2xl bg-[#F5F3FF] border border-indigo-200/70 px-3.5 py-2.5 text-[11px] font-bold text-[#4B3EC4] flex items-center gap-2">
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            لن يتم إنهاء وردية الكاشير الحالية؛ ستُفتح جلسة إدارة مؤقتة لمدة 30 دقيقة.
          </span>
        </div>

        {/* التبديل بين كلمة المرور و PIN */}
        <div className="grid grid-cols-2 gap-1.5 bg-[#F6F7FC] p-1 rounded-2xl border border-slate-200/80">
          <button
            type="button"
            onClick={() => {
              setMode('password');
              setError('');
            }}
            className={`py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              mode === 'password'
                ? 'bg-white text-[#4B3EC4] shadow-xs'
                : 'text-[#646A85] hover:text-[#1A1D38]'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>حساب المدير</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('pin');
              setError('');
            }}
            className={`py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              mode === 'pin'
                ? 'bg-white text-[#4B3EC4] shadow-xs'
                : 'text-[#646A85] hover:text-[#1A1D38]'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>رمز PIN السريع</span>
          </button>
        </div>

        {error && (
          <div className="rounded-2xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-bold text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'password' ? (
            <>
              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-[#1A1D38]">
                  البريد الإلكتروني أو اسم المستخدم للمدير
                </label>
                <input
                  type="text"
                  autoFocus
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="البريد الإلكتروني أو اسم المستخدم"
                  className="w-full bg-[#F6F7FC] border border-slate-200 focus:border-[#5344D6] focus:bg-white rounded-xl px-3.5 py-2.5 text-xs font-bold text-[#1A1D38] outline-none transition"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-[#1A1D38]">
                  كلمة المرور
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-[#F6F7FC] border border-slate-200 focus:border-[#5344D6] focus:bg-white rounded-xl px-3.5 py-2.5 pl-10 text-xs font-bold text-[#1A1D38] outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-[#1A1D38]">
                رمز الدخول السريع (4 إلى 6 أرقام)
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                autoFocus
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                placeholder="••••"
                className="w-full bg-[#F6F7FC] border border-slate-200 focus:border-[#5344D6] focus:bg-white rounded-xl px-4 py-3 text-center tracking-[0.5em] text-base font-extrabold text-[#1A1D38] outline-none transition"
              />
              <p className="text-[11px] text-[#646A85]">
                يمكنك تعيين أو تغيير رمز PIN من داخل لوحة الإدارة.
              </p>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={resetAndClose}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold transition cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-5 py-2.5 rounded-xl bg-linear-to-l from-[#4333BF] via-[#5344D6] to-[#6B5CE7] hover:opacity-95 disabled:opacity-60 text-white text-xs font-extrabold flex items-center gap-2 shadow-md shadow-indigo-500/20 transition cursor-pointer"
            >
              {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>تحقق ودخول</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
