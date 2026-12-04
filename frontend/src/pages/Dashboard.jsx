import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Plus, ArrowLeft, Check, LogOut, Store, Loader2 } from 'lucide-react';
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

export default function Dashboard() {
  const navigate = useNavigate();

  const storedUser =
    authService.getUser?.() ||
    JSON.parse(localStorage.getItem('multipos_user') || sessionStorage.getItem('multipos_user') || 'null');

  const savedBusiness = JSON.parse(localStorage.getItem('multipos_selected_business') || 'null');

  const [selectedId, setSelectedId] = useState(savedBusiness?.id || 'clothing');
  const [showCustomInput, setShowCustomInput] = useState(savedBusiness?.id === 'custom');
  const [customBusinessName, setCustomBusinessName] = useState(
    savedBusiness?.id === 'custom' ? savedBusiness.label : ''
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // مزامنة النشاط من قاعدة البيانات وتنظيف الكاش القديم إذا لم يكن للمستخدم متجر بعد
  useEffect(() => {
    let isMounted = true;

    storeService
      .getStore()
      .then((res) => {
        if (!isMounted) return;

        if (res?.store) {
          const { business_type, business_label } = res.store;
          setSelectedId(business_type);

          if (business_type === 'custom') {
            setShowCustomInput(true);
            setCustomBusinessName(business_label);
          } else {
            setShowCustomInput(false);
            setCustomBusinessName('');
          }

          localStorage.setItem('multipos_store', JSON.stringify(res.store));
          localStorage.setItem(
            'multipos_selected_business',
            JSON.stringify({ id: business_type, label: business_label })
          );
        } else {
          localStorage.removeItem('multipos_store');
          localStorage.removeItem('multipos_selected_business');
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
        : BUSINESS_TYPES.find((item) => item.id === selectedId)?.title || 'ملابس وأزياء';

    setError('');
    setSaving(true);

    try {
      await storeService.saveBusinessType({
        business_type: selectedId,
        business_label: businessLabel,
      });

      navigate('/setup-store');
    } catch (err) {
      setError(err.message || 'تعذر حفظ نوع النشاط، تأكد من تشغيل السيرفر وحاول مرة أخرى.');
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
            WebkitMaskImage: 'linear-gradient(to right, black 64%, transparent 98%)',
            maskImage: 'linear-gradient(to right, black 64%, transparent 98%)',
          }}
        />
      </div>

      {/* موجة كحلية أعلى اليسار لإبراز شعار MultiPOS بالكامل ومنع تداخل الظل الأبيض */}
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
          <linearGradient id="logoBackdropWave" x1="0" y1="0" x2="405" y2="160" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1D2254" />
            <stop offset="60%" stopColor="#2F2A85" />
            <stop offset="100%" stopColor="#463EB5" />
          </linearGradient>
        </defs>
      </svg>

      {/* موجة سفلية ناعمة تكمل امتداد الخلفية في الجانب الأيمن */}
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

      {/* العمود الأيسر: يثبت اللوجو داخل الموجة الكحلية ويحفظ مساحة الشنطة */}
      <aside className="hidden lg:flex lg:w-[320px] xl:w-92.5 shrink-0 flex-col justify-between relative z-10 pointer-events-none">
        <div className="pt-5 pl-6 pointer-events-auto">
          <BrandLogo variant="light" />
        </div>

        <p className="pb-3 pl-6 text-xs font-bold text-[#1A1D38]/85 pointer-events-auto">
          MultiPOS <span className="font-normal text-slate-600">© 2026. All rights reserved.</span>
        </p>
      </aside>

      {/* الجانب الأيمن: المحتوى العربي بالكامل */}
      <main
        dir="rtl"
        className="flex-1 flex flex-col justify-between px-4 sm:px-8 lg:px-10 py-2.5 relative z-10"
      >
        {/* الشريط العلوي: تحية المستخدم أعلى اليمين */}
        <header className="flex items-center justify-between lg:justify-start w-full">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#DCE1F9] border-2 border-white shadow-sm flex items-center justify-center text-[#2B3270]">
              <User className="w-5 h-5" />
            </div>

            <span className="h-6 w-px bg-slate-300" />

            <div className="text-right leading-tight">
              <p className="text-[11px] font-semibold text-[#646A85]">مرحباً بك</p>
              <p className="text-sm font-extrabold text-[#1A1D38]">
                {storedUser?.name || 'أحمد محمد'}
              </p>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="تسجيل الخروج"
              className="mr-1 p-1.5 rounded-xl text-slate-400 hover:text-red-600 hover:bg-white/80 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:hidden" dir="ltr">
            <BrandLogo variant="dark" />
          </div>
        </header>

        {/* شبكة النقاط الزخرفية على الحافة اليمنى */}
        <div
          aria-hidden="true"
          className="hidden md:grid grid-cols-6 gap-2.5 absolute right-4 top-20 opacity-55 pointer-events-none"
        >
          {Array.from({ length: 24 }).map((_, idx) => (
            <span key={idx} className="w-1.5 h-1.5 rounded-full bg-[#5344D6]" />
          ))}
        </div>

        {/* القسم الأوسط: الخط الزمني + العنوان + البطاقات + زر المتابعة */}
        <section className="w-full max-w-192.5 mx-auto my-auto">
          {/* الخط الزمني للخطوات */}
          <OnboardingStepper currentStep={2} />

          {/* أيقونة المتجر بالخطين الجانبيين والعنوان */}
          <div className="text-center mb-2.5">
            <div className="flex items-center justify-center gap-4">
              <span className="w-20 sm:w-28 h-[1.5px] bg-indigo-300/70 rounded-full" />
              <StoreHeaderIcon />
              <span className="w-20 sm:w-28 h-[1.5px] bg-indigo-300/70 rounded-full" />
            </div>

            <h1 className="text-2xl sm:text-[28px] font-extrabold text-[#1A1D38] mt-0.5">
              ما نوع نشاطك التجاري؟
            </h1>
            <p className="text-xs sm:text-sm font-medium text-[#5A5E78]">
              اختر المجال الأقرب لنشاطك لنجهز لك الأدوات المناسبة.
            </p>
          </div>

          {/* شبكة بطاقات الأنشطة التجارية (2 × 2) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {BUSINESS_TYPES.map(({ id, title, subtitle, Artwork }) => {
              const isSelected = selectedId === id;

              return (
                <button
                  key={id}
                  type="button"
                  disabled={saving}
                  onClick={() => handleSelectCard(id)}
                  className={`group relative rounded-2xl px-4 py-2.5 flex items-center justify-between gap-3 transition-all duration-200 cursor-pointer disabled:opacity-75 ${
                    isSelected
                      ? 'bg-[#ECE8FF]/95 border-2 border-[#5344D6] shadow-[0_12px_28px_-8px_rgba(83,68,214,0.28)] -translate-y-0.5'
                      : 'bg-white/90 backdrop-blur-xs border border-slate-200/90 hover:bg-white hover:border-indigo-300 hover:shadow-md'
                  }`}
                >
                  {/* دائرة الاختيار أعلى يمين البطاقة */}
                  <span
                    className={`absolute top-3 right-3 w-5 h-5 rounded-full border-2 flex items-center justify-center transition ${
                      isSelected ? 'border-[#5344D6] bg-white' : 'border-slate-300 bg-white'
                    }`}
                  >
                    {isSelected && <span className="w-2.5 h-2.5 rounded-full bg-[#5344D6]" />}
                  </span>

                  {/* عنوان ووصف النشاط */}
                  <div className="flex-1 text-center pr-4">
                    <h2 className="text-lg sm:text-[19px] font-extrabold text-[#1A1D38]">
                      {title}
                    </h2>
                    <p className="text-xs sm:text-[13px] font-medium text-[#646A85] mt-0.5">
                      {subtitle}
                    </p>
                  </div>

                  {/* الرسم التوضيحي */}
                  <div className="transition-transform duration-200 group-hover:scale-105">
                    <Artwork />
                  </div>
                </button>
              );
            })}
          </div>

          {/* شريط "نشاط آخر؟ يمكنك تحديده من هنا +" */}
          <div className="mt-2.5">
            {!showCustomInput ? (
              <button
                type="button"
                disabled={saving}
                onClick={handleOpenCustom}
                className="w-full rounded-2xl bg-white/85 hover:bg-white backdrop-blur-xs border border-slate-200/90 hover:border-indigo-300 py-2.5 px-5 flex items-center justify-center gap-3 text-sm font-bold text-[#1A1D38] shadow-xs transition cursor-pointer"
              >
                <span>نشاط آخر؟ يمكنك تحديده من هنا</span>
                <span className="w-6 h-6 rounded-full bg-[#5344D6] text-white flex items-center justify-center shadow-sm">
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
                    placeholder="اكتب نوع نشاطك التجاري (مثال: صيدلية، مكتبة، مستحضرات تجميل...)"
                    value={customBusinessName}
                    onChange={(e) => {
                      setCustomBusinessName(e.target.value);
                      setError('');
                    }}
                    className="w-full text-sm text-right text-[#1A1D38] placeholder:text-slate-400 outline-none"
                  />
                </div>
                <div className="flex items-center gap-2 justify-end">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      setShowCustomInput(false);
                      setSelectedId('clothing');
                      setCustomBusinessName('');
                    }}
                    className="px-3 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-white/70 transition cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleContinue}
                    className="px-4 py-2 rounded-xl bg-[#5344D6] text-white text-xs font-bold flex items-center gap-1.5 hover:opacity-95 transition cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>تأكيد النشاط</span>
                  </button>
                </div>
              </div>
            )}

            {error && (
              <p className="text-center text-xs font-bold text-red-600 mt-1">{error}</p>
            )}
          </div>

          {/* زر المتابعة الرئيسي */}
          <div className="mt-3 flex justify-center">
            <button
              type="button"
              disabled={saving}
              onClick={handleContinue}
              className="w-full max-w-110 bg-linear-to-l from-[#4333BF] via-[#5344D6] to-[#6B5CE7] hover:opacity-95 disabled:opacity-70 disabled:cursor-not-allowed active:scale-[0.99] text-white font-extrabold text-base py-2.5 px-8 rounded-2xl shadow-lg shadow-indigo-500/30 flex items-center justify-center gap-3 transition cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>جاري حفظ النشاط...</span>
                </>
              ) : (
                <>
                  <span>متابعة</span>
                  <span className="w-7 h-7 rounded-full bg-white text-[#4B3EC4] flex items-center justify-center">
                    <ArrowLeft className="w-4 h-4 stroke-[2.6]" />
                  </span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* حقوق الملكية للموبايل */}
        <footer dir="ltr" className="lg:hidden text-center text-xs font-bold text-[#1A1D38]/80 pt-2">
          MultiPOS <span className="font-normal text-slate-500">© 2026. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
}