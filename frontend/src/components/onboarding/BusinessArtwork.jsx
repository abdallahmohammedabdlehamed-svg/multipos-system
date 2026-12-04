export function StoreHeaderIcon() {
  return (
    <svg className="w-12 h-12 sm:w-14 sm:h-14 shrink-0" viewBox="0 0 64 64" fill="none">
      <defs>
        <linearGradient id="storeGrad" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7C6EF6" />
          <stop offset="100%" stopColor="#4B3EC4" />
        </linearGradient>
      </defs>
      <path
        d="M14 14C14 11.7909 15.7909 10 18 10H46C48.2091 10 50 11.7909 50 14L54 24C54 27.3137 51.3137 30 48 30C45.7909 30 43.8615 28.8044 42.8205 27.0226C41.7795 28.8044 39.8501 30 37.641 30C35.4319 30 33.5025 28.8044 32.4615 27.0226C31.4205 28.8044 29.4911 30 27.2821 30C25.0729 30 23.1436 28.8044 22.1026 27.0226C21.0615 28.8044 19.1322 30 16.9231 30C13.6094 30 10.9231 27.3137 10.9231 24L14 14Z"
        fill="url(#storeGrad)"
      />
      <path d="M22 10L20 24M32 10V24M42 10L44 24" stroke="white" strokeWidth="2.2" strokeLinecap="round" opacity="0.75" />
      <path
        d="M16 32V50C16 51.6569 17.3431 53 19 53H45C46.6569 53 48 51.6569 48 50V32"
        stroke="url(#storeGrad)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <rect x="22" y="37" width="10" height="16" rx="2" fill="url(#storeGrad)" />
      <rect x="35" y="37" width="8" height="8" rx="2" stroke="url(#storeGrad)" strokeWidth="2.5" />
      <path d="M12 53H52" stroke="url(#storeGrad)" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

export function SupermarketArtwork() {
  return (
    <svg className="w-28 h-24 sm:w-32 sm:h-24 shrink-0" viewBox="0 0 140 105" fill="none">
      <ellipse cx="70" cy="96" rx="46" ry="5" fill="#CBD5E1" opacity="0.6" />
      <rect x="42" y="16" width="11" height="34" rx="5.5" transform="rotate(-14 42 16)" fill="#EAB308" />
      <rect x="54" y="14" width="16" height="34" rx="2.5" fill="#3B82F6" />
      <rect x="57" y="20" width="10" height="8" rx="1" fill="#DBEAFE" />
      <rect x="72" y="18" width="14" height="30" rx="4" fill="#F97316" />
      <rect x="76" y="13" width="6" height="5" rx="1" fill="#EA580C" />
      <circle cx="92" cy="30" r="10" fill="#22C55E" />
      <circle cx="85" cy="36" r="8" fill="#16A34A" />
      <circle cx="52" cy="40" r="7" fill="#EF4444" />
      <circle cx="66" cy="42" r="7" fill="#FACC15" />
      <path d="M26 24H37L46 66H98L106 34H40" stroke="#475569" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="#F8FAFC" fillOpacity="0.45" />
      <path d="M43 44H103M45 55H100M56 34L59 66M72 34L73 66M88 34L86 66" stroke="#64748B" strokeWidth="1.6" />
      <path d="M21 24H30" stroke="#2563EB" strokeWidth="4" strokeLinecap="round" />
      <path d="M46 66L43 76H98" stroke="#475569" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="49" cy="84" r="5.5" fill="#1E293B" />
      <circle cx="49" cy="84" r="2" fill="#94A3B8" />
      <circle cx="91" cy="84" r="5.5" fill="#1E293B" />
      <circle cx="91" cy="84" r="2" fill="#94A3B8" />
    </svg>
  );
}

export function ClothingArtwork() {
  return (
    <svg className="w-28 h-24 sm:w-32 sm:h-24 shrink-0" viewBox="0 0 140 105" fill="none">
      <ellipse cx="72" cy="96" rx="52" ry="5" fill="#CBD5E1" opacity="0.6" />
      <path d="M28 16H116" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
      <path d="M32 16V93M112 16V93" stroke="#334155" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M24 93H40M104 93H120" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
      <path d="M43 16C43 12 46 12 46 16M58 16C58 12 61 12 61 16M73 16C73 12 76 12 76 16M88 16C88 12 91 12 91 16M101 16C101 12 104 12 104 16" stroke="#64748B" strokeWidth="1.8" />
      <path d="M36 23L44 19L53 23L55 58H34L36 23Z" fill="#3B66D4" />
      <path d="M44 19V58" stroke="#1E40AF" strokeWidth="1.2" />
      <path d="M51 23L59 19L68 23L70 60H49L51 23Z" fill="#6096E6" />
      <path d="M66 23L74 19L83 23L85 60H64L66 23Z" fill="#E8DCCB" />
      <path d="M81 23L89 19L98 23L100 62H79L81 23Z" fill="#232B52" />
      <path d="M95 23L102 19L109 23L110 58H94L95 23Z" fill="#94A3B8" />
      <g transform="translate(14, 56)">
        <path d="M10 10C10 5 18 5 18 10" stroke="#4B3EC4" strokeWidth="2.2" fill="none" />
        <rect x="4" y="10" width="20" height="26" rx="3" fill="#6355E8" />
        <path d="M24 10L29 13V36L24 36V10Z" fill="#4333BF" />
      </g>
    </svg>
  );
}

export function ElectronicsArtwork() {
  return (
    <svg className="w-28 h-24 sm:w-32 sm:h-24 shrink-0" viewBox="0 0 140 105" fill="none">
      <ellipse cx="70" cy="94" rx="50" ry="5.5" fill="#CBD5E1" opacity="0.65" />
      <g transform="translate(14, 20)">
        <rect x="8" y="4" width="64" height="44" rx="4" fill="#1E293B" />
        <rect x="12" y="8" width="56" height="36" rx="2" fill="url(#screenGrad)" />
        <path d="M2 48H78L74 54H6L2 48Z" fill="#475569" />
      </g>
      <g transform="translate(76, 30)">
        <path d="M10 26C10 12 42 12 42 26" stroke="#1E293B" strokeWidth="5" strokeLinecap="round" />
        <rect x="5" y="22" width="9" height="18" rx="4.5" fill="#334155" />
        <rect x="38" y="22" width="9" height="18" rx="4.5" fill="#334155" />
      </g>
      <g transform="translate(56, 38)">
        <rect x="0" y="0" width="24" height="44" rx="4.5" fill="#0F172A" />
        <rect x="2.5" y="3.5" width="19" height="37" rx="2.5" fill="url(#phoneGrad)" />
        <rect x="9" y="5" width="6" height="1.5" rx="0.75" fill="#0F172A" />
      </g>
      <defs>
        <linearGradient id="screenGrad" x1="12" y1="8" x2="68" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#312E81" />
          <stop offset="100%" stopColor="#4F46E5" />
        </linearGradient>
        <linearGradient id="phoneGrad" x1="2" y1="3" x2="21" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function CafeArtwork() {
  return (
    <svg className="w-28 h-24 sm:w-32 sm:h-24 shrink-0" viewBox="0 0 140 105" fill="none">
      <ellipse cx="72" cy="93" rx="50" ry="6" fill="#CBD5E1" opacity="0.65" />
      <g transform="translate(54, 18)">
        <circle cx="34" cy="8" r="4.5" fill="#94A3B8" />
        <path d="M6 42C6 24 18 12 34 12C50 12 62 24 62 42H6Z" fill="url(#silverDome)" />
        <path d="M16 36C18 24 25 18 33 17" stroke="white" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
        <rect x="2" y="42" width="64" height="5" rx="2.5" fill="#64748B" />
      </g>
      <g transform="translate(16, 36)">
        <ellipse cx="32" cy="46" rx="28" ry="7" fill="#E2E8F0" />
        <ellipse cx="32" cy="44" rx="24" ry="5" fill="#F8FAFC" />
        <path d="M50 20C58 20 58 34 49 34" stroke="#CBD5E1" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M12 16H52L48 37C47 42 42 45 32 45C22 45 17 42 16 37L12 16Z" fill="#F1F5F9" />
        <ellipse cx="32" cy="16" rx="20" ry="5.5" fill="#9A5B25" />
        <path d="M26 16C29 13 35 13 38 16C35 19 29 19 26 16Z" fill="#FDE68A" opacity="0.85" />
      </g>
      <defs>
        <linearGradient id="silverDome" x1="6" y1="12" x2="62" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E2E8F0" />
          <stop offset="50%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
      </defs>
    </svg>
  );
}