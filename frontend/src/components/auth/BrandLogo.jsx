import { useId } from 'react';

export default function BrandLogo({ variant = 'light', stacked = false }) {
  const uid = useId().replace(/:/g, '');
  const maskId = `bag-cutout-${uid}`;
  const gradId = `bag-grad-${uid}`;
  const isLight = variant === 'light';

  const BagIcon = (
    <svg
      viewBox="0 0 88 76"
      className={stacked ? 'w-18.5 h-16' : 'w-17 h-14.5 xl:w-19 xl:h-16.5 shrink-0'}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="10" y1="12" x2="74" y2="68" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isLight ? '#8E88FA' : '#6A5AE0'} />
          <stop offset="100%" stopColor={isLight ? '#6B62EE' : '#4B3EC4'} />
        </linearGradient>

        {/* قناع تفريغ مسار الخطوط الجانبية داخل جسم الشنطة */}
        <mask id={maskId}>
          <rect x="0" y="0" width="88" height="76" fill="white" />
          <line x1="14" y1="32" x2="40" y2="32" stroke="black" strokeWidth="6.4" strokeLinecap="round" />
          <line x1="4" y1="40" x2="36" y2="40" stroke="black" strokeWidth="6.4" strokeLinecap="round" />
          <line x1="9" y1="48" x2="44" y2="48" stroke="black" strokeWidth="6.4" strokeLinecap="round" />
          <line x1="16" y1="56" x2="32" y2="56" stroke="black" strokeWidth="6.4" strokeLinecap="round" />
        </mask>
      </defs>

      {/* مقبض الشنطة العلوي */}
      <path
        d="M38 23V16C38 9.8 43.5 5 51 5C58.5 5 64 9.8 64 16V23"
        stroke={`url(#${gradId})`}
        strokeWidth="4.6"
        strokeLinecap="round"
      />

      {/* جسم الشنطة مع التفريغ الجانبي */}
      <rect
        x="27"
        y="21"
        width="48"
        height="47"
        rx="10"
        fill={`url(#${gradId})`}
        mask={`url(#${maskId})`}
      />

      {/* الخطوط الأربعة المتداخلة داخل الجانب الأيسر للشنطة */}
      <rect x="14" y="30.3" width="26" height="3.4" rx="1.7" fill={`url(#${gradId})`} />
      <rect x="4" y="38.3" width="32" height="3.4" rx="1.7" fill={`url(#${gradId})`} />
      <rect x="9" y="46.3" width="35" height="3.4" rx="1.7" fill={`url(#${gradId})`} />
      <rect x="16" y="54.3" width="16" height="3.4" rx="1.7" fill={`url(#${gradId})`} />

      {/* علامة الصح داخل الشنطة */}
      <path
        d="M46 46L51.5 51.5L63.5 39"
        stroke={isLight ? '#2B307A' : '#FFFFFF'}
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

  if (stacked) {
    return (
      <div className="inline-flex flex-col items-center select-none" dir="ltr">
        {BagIcon}
        <span className="text-[40px] sm:text-[45px] font-extrabold tracking-tight leading-none mt-1.5">
          <span className="text-[#1A1D38]">Multi</span>
          <span className="text-[#4F40D4]">POS</span>
        </span>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-3.5 select-none" dir="ltr">
      {BagIcon}
      <div className="flex flex-col items-center text-center">
        <span className="text-[36px] xl:text-[42px] font-extrabold tracking-tight leading-none">
          <span className={isLight ? 'text-white' : 'text-[#1A1D38]'}>Multi</span>
          <span className={isLight ? 'text-[#A6A0FF]' : 'text-[#4F40D4]'}>POS</span>
        </span>
        <span
          className={`text-[11.5px] xl:text-[13px] font-medium mt-1.5 whitespace-nowrap ${
            isLight ? 'text-indigo-100/95' : 'text-slate-500'
          }`}
        >
          Smart Business. Easy Management.
        </span>
      </div>
    </div>
  );
}