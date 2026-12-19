import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { TOTAL_STEPS } from '../../data/demoData';

export const STEP_ITEMS = [
  { id: 1, title: 'Xác thực', subtitle: 'Email FTU' },
  { id: 2, title: 'Hồ sơ', subtitle: 'Chủ đề · giờ rảnh' },
  { id: 3, title: 'Ghép cặp', subtitle: 'Tìm người trùng nhịp' },
  { id: 4, title: 'Mở danh tính', subtitle: 'Trò chuyện ẩn danh' },
  { id: 5, title: 'Trò chuyện', subtitle: '18 phút ngoài đời' },
];

export default function StepTimeline({
  step,
  onGoToPreviousStep,
  surface = 'paper',
}) {
  const isDark = surface === 'burgundy' || surface === 'ink';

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
                className={`group flex items-center gap-2.5 text-left rounded-xl px-1.5 py-1 -mx-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#921B3D]/40 ${
                  isCompleted
                    ? isDark
                      ? 'cursor-pointer hover:bg-white/10'
                      : 'cursor-pointer hover:bg-[#FBF0F3]'
                    : isCurrent
                      ? 'cursor-default'
                      : 'cursor-not-allowed'
                }`}
              >
                {/* Circular Step Node */}
                <span
                  className={`w-7 h-7 rounded-full font-display text-[12px] font-extrabold flex items-center justify-center shrink-0 transition-all ${
                    isCurrent
                      ? isDark
                        ? 'bg-white text-[#921B3D] ring-4 ring-[#B9A5EF]/60 shadow-sm'
                        : 'bg-[#921B3D] text-white ring-4 ring-[#B9A5EF]/50 shadow-sm'
                      : isCompleted
                        ? isDark
                          ? 'bg-[#F47461] text-[#24212D]'
                          : 'bg-[#921B3D] text-white'
                        : isDark
                          ? 'bg-white/10 text-white/75 border border-white/25'
                          : 'bg-white text-[#6E6878] border border-[#E8E0D9]'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="w-3.5 h-3.5 stroke-[2.8]" />
                  ) : (
                    item.id
                  )}
                </span>

                {/* Step Label & Desktop Subtitle */}
                <span className="leading-tight min-w-0">
                  <span
                    className={`block font-display text-[12.5px] font-bold whitespace-nowrap transition-colors ${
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
                    className={`hidden lg:block text-[11px] font-medium whitespace-nowrap mt-0.5 ${
                      isDark ? 'text-white/75' : 'text-[#6E6878]'
                    }`}
                  >
                    {item.subtitle}
                  </span>
                </span>
              </button>

              {/* Connector line: solid Burgundy when completed, dashed for upcoming */}
              {!isLast ? (
                <div
                  aria-hidden="true"
                  className="flex-1 mx-2 sm:mx-3 mt-[18px] min-w-[16px]"
                >
                  {isCompleted ? (
                    <div
                      className={`h-[2px] w-full rounded-full ${
                        isDark ? 'bg-[#F47461]' : 'bg-[#921B3D]'
                      }`}
                    />
                  ) : (
                    <div
                      className={`w-full border-t-[1.5px] border-dashed ${
                        isDark ? 'border-white/25' : 'border-[#D6CBC0]'
                      }`}
                    />
                  )}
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
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          className={`h-full rounded-full ${
            isDark ? 'bg-[#F47461]' : 'bg-[#921B3D]'
          }`}
        />
      </div>
    </div>
  );
}
