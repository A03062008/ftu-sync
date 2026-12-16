import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, ArrowLeft, Sparkles, Check } from 'lucide-react';
import { TOTAL_STEPS } from '../data/demoData';

const STEPS_META = [
  { id: 1, short: 'Xác thực' },
  { id: 2, short: 'Hồ sơ' },
  { id: 3, short: 'Hộp mù' },
  { id: 4, short: 'Giải mật' },
  { id: 5, short: 'Kèo 18p' },
];

export default function AppShell({
  step,
  onReset,
  onBack,
  onGoToPreviousStep,
  children,
}) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [step]);

  return (
    <div className="min-h-dvh w-full bg-[#FAF8F6] text-[#1F2937] flex flex-col overflow-x-clip">
      {/* Sticky Desktop-First Horizontal Header */}
      <header className="sticky top-0 z-30 w-full bg-[#FAF8F6]/90 backdrop-blur-md border-b border-[#1F2937]/[0.07]">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Left: Brand Logo */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#9B1C2E] text-white flex items-center justify-center shadow-sm shadow-[#9B1C2E]/25 shrink-0">
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
            <div className="leading-none">
              <div className="text-[14.5px] sm:text-[17px] font-extrabold tracking-tight text-[#1F2937] whitespace-nowrap">
                FTU <span className="text-[#9B1C2E]">Blind-Sync</span>
              </div>
              <div className="hidden sm:block text-[10.5px] font-medium text-[#6B7280] mt-0.5 whitespace-nowrap">
                Kết nối có bảo chứng
              </div>
            </div>
          </div>

          {/* Center: Step 1 -> Step 5 Progress Indicator (Desktop >= 768px; strict anti-skip) */}
          <nav
            aria-label="Tiến trình 5 bước"
            className="hidden md:flex items-center gap-1 lg:gap-1.5 flex-1 justify-center"
          >
            {STEPS_META.map((item, idx) => {
              const isCompleted = item.id < step;
              const isCurrent = item.id === step;
              const isLockedFuture = item.id > step;

              return (
                <div
                  key={item.id}
                  className="flex items-center gap-1 lg:gap-1.5 shrink-0"
                >
                  <button
                    type="button"
                    disabled={!isCompleted}
                    aria-current={isCurrent ? 'step' : undefined}
                    aria-disabled={isLockedFuture ? 'true' : undefined}
                    title={
                      isCompleted
                        ? `Quay lại Bước ${item.id}: ${item.short}`
                        : isLockedFuture
                          ? 'Hoàn thành bước hiện tại để mở khóa bước tiếp theo'
                          : `Đang ở Bước ${item.id}: ${item.short}`
                    }
                    onClick={() => {
                      if (isCompleted && onGoToPreviousStep) {
                        onGoToPreviousStep(item.id);
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-2 lg:px-2.5 py-1 rounded-full text-[11px] lg:text-[11.5px] font-semibold whitespace-nowrap transition-all ${
                      isCurrent
                        ? 'bg-[#9B1C2E] text-white shadow-sm shadow-[#9B1C2E]/25 cursor-default'
                        : isCompleted
                          ? 'bg-[#FDF2F4] text-[#9B1C2E] border border-[#F5CFD6] hover:bg-[#FCE4E8] cursor-pointer'
                          : 'bg-white text-[#9CA3AF] border border-[#1F2937]/[0.07] opacity-75 cursor-not-allowed'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0 ${
                        isCurrent
                          ? 'bg-white/20 text-white'
                          : isCompleted
                            ? 'bg-[#9B1C2E] text-white'
                            : 'bg-[#FAF8F6] text-[#9CA3AF]'
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      ) : (
                        item.id
                      )}
                    </span>
                    <span>{item.short}</span>
                  </button>

                  {idx < STEPS_META.length - 1 ? (
                    <div className="w-2.5 lg:w-4 h-[2px] rounded-full bg-[#1F2937]/[0.08] overflow-hidden shrink-0">
                      <motion.div
                        initial={false}
                        animate={{ width: item.id < step ? '100%' : '0%' }}
                        transition={{ duration: 0.25 }}
                        className="h-full bg-[#9B1C2E]/60"
                      />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </nav>

          {/* Compact Step Pill on Mobile & Small Tablet (< 768px, specifically < 640px) */}
          <div className="flex md:hidden items-center shrink-0">
            <span className="inline-flex items-center text-[11px] font-bold text-[#9B1C2E] bg-[#FDF2F4] border border-[#F5CFD6] px-2.5 py-0.5 rounded-full whitespace-nowrap">
              Bước {step}/{TOTAL_STEPS}
            </span>
          </div>

          {/* Right: Reset Demo */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onReset}
              title="Đặt lại toàn bộ dữ liệu demo về Bước 1"
              className="inline-flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-[12px] font-semibold text-[#6B7280] hover:text-[#9B1C2E] bg-white hover:bg-[#FDF2F4] border border-[#1F2937]/10 hover:border-[#F5CFD6] px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full transition-all active:scale-95 cursor-pointer shadow-[0_1px_2px_rgba(0,0,0,0.03)] whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span>Reset Demo</span>
            </button>
          </div>
        </div>

        {/* Mobile/Tablet sleek linear progress bar under header */}
        <div className="md:hidden h-1 w-full bg-[#1F2937]/[0.06]">
          <motion.div
            initial={false}
            animate={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            className="h-full bg-[#9B1C2E]"
          />
        </div>
      </header>

      {/* Centered Wide Web-App Content Container */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {step > 1 && onBack ? (
          <div className="mb-4">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#6B7280] hover:text-[#9B1C2E] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quay lại Bước {step - 1}</span>
            </button>
          </div>
        ) : null}

        {children}
      </main>
    </div>
  );
}
