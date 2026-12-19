import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check } from 'lucide-react';
import { TOTAL_STEPS } from '../../data/demoData';
import { EASE_STANDARD, SPRING_POP } from '../../utils/motion';

export const STEP_ITEMS = [
  { id: 1, title: 'Xác thực', subtitle: 'Email FTU' },
  { id: 2, title: 'Hồ sơ', subtitle: 'Chủ đề · giờ rảnh' },
  { id: 3, title: 'Ghép cặp', subtitle: 'Tìm người trùng nhịp' },
  { id: 4, title: 'Mở lời', subtitle: 'Trò chuyện ẩn danh' },
  { id: 5, title: 'Hẹn gặp', subtitle: '18 phút ngoài đời' },
];

export default function StepTimeline({
  step,
  onGoToPreviousStep,
  surface = 'paper',
}) {
  const isDark = surface === 'burgundy' || surface === 'ink';
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="w-full">
      {/* Desktop & Tablet (>= 640px): Connected 5-step circular timeline */}
      <nav
        aria-label="Tiến trình 5 bước"
        className="hidden sm:flex items-start justify-between gap-2"
      >
        {STEP_ITEMS.map((item, idx) => {
          const isCompleted = item.id < step;
          const isCurrent = item.id === step;
          const isLockedFuture = item.id > step;
          const isLast = idx === STEP_ITEMS.length - 1;

          return (
            <div
              key={item.id}
              className={`flex items-start ${isLast ? 'shrink-0' : 'flex-1 min-w-0'}`}
            >
              <button
                type="button"
                disabled={!isCompleted}
                aria-current={isCurrent ? 'step' : undefined}
                aria-disabled={isLockedFuture ? 'true' : undefined}
                title={
                  isCompleted
                    ? `Quay lại Bước ${item.id}: ${item.title}`
                    : isLockedFuture
                      ? 'Hoàn thành bước hiện tại để tiếp tục'
                      : `Bước ${item.id}: ${item.title}`
                }
                onClick={() => {
                  if (isCompleted && onGoToPreviousStep) {
                    onGoToPreviousStep(item.id);
                  }
                }}
                className={`group flex items-center gap-2.5 text-left rounded-xl px-1.5 py-1 -mx-1.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#921B3D]/40 ${
                  isCompleted
                    ? isDark
                      ? 'cursor-pointer hover:bg-white/10'
                      : 'cursor-pointer hover:bg-[#FBF0F3]'
                    : isCurrent
                      ? 'cursor-default'
                      : 'cursor-not-allowed'
                }`}
              >
                {/* Circular Step Node with Sliding Lavender Active Halo & Checkmark Reveal */}
                <span className="relative w-7 h-7 flex items-center justify-center shrink-0">
                  {isCurrent ? (
                    <motion.span
                      layoutId="active-step-halo"
                      aria-hidden="true"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 32 }
                      }
                      className={`absolute -inset-1 rounded-full ${
                        isDark ? 'bg-[#B9A5EF]/45' : 'bg-[#B9A5EF]/45'
                      }`}
                    />
                  ) : null}

                  <span
                    className={`relative z-10 w-7 h-7 rounded-full font-display text-[12px] font-extrabold flex items-center justify-center transition-[background-color,border-color,color,box-shadow] duration-200 ${
                      isCurrent
                        ? isDark
                          ? 'bg-white text-[#921B3D] shadow-sm'
                          : 'bg-[#921B3D] text-white shadow-sm'
                        : isCompleted
                          ? isDark
                            ? 'bg-[#F47461] text-[#24212D]'
                            : 'bg-[#921B3D] text-white'
                          : isDark
                            ? 'bg-white/10 text-white/75 border border-white/25'
                            : 'bg-white text-[#6E6878] border border-[#E8E0D9]'
                    }`}
                  >
                    <AnimatePresence mode="popLayout" initial={false}>
                      {isCompleted ? (
                        <motion.span
                          key="check"
                          initial={
                            prefersReducedMotion ? false : { scale: 0.4, opacity: 0 }
                          }
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.5, opacity: 0 }}
                          transition={
                            prefersReducedMotion ? { duration: 0.1 } : SPRING_POP
                          }
                          className="inline-flex items-center justify-center"
                        >
                          <Check className="w-3.5 h-3.5 stroke-[2.8]" />
                        </motion.span>
                      ) : (
                        <motion.span
                          key="num"
                          initial={
                            prefersReducedMotion ? false : { scale: 0.75, opacity: 0 }
                          }
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.75, opacity: 0 }}
                          transition={{ duration: 0.14 }}
                        >
                          {item.id}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </span>
                </span>

                {/* Step Label & Desktop Subtitle */}
                <span className="leading-tight min-w-0">
                  <span
                    className={`block font-display text-[12.5px] font-bold whitespace-nowrap transition-colors duration-150 ${
                      isCurrent
                        ? isDark
                          ? 'text-white'
                          : 'text-[#24212D]'
                        : isCompleted
                          ? isDark
                            ? 'text-white/95 group-hover:text-white'
                            : 'text-[#921B3D]'
                          : isDark
                            ? 'text-white/70'
                            : 'text-[#6E6878]'
                    }`}
                  >
                    {item.title}
                  </span>
                  <span
                    className={`hidden lg:block text-[11px] font-medium whitespace-nowrap mt-0.5 transition-colors duration-150 ${
                      isDark ? 'text-white/75' : 'text-[#6E6878]'
                    }`}
                  >
                    {item.subtitle}
                  </span>
                </span>
              </button>

              {/* Animated Connector Line: dashed track + scaleX solid fill when completed */}
              {!isLast ? (
                <div
                  aria-hidden="true"
                  className="relative flex-1 mx-2 sm:mx-3 mt-[18px] min-w-[16px] h-[2px]"
                >
                  <div
                    className={`absolute inset-x-0 top-1/2 -translate-y-1/2 border-t-[1.5px] border-dashed ${
                      isDark ? 'border-white/25' : 'border-[#D6CBC0]'
                    }`}
                  />
                  <motion.div
                    initial={false}
                    animate={{ scaleX: isCompleted ? 1 : 0 }}
                    transition={{
                      duration: prefersReducedMotion ? 0.1 : 0.26,
                      ease: EASE_STANDARD,
                    }}
                    style={{ originX: 0 }}
                    className={`absolute inset-0 rounded-full ${
                      isDark ? 'bg-[#F47461]' : 'bg-[#921B3D]'
                    }`}
                  />
                </div>
              ) : null}
            </div>
          );
        })}
      </nav>

      {/* Mobile (< 640px): Compact linear progress bar */}
      <div
        className={`sm:hidden h-1 w-full rounded-full overflow-hidden ${
          isDark ? 'bg-white/18' : 'bg-[#E8E0D9]'
        }`}
      >
        <motion.div
          initial={false}
          animate={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
          transition={{ duration: 0.24, ease: EASE_STANDARD }}
          className={`h-full rounded-full ${
            isDark ? 'bg-[#F47461]' : 'bg-[#921B3D]'
          }`}
        />
      </div>
    </div>
  );
}
