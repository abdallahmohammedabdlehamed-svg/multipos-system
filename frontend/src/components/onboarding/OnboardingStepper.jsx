import { Check } from 'lucide-react';

const STEPS = [
  { id: 1, title: 'إنشاء الحساب', shortTitle: 'الحساب' },
  { id: 2, title: 'نوع النشاط', shortTitle: 'النشاط' },
  { id: 3, title: 'إعدادات المتجر', shortTitle: 'الإعدادات' },
  { id: 4, title: 'لوحة الكاشير', shortTitle: 'الكاشير' },
];

export default function OnboardingStepper({ currentStep = 2 }) {
  return (
    <div dir="rtl" className="w-full max-w-165 mx-auto mb-4 sm:mb-5 px-1 sm:px-2">
      <div className="bg-white/80 backdrop-blur-md border border-white/90 rounded-2xl px-2.5 sm:px-7 py-2.5 sm:py-3 shadow-[0_6px_24px_-8px_rgba(75,62,196,0.14)] overflow-x-auto">
        <div className="flex items-center justify-between min-w-0 gap-1 sm:gap-0">
          {STEPS.map((step, index) => {
            const isCompleted = step.id < currentStep;
            const isCurrent = step.id === currentStep;
            const isLast = index === STEPS.length - 1;

            return (
              <div
                key={step.id}
                className={`flex items-center ${isLast ? 'shrink-0' : 'flex-1 min-w-0'}`}
              >
                {/* دائرة الخطوة + العنوان */}
                <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 shrink-0">
                  <div
                    className={`w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[11px] sm:text-sm font-extrabold transition-all shrink-0 ${
                      isCompleted
                        ? 'bg-[#4B3EC4] text-white shadow-sm'
                        : isCurrent
                        ? 'bg-linear-to-l from-[#4535C1] to-[#6355E8] text-white ring-2 sm:ring-4 ring-indigo-500/20 shadow-md'
                        : 'bg-[#EEF1F8] text-[#8E95A9] border border-slate-200'
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.8]" />
                    ) : (
                      step.id
                    )}
                  </div>

                  <div className="leading-tight text-center sm:text-right">
                    <span
                      className={`hidden sm:block text-xs font-extrabold whitespace-nowrap ${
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
                      className={`sm:hidden block text-[10px] font-extrabold whitespace-nowrap ${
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
                  <div className="flex-1 min-w-2 mx-1.5 sm:mx-3 h-[2.5px] rounded-full bg-slate-200 overflow-hidden">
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