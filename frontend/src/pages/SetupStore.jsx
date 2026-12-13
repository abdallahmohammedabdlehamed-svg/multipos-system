import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  LogOut,
  Store,
  Tag,
  Coins,
  Percent,
  Building2,
  Plus,
  Minus,
  Check,
  ArrowRight,
  Loader2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import BrandLogo from '../components/auth/BrandLogo';
import OnboardingStepper from '../components/onboarding/OnboardingStepper';
import { authService } from '../services/authService';
import { storeService } from '../services/storeService';
import { getBusinessConfig } from '../config/businessConfigs';
import { setOnboardingCompleted } from '../utils/onboardingFlow';

const CURRENCIES = [
  { code: 'EGP', label: 'جنيه مصري (EGP)', flag: '🇪🇬' },
  { code: 'SAR', label: 'ريال سعودي (SAR)', flag: '🇸🇦' },
  { code: 'AED', label: 'درهم إماراتي (AED)', flag: '🇦🇪' },
  { code: 'KWD', label: 'دينار كويتي (KWD)', flag: '🇰🇼' },
  { code: 'USD', label: 'دولار أمريكي (USD)', flag: '🇺🇸' },
];

const MAX_BRANCHES = 50;

export default function SetupStore() {
  const navigate = useNavigate();

  const storedUser =
    authService.getUser?.() ||
    JSON.parse(
      localStorage.getItem('multipos_user') ||
        sessionStorage.getItem('multipos_user') ||
        'null'
    );

  const [initialStore] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('multipos_store') || 'null');
    } catch {
      return null;
    }
  });
  const [initialSelected] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem('multipos_selected_business') || 'null'
      );
    } catch {
      return null;
    }
  });

  const [businessType, setBusinessType] = useState(
    initialStore?.business_type || initialSelected?.id || 'clothing'
  );
  const [businessLabel, setBusinessLabel] = useState(
    initialStore?.business_label || initialSelected?.label || 'ملابس وأزياء'
  );

  const config = useMemo(
    () => getBusinessConfig(businessType, businessLabel),
    [businessType, businessLabel]
  );

  const [storeName, setStoreName] = useState(initialStore?.name || '');
  const [saleMode, setSaleMode] = useState(
    initialStore?.settings?.sale_mode || 'retail'
  );
  const [currency, setCurrency] = useState(initialStore?.currency || 'EGP');
  const [taxRate, setTaxRate] = useState(
    initialStore?.tax_rate !== undefined && initialStore?.tax_rate !== null
      ? Number(initialStore.tax_rate)
      : 14
  );
  const [branchesCount, setBranchesCount] = useState(
    initialStore?.branches_count || 1
  );
  const [userToggles, setUserToggles] = useState(
    () => initialStore?.settings || {}
  );
  const [failedImg, setFailedImg] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const activeSidebarImg =
    failedImg === config.sidebarImage
      ? '/onboarding-bg.png'
      : config.sidebarImage;

  const togglesState = useMemo(() => {
    const merged = {};
    config.toggles.forEach((item) => {
      if (userToggles[item.key] !== undefined) {
        merged[item.key] = Boolean(userToggles[item.key]);
      } else {
        merged[item.key] = Boolean(item.defaultValue);
      }
    });
    return merged;
  }, [config, userToggles]);

  const enabledTogglesCount = useMemo(
    () => Object.values(togglesState).filter(Boolean).length,
    [togglesState]
  );

  useEffect(() => {
    let isMounted = true;
    storeService
      .getStore()
      .then((res) => {
        if (!isMounted || !res?.store) return;
        const s = res.store;
        if (s.business_type) setBusinessType(s.business_type);
        if (s.business_label) setBusinessLabel(s.business_label);
        if (s.name) setStoreName(s.name);
        if (s.currency) setCurrency(s.currency);
        if (s.tax_rate !== null && s.tax_rate !== undefined) {
          setTaxRate(Number(s.tax_rate));
        }
        if (s.branches_count) {
          setBranchesCount(
            Math.min(MAX_BRANCHES, Math.max(1, Number(s.branches_count)))
          );
        }
        if (s.settings?.sale_mode) setSaleMode(s.settings.sale_mode);
        if (s.settings && typeof s.settings === 'object') {
          setUserToggles(s.settings);
        }
        localStorage.setItem('multipos_store', JSON.stringify(s));
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, []);

  const handleToggle = (key) => {
    setUserToggles((prev) => ({
      ...prev,
      [key]: !togglesState[key],
    }));
  };

  const handleResetDefaults = () => {
    const defaults = {};
    config.toggles.forEach((item) => {
      defaults[item.key] = Boolean(item.defaultValue);
    });
    setUserToggles(defaults);
    setSaleMode('retail');
    setCurrency('EGP');
    setTaxRate(14);
    setBranchesCount(1);
    setError('');
  };

  const handleCompleteSetup = async (e) => {
    e.preventDefault();

    if (!storeName.trim()) {
      setError('يرجى إدخال اسم المحل أو النشاط التجاري للمتابعة.');
      return;
    }

    const normalizedTax = Math.min(100, Math.max(0, Number(taxRate) || 0));
    const normalizedBranches = Math.min(
      MAX_BRANCHES,
      Math.max(1, Number(branchesCount) || 1)
    );

    setError('');
    setSaving(true);

    const settingsPayload = {
      ...togglesState,
      ...(config.hasSaleMode ? { sale_mode: saleMode } : {}),
    };

    try {
      const res = await storeService.saveStoreSettings({
        name: storeName.trim(),
        business_type: businessType,
        business_label: businessLabel,
        currency,
        tax_rate: normalizedTax,
        branches_count: normalizedBranches,
        settings: settingsPayload,
      });

      if (res?.store) {
        localStorage.setItem('multipos_store', JSON.stringify(res.store));
      }

      const activeUser =
        storedUser ||
        authService.getUser?.() ||
        JSON.parse(
          localStorage.getItem('multipos_user') ||
            sessionStorage.getItem('multipos_user') ||
            'null'
        );

      setOnboardingCompleted(activeUser, true);
      navigate('/pos');
    } catch (err) {
      setError(
        err?.message || 'حدث خطأ أثناء حفظ الإعدادات، يرجى المحاولة مرة أخرى.'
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

  const BadgeIcon = config.BadgeIcon;

  return (
    <div
      dir="ltr"
      className="min-h-screen lg:h-screen w-full bg-linear-to-br from-[#EAEFFA] via-[#F4F6FC] to-[#E3E8FA] flex flex-col lg:flex-row relative overflow-x-hidden lg:overflow-hidden"
    >
      {/* صورة الخلفية الجانبية */}
      <div className="hidden lg:block fixed inset-y-0 left-0 h-screen aspect-square max-w-[44vw] pointer-events-none select-none z-0">
        <img
          src={activeSidebarImg}
          onError={() => setFailedImg(config.sidebarImage)}
          alt=""
          className="w-full h-full object-cover object-left"
          style={{
            WebkitMaskImage:
              'linear-gradient(to right, black 62%, transparent 98%)',
            maskImage: 'linear-gradient(to right, black 62%, transparent 98%)',
          }}
        />
      </div>

      {/* موجة كحلية أعلى اليسار */}
      <svg
        aria-hidden="true"
        className="hidden lg:block fixed top-0 left-0 w-105 xl:w-118.75 h-43.75 pointer-events-none select-none z-1"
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
          fill="url(#setupLogoWave)"
        />
        <defs>
          <linearGradient
            id="setupLogoWave"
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

      {/* العمود الأيسر */}
      <aside className="hidden lg:flex lg:w-82.5 xl:w-73.75 shrink-0 flex-col justify-between relative z-10 pointer-events-none">
        <div className="pt-5 pl-6 pointer-events-auto">
          <BrandLogo variant="light" />
        </div>

        <div dir="rtl" className="self-end -ml-8 mt-4 pointer-events-auto">
          <div className="bg-white/95 backdrop-blur-md border border-indigo-100 shadow-lg shadow-indigo-900/10 rounded-2xl px-4 py-2.5 flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#ECE8FF] text-[#4B3EC4] flex items-center justify-center shrink-0">
              <BadgeIcon className="w-6 h-6" />
            </div>
            <div className="text-right">
              <p className="text-[11px] font-semibold text-[#646A85]">
                المجال المختار:
              </p>
              <p className="text-sm font-extrabold text-[#1A1D38]">
                {config.badgeLabel}
              </p>
            </div>
          </div>
        </div>

        <div className="px-5 pb-4 space-y-2.5 pointer-events-auto">
          <div
            dir="rtl"
            className="rounded-2xl bg-white/88 backdrop-blur-md border border-white shadow-md p-4"
          >
            <h3 className="text-xs font-extrabold text-[#1A1D38] mb-2.5">
              {config.featuresTitle}
            </h3>
            <ul className="space-y-1.5">
              {config.featuresList.map((feature, idx) => (
                <li
                  key={idx}
                  className="flex items-center gap-2 text-xs font-semibold text-[#3C415C]"
                >
                  <span className="w-4 h-4 rounded-full bg-[#5344D6] text-white flex items-center justify-center shrink-0">
                    <Check className="w-2.5 h-2.5 stroke-3" />
                  </span>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="pl-1 text-xs font-bold text-[#1A1D38]/85">
            MultiPOS{' '}
            <span className="font-normal text-slate-600">
              © 2026. All rights reserved.
            </span>
          </p>
        </div>
      </aside>

      {/* الجانب الأيمن */}
      <main
        dir="rtl"
        className="flex-1 flex flex-col justify-between px-3.5 sm:px-8 lg:px-10 py-3 sm:py-4 lg:py-6 relative z-10 overflow-y-auto lg:overflow-hidden"
      >
        {/* الشريط العلوي */}
        <header className="flex items-center justify-between lg:justify-start gap-2 w-full shrink-0">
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

          <div className="lg:hidden shrink-0" dir="ltr">
            <BrandLogo variant="dark" />
          </div>
        </header>

        {/* القسم الأوسط */}
        <section className="w-full max-w-205 mx-auto my-auto py-2">
          <OnboardingStepper currentStep={3} />

          <div className="text-center mb-2.5">
            <h1 className="text-xl sm:text-[26px] font-extrabold text-[#1A1D38]">
              {config.pageTitle}
            </h1>
            <p className="text-xs sm:text-sm font-medium text-[#5A5E78] mt-0.5">
              أكمل بعض البيانات الأساسية لتجهيز نظامك حسب نشاطك
            </p>
          </div>

          <form
            onSubmit={handleCompleteSetup}
            className="bg-white/95 backdrop-blur-md rounded-3xl border border-white shadow-xl shadow-indigo-950/5 p-3.5 sm:px-5 sm:py-3.5 space-y-2.5 mb-2"
          >
            {/* شريط معاينة سريعة وإعادة ضبط */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F6F7FC] border border-slate-200/70 rounded-2xl px-3 py-1.5 text-[11px]">
              <div className="flex flex-wrap items-center gap-2 font-bold text-[#4B3EC4]">
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{config.badgeLabel}</span>
                </span>
                <span className="text-slate-300">•</span>
                <span className="text-[#1A1D38]">
                  العملة: {currency} | الضريبة: {Number(taxRate) || 0}%
                </span>
                <span className="text-slate-300">•</span>
                <span className="text-emerald-700">
                  المزايا المفعّلة: {enabledTogglesCount}/{config.toggles.length}
                </span>
              </div>

              <button
                type="button"
                onClick={handleResetDefaults}
                className="inline-flex items-center gap-1 text-[#5A5E78] hover:text-[#4B3EC4] font-extrabold transition cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>استعادة الافتراضي</span>
              </button>
            </div>

            {/* الصف الأول */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-[#F6F7FC] border border-slate-200/80 p-2.5 sm:p-3">
                <label className="flex items-center gap-1.5 text-xs font-extrabold text-[#1A1D38] mb-1.5">
                  <Store className="w-4 h-4 text-[#5344D6]" />
                  <span>اسم المحل التجاري</span>
                  <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-2 bg-white rounded-xl px-3 py-2 border border-slate-200 focus-within:border-[#5344D6] transition">
                  <Store className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={storeName}
                    onChange={(e) => {
                      setStoreName(e.target.value);
                      setError('');
                    }}
                    placeholder={config.namePlaceholder}
                    className="w-full text-sm font-semibold text-[#1A1D38] placeholder:text-slate-400 outline-none"
                  />
                </div>
              </div>

              {config.hasSaleMode ? (
                <div className="rounded-2xl bg-[#F6F7FC] border border-slate-200/80 p-2.5 sm:p-3">
                  <label className="flex items-center gap-1.5 text-xs font-extrabold text-[#1A1D38] mb-1.5">
                    <Tag className="w-4 h-4 text-[#5344D6]" />
                    <span>نوع البيع</span>
                    <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'retail', label: 'بالقطعة' },
                      { id: 'wholesale', label: 'بالجملة' },
                    ].map((mode) => {
                      const active = saleMode === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setSaleMode(mode.id)}
                          className={`py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 border transition cursor-pointer ${
                            active
                              ? 'bg-[#ECE8FF] border-[#5344D6] text-[#4B3EC4]'
                              : 'bg-white border-slate-200 text-[#5A5E78] hover:border-indigo-300'
                          }`}
                        >
                          <span
                            className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                              active
                                ? 'bg-[#5344D6] text-white'
                                : 'border border-slate-300'
                            }`}
                          >
                            {active && (
                              <Check className="w-2.5 h-2.5 stroke-3" />
                            )}
                          </span>
                          <span>{mode.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-[#F6F7FC] border border-slate-200/80 p-2.5 sm:p-3">
                  <label className="flex items-center gap-1.5 text-xs font-extrabold text-[#1A1D38] mb-1.5">
                    <Coins className="w-4 h-4 text-[#5344D6]" />
                    <span>العملة الأساسية</span>
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full bg-white rounded-xl px-3 py-2 border border-slate-200 text-sm font-bold text-[#1A1D38] outline-none focus:border-[#5344D6] cursor-pointer"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.flag} {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* مفاتيح التفعيل */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {config.toggles.map(({ key, title, subtitle, Icon }) => {
                const isEnabled = Boolean(togglesState[key]);
                return (
                  <div
                    key={key}
                    onClick={() => handleToggle(key)}
                    className={`rounded-2xl px-3.5 py-2.5 border flex items-center justify-between gap-3 transition cursor-pointer select-none ${
                      isEnabled
                        ? 'bg-[#F5F3FF] border-indigo-200/90'
                        : 'bg-[#F8F9FC] border-slate-200/75 opacity-85'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition ${
                          isEnabled
                            ? 'bg-[#5344D6] text-white shadow-xs'
                            : 'bg-slate-200/80 text-slate-500'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-[13px] font-extrabold text-[#1A1D38] leading-snug">
                          {title}
                        </h3>
                        <p className="text-[11px] font-medium text-[#646A85] leading-snug">
                          {subtitle}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={isEnabled}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggle(key);
                      }}
                      className={`w-11 h-6 rounded-full p-0.5 transition-colors duration-200 shrink-0 cursor-pointer ${
                        isEnabled ? 'bg-[#5344D6]' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                          isEnabled ? '-translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* الصف السفلي المشترك */}
            <div
              className={`grid grid-cols-1 gap-2 ${
                config.hasSaleMode ? 'md:grid-cols-3' : 'md:grid-cols-2'
              }`}
            >
              {config.hasSaleMode && (
                <div className="rounded-2xl bg-[#F6F7FC] border border-slate-200/80 px-3.5 py-2 flex flex-col justify-center">
                  <label className="flex items-center gap-1.5 text-xs font-extrabold text-[#1A1D38] mb-1">
                    <Coins className="w-3.5 h-3.5 text-[#5344D6]" />
                    <span>العملة الأساسية</span>
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full bg-white rounded-xl px-2.5 py-1.5 border border-slate-200 text-xs font-bold text-[#1A1D38] outline-none focus:border-[#5344D6] cursor-pointer"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.flag} {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="rounded-2xl bg-[#F6F7FC] border border-slate-200/80 px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-[#ECE8FF] text-[#5344D6] flex items-center justify-center shrink-0">
                    <Percent className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#1A1D38]">
                      نسبة الضريبة (%)
                    </p>
                    <p className="text-[10px] font-medium text-[#646A85] truncate">
                      ضريبة القيمة المضافة
                    </p>
                  </div>
                </div>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                  className="w-20 bg-white rounded-xl py-1.5 px-2.5 border border-slate-200 text-center text-sm font-extrabold text-[#1A1D38] outline-none focus:border-[#5344D6] shrink-0"
                />
              </div>

              <div className="rounded-2xl bg-[#F6F7FC] border border-slate-200/80 px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-[#ECE8FF] text-[#5344D6] flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#1A1D38]">
                      عدد الفروع (اختياري)
                    </p>
                    <p className="text-[10px] font-medium text-[#646A85] truncate">
                      إضافة فروع لاحقاً من الإدارة
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 bg-white rounded-xl px-2 py-1 border border-slate-200 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setBranchesCount((prev) => Math.max(1, prev - 1))
                    }
                    className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-indigo-100 text-[#1A1D38] flex items-center justify-center transition cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-6 text-center text-sm font-extrabold text-[#1A1D38]">
                    {branchesCount}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setBranchesCount((prev) =>
                        Math.min(MAX_BRANCHES, prev + 1)
                      )
                    }
                    className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-indigo-100 text-[#1A1D38] flex items-center justify-center transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {error && (
              <p className="text-center text-xs font-bold text-red-600">
                {error}
              </p>
            )}

            {/* أزرار التنقل */}
            <div className="pt-1 flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => navigate('/')}
                className="w-full sm:w-44 py-2.5 px-5 rounded-2xl border-2 border-[#5344D6]/30 bg-white hover:bg-[#F5F3FF] text-[#4B3EC4] font-extrabold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <ArrowRight className="w-4 h-4 stroke-[2.6]" />
                <span>رجوع</span>
              </button>

              <button
                type="submit"
                disabled={saving}
                className="flex-1 w-full bg-linear-to-l from-[#4333BF] via-[#5344D6] to-[#6B5CE7] hover:opacity-95 disabled:opacity-70 active:scale-[0.99] text-white font-extrabold text-sm sm:text-base py-3 px-6 rounded-2xl shadow-lg shadow-indigo-500/30 flex items-center justify-center gap-3 transition cursor-pointer"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>جاري تجهيز النظام...</span>
                  </>
                ) : (
                  <>
                    <span className="w-6 h-6 rounded-full bg-white text-[#4B3EC4] flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5 stroke-3" />
                    </span>
                    <span>إكمال الإعدادات</span>
                  </>
                )}
              </button>
            </div>
          </form>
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