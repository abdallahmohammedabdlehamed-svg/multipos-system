import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Plus,
  ArrowLeft,
  Check,
  LogOut,
  Store,
  Loader2,
  ShoppingBag,
} from 'lucide-react';
import BrandLogo from '../components/auth/BrandLogo';
import OnboardingStepper from '../components/onboarding/OnboardingStepper';
import {
  StoreHeaderIcon,
  SupermarketArtwork,
  ClothingArtwork,
  ElectronicsArtwork,
  CafeArtwork,
} from '../components/onboarding/BusinessArtwork';
import { authService } from '../services/authService';
import { storeService } from '../services/storeService';

const BACKGROUND_IMAGE_URL = '/onboarding-bg.png';

const BUSINESS_TYPES = [
  {
    id: 'supermarket',
    title: 'سوبر ماركت',
    subtitle: 'باركود، منتجات، وجرد',
    Artwork: SupermarketArtwork,
  },
  {
    id: 'clothing',
    title: 'ملابس وأزياء',
    subtitle: 'مقاسات، ألوان، ومخزون',
    Artwork: ClothingArtwork,
  },
  {
    id: 'electronics',
    title: 'إلكترونيات',
    subtitle: 'أجهزة، أرقام تسلسلية، وضمان',
    Artwork: ElectronicsArtwork,
  },
  {
    id: 'cafe',
    title: 'كافيه ومطعم',
    subtitle: 'طلبات، ترابيزات، ومطبخ',
    Artwork: CafeArtwork,
  },
];

function safeJsonParse(key) {
  try {
    const raw =
      localStorage.getItem(key) || sessionStorage.getItem(key) || 'null';
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export default function Dashboard() {
  const navigate = useNavigate();

  const storedUser = authService.getUser?.() || safeJsonParse('multipos_user');
  const savedBusiness = safeJsonParse('multipos_selected_business');
  const initialStore = safeJsonParse('multipos_store');

  const [selectedId, setSelectedId] = useState(savedBusiness?.id || 'clothing');
  const [showCustomInput, setShowCustomInput] = useState(
    savedBusiness?.id === 'custom'
  );
  const [customBusinessName, setCustomBusinessName] = useState(
    savedBusiness?.id === 'custom' ? savedBusiness.label || '' : ''
  );
  const [hasConfiguredStore, setHasConfiguredStore] = useState(
    Boolean(initialStore?.name)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    storeService
      .getStore()
      .then((res) => {
        if (!isMounted) return;

        if (res?.store) {
          const { business_type, business_label, name } = res.store;
          const resolvedType = business_type || 'clothing';
          const resolvedLabel =
            business_label ||
            BUSINESS_TYPES.find((item) => item.id === resolvedType)?.title ||
            'ملابس وأزياء';

          setSelectedId(resolvedType);
          setHasConfiguredStore(Boolean(name));

          if (resolvedType === 'custom') {
            setShowCustomInput(true);
            setCustomBusinessName(resolvedLabel);
          } else {
            setShowCustomInput(false);
          }

          localStorage.setItem('multipos_store', JSON.stringify(res.store));
          localStorage.setItem(
            'multipos_selected_business',
            JSON.stringify({ id: resolvedType, label: resolvedLabel })
          );
        } else {
          localStorage.removeItem('multipos_store');
          localStorage.removeItem('multipos_selected_business');
          setHasConfiguredStore(false);
          setSelectedId('clothing');
          setShowCustomInput(false);
          setCustomBusinessName('');
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSelectCard = (id) => {
    setSelectedId(id);
    setShowCustomInput(false);
    setError('');
  };

  const handleOpenCustom = () => {
    setShowCustomInput(true);
    setSelectedId('custom');
    setError('');
  };

  const handleContinue = async () => {
    if (selectedId === 'custom' && !customBusinessName.trim()) {
      setError('يرجى كتابة اسم نشاطك التجاري أو اختيار أحد الأنشطة المتاحة.');
      return;
    }

    const businessLabel =
      selectedId === 'custom'
        ? customBusinessName.trim()
        : BUSINESS_TYPES.find((item) => item.id === selectedId)?.title ||
          'ملابس وأزياء';

    setError('');
    setSaving(true);

    try {
      await storeService.saveBusinessType({
        business_type: selectedId,
        business_label: businessLabel,
      });

      localStorage.setItem(
        'multipos_selected_business',
        JSON.stringify({ id: selectedId, label: businessLabel })
      );

      const currentStore = safeJsonParse('multipos_store');
      if (currentStore && typeof currentStore === 'object') {
        localStorage.setItem(
          'multipos_store',
          JSON.stringify({
            ...currentStore,
            business_type: selectedId,
            business_label: businessLabel,
          })
        );
      }

      navigate('/setup-store');
    } catch (err) {
      setError(
        err?.message ||
          'تعذر حفظ نوع النشاط، تأكد من تشغيل السيرفر وحاول مرة أخرى.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    if (authService.logout) {
      await authService.logout();
    }
    localStorage.removeItem('multipos_token');
    localStorage.removeItem('multipos_user');
    localStorage.removeItem('multipos_store');
    localStorage.removeItem('multipos_selected_business');
    sessionStorage.removeItem('multipos_token');
    sessionStorage.removeItem('multipos_user');
    navigate('/login');
  };

  return (
    <div
      dir="ltr"
      className="min-h-screen lg:h-screen w-full bg-linear-to-br from-[#EAEFFA] via-[#F4F6FC] to-[#E3E8FA] flex flex-col lg:flex-row relative overflow-x-hidden lg:overflow-hidden"
    >
      {/* صورة الخلفية والشنطة على الجانب الأيسر */}
      <div className="hidden lg:block fixed inset-y-0 left-0 h-screen aspect-square max-w-[46vw] pointer-events-none select-none z-0">
        <img
          src={BACKGROUND_IMAGE_URL}
          alt=""
          className="w-full h-full object-cover object-left"
          style={{
            WebkitMaskImage:
              'linear-gradient(to right, black 64%, transparent 98%)',
            maskImage: 'linear-gradient(to right, black 64%, transparent 98%)',
          }}
        />
      </div>

      {/* موجة كحلية أعلى اليسار لإبراز شعار MultiPOS */}
      <svg
        aria-hidden="true"
        className="hidden lg:block fixed top-0 left-0 w-107.5 xl:w-118.75 h-26.25 pointer-events-none select-none z-1"
        viewBox="0 0 475 185"
        fill="none"
        preserveAspectRatio="none"
      >
        <path
          d="M0 0H475C410 56 315 102 210 138C125 166 56 178 0 185V0Z"
          fill="#635BC9"
          opacity="0.34"
        />
        <path
          d="M0 0H440C370 50 276 92 178 124C102 148 44 160 0 168V0Z"
          fill="url(#logoBackdropWave)"
        />
        <defs>
          <linearGradient
            id="logoBackdropWave"
            x1="0"
            y1="0"
            x2="405"
            y2="160"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#1D2254" />
            <stop offset="60%" stopColor="#2F2A85" />
            <stop offset="100%" stopColor="#463EB5" />
          </linearGradient>
        </defs>
      </svg>

      {/* موجة سفلية ناعمة */}
      <svg
        aria-hidden="true"
        className="hidden lg:block fixed bottom-0 right-0 w-[68%] h-28 pointer-events-none z-0"
        viewBox="0 0 1000 140"
        fill="none"
        preserveAspectRatio="none"
      >
        <path
          d="M0 100C220 145 480 120 720 65C850 35 940 25 1000 35V140H0V100Z"
          fill="#8E87E8"
          opacity="0.16"
        />
        <path
          d="M0 115C280 150 540 130 780 85C890 65 955 55 1000 60V140H0V115Z"
          fill="#7168DC"
          opacity="0.12"
        />
      </svg>

      {/* العمود الأيسر */}
      <aside className="hidden lg:flex lg:w-[320px] xl:w-92.5 shrink-0 flex-col justify-between relative z-10 pointer-events-none">
        <div className="pt-5 pl-6 pointer-events-auto">
          <BrandLogo variant="light" />
        </div>

        <p className="pb-3 pl-6 text-xs font-bold text-[#1A1D38]/85 pointer-events-auto">
          MultiPOS{' '}
          <span className="font-normal text-slate-600">
            © 2026. All rights reserved.
          </span>
        </p>
      </aside>

      {/* الجانب الأيمن */}
      <main
        dir="rtl"
        className="flex-1 flex flex-col justify-between px-3.5 sm:px-8 lg:px-10 py-3 lg:py-2.5 relative z-10"
      >
        {/* الشريط العلوي */}
        <header className="flex items-center justify-between lg:justify-start gap-2 w-full">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#DCE1F9] border-2 border-white shadow-sm flex items-center justify-center text-[#2B3270] shrink-0">
              <User className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>

            <span className="h-6 w-px bg-slate-300 shrink-0" />

            <div className="text-right leading-tight min-w-0">
              <p className="text-[10px] sm:text-[11px] font-semibold text-[#646A85]">
                مرحباً بك
              </p>
              <p className="text-xs sm:text-sm font-extrabold text-[#1A1D38] truncate max-w-30 sm:max-w-none">
                {storedUser?.name || 'أحمد محمد'}
              </p>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="تسجيل الخروج"
              className="p-2 rounded-xl text-slate-500 hover:text-red-600 hover:bg-white/80 transition cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasConfiguredStore && (
              <button
                type="button"
                onClick={() => navigate('/pos')}
                className="px-3 py-1.5 rounded-xl bg-white/90 hover:bg-white border border-indigo-200/80 text-[#4B3EC4] text-xs font-extrabold inline-flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>الذهاب للكاشير</span>
              </button>
            )}

            <div className="lg:hidden" dir="ltr">
              <BrandLogo variant="dark" />
            </div>
          </div>
        </header>

        {/* شبكة النقاط الزخرفية */}
        <div
          aria-hidden="true"
          className="hidden md:grid grid-cols-6 gap-2.5 absolute right-4 top-20 opacity-55 pointer-events-none"
        >
          {Array.from({ length: 24 }).map((_, idx) => (
            <span
              key={idx}
              className="w-1.5 h-1.5 rounded-full bg-[#5344D6]"
            />
          ))}
        </div>

        {/* القسم الأوسط */}
        <section className="w-full max-w-192.5 mx-auto my-auto py-2">
          <OnboardingStepper currentStep={2} />

          {/* العنوان */}
          <div className="text-center mb-3">
            <div className="flex items-center justify-center gap-3 sm:gap-4">
              <span className="w-14 sm:w-28 h-[1.5px] bg-indigo-300/70 rounded-full" />
              <StoreHeaderIcon />
              <span className="w-14 sm:w-28 h-[1.5px] bg-indigo-300/70 rounded-full" />
            </div>

            <h1 className="text-xl sm:text-[28px] font-extrabold text-[#1A1D38] mt-1">
              ما نوع نشاطك التجاري؟
            </h1>
            <p className="text-xs sm:text-sm font-medium text-[#5A5E78] mt-0.5">
              اختر المجال الأقرب لنشاطك لنجهز لك الأدوات المناسبة.
            </p>
          </div>

          {/* شبكة بطاقات الأنشطة التجارية */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {BUSINESS_TYPES.map(({ id, title, subtitle, Artwork }) => {
              const isSelected = selectedId === id;

              return (
                <button
                  key={id}
                  type="button"
                  disabled={saving}
                  onClick={() => handleSelectCard(id)}
                  className={`group relative rounded-2xl px-4 py-3 flex items-center justify-between gap-3 transition-all duration-200 cursor-pointer disabled:opacity-75 ${
                    isSelected
                      ? 'bg-[#ECE8FF]/95 border-2 border-[#5344D6] shadow-[0_12px_28px_-8px_rgba(83,68,214,0.28)] -translate-y-0.5'
                      : 'bg-white/90 backdrop-blur-xs border border-slate-200/90 hover:bg-white hover:border-indigo-300 hover:shadow-md'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition shrink-0 ${
                      isSelected
                        ? 'border-[#5344D6] bg-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {isSelected && (
                      <span className="w-2.5 h-2.5 rounded-full bg-[#5344D6]" />
                    )}
                  </span>

                  <div className="flex-1 text-center min-w-0">
                    <h2 className="text-base sm:text-[19px] font-extrabold text-[#1A1D38]">
                      {title}
                    </h2>
                    <p className="text-xs sm:text-[13px] font-medium text-[#646A85] mt-0.5">
                      {subtitle}
                    </p>
                  </div>

                  <div className="shrink-0 transition-transform duration-200 group-hover:scale-105">
                    <Artwork />
                  </div>
                </button>
              );
            })}
          </div>

          {/* نشاط آخر */}
          <div className="mt-3">
            {!showCustomInput ? (
              <button
                type="button"
                disabled={saving}
                onClick={handleOpenCustom}
                className="w-full rounded-2xl bg-white/85 hover:bg-white backdrop-blur-xs border border-slate-200/90 hover:border-indigo-300 py-2.5 px-4 flex items-center justify-center gap-2.5 text-xs sm:text-sm font-bold text-[#1A1D38] shadow-xs transition cursor-pointer"
              >
                <span>نشاط آخر؟ يمكنك تحديده من هنا</span>
                <span className="w-6 h-6 rounded-full bg-[#5344D6] text-white flex items-center justify-center shadow-sm shrink-0">
                  <Plus className="w-4 h-4 stroke-[2.8]" />
                </span>
              </button>
            ) : (
              <div className="rounded-2xl bg-[#ECE8FF]/95 border-2 border-[#5344D6] p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shadow-sm">
                <div className="flex items-center gap-2 flex-1 bg-white rounded-xl px-3.5 py-2 border border-indigo-200">
                  <Store className="w-4 h-4 text-[#5344D6] shrink-0" />
                  <input
                    type="text"
                    autoFocus
                    disabled={saving}
                    placeholder="اكتب نوع نشاطك التجاري (مثال: صيدلية، مكتبة...)"
                    value={customBusinessName}
                    onChange={(e) => {
                      setCustomBusinessName(e.target.value);
                      setError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleContinue();
                      }
                    }}
                    className="w-full text-sm text-right text-[#1A1D38] placeholder:text-slate-400 outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 sm:flex items-center gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      setShowCustomInput(false);
                      setSelectedId(
                        initialStore?.business_type &&
                          initialStore.business_type !== 'custom'
                          ? initialStore.business_type
                          : 'clothing'
                      );
                      setError('');
                    }}
                    className="px-3 py-2 rounded-xl text-xs font-bold text-slate-600 bg-white/70 hover:bg-white transition cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleContinue}
                    className="px-4 py-2 rounded-xl bg-[#5344D6] text-white text-xs font-bold flex items-center justify-center gap-1.5 hover:opacity-95 transition cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>تأكيد النشاط</span>
                  </button>
                </div>
              </div>
            )}

            {error && (
              <p className="text-center text-xs font-bold text-red-600 mt-1.5">
                {error}
              </p>
            )}
          </div>

          {/* زر المتابعة الرئيسي */}
          <div className="mt-3.5 flex justify-center">
            <button
              type="button"
              disabled={saving}
              onClick={handleContinue}
              className="w-full max-w-110 bg-linear-to-l from-[#4333BF] via-[#5344D6] to-[#6B5CE7] hover:opacity-95 disabled:opacity-70 disabled:cursor-not-allowed active:scale-[0.99] text-white font-extrabold text-sm sm:text-base py-3 px-6 rounded-2xl shadow-lg shadow-indigo-500/30 flex items-center justify-center gap-3 transition cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>جاري حفظ النشاط...</span>
                </>
              ) : (
                <>
                  <span>متابعة</span>
                  <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white text-[#4B3EC4] flex items-center justify-center">
                    <ArrowLeft className="w-4 h-4 stroke-[2.6]" />
                  </span>
                </>
              )}
            </button>
          </div>
        </section>

        <footer
          dir="ltr"
          className="lg:hidden text-center text-xs font-bold text-[#1A1D38]/80 pt-2"
        >
          MultiPOS{' '}
          <span className="font-normal text-slate-500">
            © 2026. All rights reserved.
          </span>
        </footer>
      </main>
    </div>
  );
}