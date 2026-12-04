import { ShieldCheck, Headset, Cloud, TrendingUp } from 'lucide-react';
import BrandLogo from '../components/auth/BrandLogo';
import posBanner from '../assets/pos-banner.png';

const FEATURES = [
  { icon: TrendingUp, title: 'تقارير تفصيلية', subtitle: 'ومحدثة' },
  { icon: Cloud, title: 'إدارة مرنة', subtitle: 'من أي مكان' },
  { icon: Headset, title: 'دعم فني', subtitle: 'متواصل' },
  { icon: ShieldCheck, title: 'أمان عالي', subtitle: 'وموثوقية' },
];

export default function AuthLayout({ children, bannerTitle, bannerSubtitle }) {
  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-[#F5F6FF] via-[#ECEEFE] to-[#E3E7FC] relative overflow-x-hidden flex items-center">
      {/* مسارات القص المنحنية بحيث يمتد البانر والموجة السفلية خلف الفورم بالكامل */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          {/* المنحنى الرئيسي للبانر: يمتد خلف الفورم من الأعلى للأسفل بدون أي فراغ */}
          <clipPath id="pos-banner-curve" clipPathUnits="objectBoundingBox">
            <path d="M 0,0.115 C 0.06,0.04 0.13,0.01 0.22,0 L 0.635,0 C 0.585,0.08 0.558,0.16 0.552,0.25 L 0.552,0.855 C 0.505,0.885 0.445,0.932 0.365,0.932 C 0.27,0.932 0.18,0.895 0.08,0.875 C 0.04,0.865 0.015,0.85 0,0.83 Z" />
          </clipPath>

          {/* الموجة البنفسجية الفاتحة أسفل البانر: تمتد بانسيابية خلف أسفل يسار الفورم */}
          <clipPath id="pos-banner-underwave" clipPathUnits="objectBoundingBox">
            <path d="M 0,0.78 L 0.56,0.78 L 0.56,0.925 C 0.51,0.91 0.455,0.90 0.405,0.922 C 0.35,0.946 0.26,0.94 0.16,0.925 C 0.08,0.915 0.03,0.92 0,0.89 Z" />
          </clipPath>
        </defs>
      </svg>

      {/* القسم الأيسر: البانر المنحني الكامل */}
      <div className="hidden lg:block fixed inset-0 w-full h-full select-none pointer-events-none">
        {/* الطبقة البنفسجية الفاتحة أسفل الموجة */}
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#A598F7] via-[#BEB4FB] to-[#D8D2FE]"
          style={{ clipPath: 'url(#pos-banner-underwave)' }}
        />

        {/* الحاوية الرئيسية المقصوصة بالحدود المنحنية */}
        <div
          className="absolute inset-0 bg-[#2C317A] overflow-hidden"
          style={{ clipPath: 'url(#pos-banner-curve)' }}
        >
          {/* صورة الكاشير والطابعة والنبات بعرض 55.5% لتمتد خلف الفورم */}
          <div className="absolute inset-y-0 left-0 w-[55.5%] h-full">
            <img
              src={posBanner}
              alt="نظام نقاط البيع MultiPOS"
              className="absolute inset-0 w-full h-full object-cover object-[42%_55%]"
            />

            {/* تدرج علوي لدمج خلفية الشعار والعنوان بنعومة */}
            <div
              className="absolute inset-x-0 top-0 h-[48%]"
              style={{
                background:
                  'linear-gradient(180deg, rgba(40, 44, 114, 0.96) 0%, rgba(44, 49, 122, 0.88) 48%, rgba(44, 49, 122, 0.35) 78%, rgba(44, 49, 122, 0) 100%)',
              }}
            />

            {/* تدرج سفلي على واجهة الطاولة لإبراز المميزات الأربع */}
            <div
              className="absolute inset-x-0 bottom-0 h-[44%]"
              style={{
                background:
                  'linear-gradient(0deg, rgba(50, 54, 134, 0.98) 0%, rgba(72, 75, 160, 0.92) 50%, rgba(92, 95, 178, 0.45) 80%, rgba(92, 95, 178, 0) 100%)',
              }}
            />

            {/* التموج الشفاف في الزاوية العلوية اليسرى */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute top-0 left-0 w-[45%] h-[19%] pointer-events-none"
            >
              <path d="M 0,0 L 100,0 C 72,48 36,80 0,100 Z" fill="rgba(218, 214, 255, 0.32)" />
            </svg>
          </div>

          {/* محتوى الشعار والعناوين والمميزات الأربع مثبت على اليسار (left-0) */}
          <div className="absolute inset-y-0 left-0 z-10 w-[52.3%] h-full flex flex-col justify-between pt-7 xl:pt-9 pb-[16vh] px-6 xl:px-10 text-white">
            {/* الشعار والعنوان الترحيبي */}
            <div className="flex flex-col items-center text-center">
              <BrandLogo variant="light" />
              <h1 className="text-[28px] xl:text-[38px] font-extrabold mt-4 tracking-tight leading-tight drop-shadow-sm">
                {bannerTitle}
              </h1>
              <p className="text-indigo-100/95 text-sm xl:text-[17px] mt-1.5 font-medium">
                {bannerSubtitle}
              </p>
            </div>

            {/* المميزات الأربع مع خطوط فصل رأسية متمركزة في المنتصف */}
            <div className="grid grid-cols-4 items-center">
              {FEATURES.map(({ icon: Icon, title, subtitle }, index) => (
                <div
                  key={title}
                  className="relative flex flex-col items-center text-center px-2"
                >
                  {index < FEATURES.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1/2 -translate-y-1/2 w-[1px] h-14 bg-white/25"
                    />
                  )}

                  <div className="w-10 h-10 xl:w-11 xl:h-11 rounded-full bg-white/15 backdrop-blur-xs border border-white/35 flex items-center justify-center mb-2 shadow-sm">
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-[11px] xl:text-xs font-bold leading-snug">{title}</span>
                  <span className="text-[11px] xl:text-xs text-indigo-100/90 leading-snug mt-0.5">
                    {subtitle}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* حقوق النشر أسفل اليسار */}
      <footer
        className="hidden lg:block fixed bottom-3.5 left-8 z-20 text-xs text-slate-500 font-medium"
        dir="ltr"
      >
        <span className="font-bold text-[#3B389C]">MultiPOS</span> © 2026. All rights reserved.
      </footer>

      {/* القسم الأيمن: كارت تسجيل الدخول / إنشاء الحساب يغطي الحافة اليمنى للبانر */}
      <div className="relative z-30 w-full flex justify-center lg:justify-start px-4 sm:px-8 lg:pr-[3.2%] py-6">
        <div className="w-full max-w-[490px] lg:max-w-none lg:w-[44.5%] bg-white rounded-[32px] shadow-[0_20px_55px_rgba(44,49,122,0.12)] border border-white p-7 sm:p-9">
          {children}
        </div>
      </div>
    </div>
  );
}