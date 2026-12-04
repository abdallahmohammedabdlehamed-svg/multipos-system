import { Check } from 'lucide-react';

const STEPS = [
  { id: 1, title: 'إنشاء الحساب', shortTitle: 'الحساب' },
  { id: 2, title: 'نوع النشاط', shortTitle: 'النشاط' },
  { id: 3, title: 'إعدادات المتجر', shortTitle: 'الإعدادات' },
  { id: 4, title: 'لوحة الكاشير', shortTitle: 'الكاشير' },
];

export default function OnboardingStepper({ currentStep = 2 }) {
  return (
    <div className="w-full max-w-165 mx-auto mb-5 px-2">
      <div className="bg-white/75 backdrop-blur-md border border-white/90 rounded-2xl px-4 sm:px-7 py-3 shadow-[0_6px_24px_-8px_rgba(75,62,196,0.14)]">
        <div className="flex items-center justify-between">
          {STEPS.map((step, index) => {
            const isCompleted = step.id < currentStep;
            const isCurrent = step.id === currentStep;
            const isLast = index === STEPS.length - 1;

            return (
              <div key={step.id} className="flex items-center flex-1 last:flex-none">
                {/* دائرة الخطوة + العنوان */}
                <div className="flex items-center gap-2 shrink-0">
                  <div
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs sm:text-sm font-extrabold transition-all ${
                      isCompleted
                        ? 'bg-[#4B3EC4] text-white shadow-sm'
                        : isCurrent
                        ? 'bg-linear-to-l from-[#4535C1] to-[#6355E8] text-white ring-4 ring-indigo-500/20 shadow-md'
                        : 'bg-[#EEF1F8] text-[#8E95A9] border border-slate-200'
                    }`}
                  >
                    {isCompleted ? <Check className="w-4 h-4 stroke-[2.8]" /> : step.id}
                  </div>

                  <div className="leading-tight text-right">
                    <span
                      className={`hidden sm:block text-xs font-extrabold ${
                        isCurrent
                          ? 'text-[#1A1D38]'
                          : isCompleted
                          ? 'text-[#4B3EC4]'
                          : 'text-[#8E95A9]'
                      }`}
                    >
                      {step.title}
                    </span>
                    <span
                      className={`sm:hidden text-[11px] font-extrabold ${
                        isCurrent
                          ? 'text-[#1A1D38]'
                          : isCompleted
                          ? 'text-[#4B3EC4]'
                          : 'text-[#8E95A9]'
                      }`}
                    >
                      {step.shortTitle}
                    </span>
                  </div>
                </div>

                {/* خط الربط بين الخطوات */}
                {!isLast && (
                  <div className="flex-1 mx-2 sm:mx-3 h-[2.5px] rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isCompleted
                          ? 'w-full bg-[#4B3EC4]'
                          : isCurrent
                          ? 'w-1/2 bg-linear-to-l from-[#4B3EC4] to-indigo-300'
                          : 'w-0'
                      }`}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}