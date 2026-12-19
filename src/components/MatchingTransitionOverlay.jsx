import { AnimatePresence, motion } from 'framer-motion';
import { OrbitBackdrop } from './ui/SignalMotif';
import { BRAND_SLOGAN } from './ui/BrandLogo';
import { EASE_STANDARD } from '../utils/motion';

/**
 * Dedicated full-screen Burgundy matching transition (Step 2 -> Step 3).
 * Features continuously rotating center orbital rings & converging signals
 * plus a smooth left-to-right Coral progress bar that fills completely
 * before dissolving into Step 3.
 */
export default function MatchingTransitionOverlay({
  isVisible,
  durationMs = 1550,
  shieldEnabled,
  hiddenClass,
}) {
  const fillDurationSec = Math.max(0.8, durationMs / 1000);

  return (
    <AnimatePresence>
      {isVisible ? (
        <motion.div
          key="matching-transition-overlay"
          role="status"
          aria-live="polite"
          aria-label="Đang tìm người trùng nhịp"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{
            opacity: 0,
            transition: { duration: 0.26, ease: EASE_STANDARD },
          }}
          transition={{ duration: 0.2, ease: EASE_STANDARD }}
          className="fixed inset-0 z-40 bg-stage-burgundy text-white flex flex-col items-center justify-center pt-24 pb-8 px-4 sm:px-6 overflow-hidden select-none"
        >
          {/* Ambient radial glow + subtle orbital geometry */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[620px] h-[620px] rounded-full bg-[#F47461]/14 blur-3xl"
          />
          <OrbitBackdrop
            tone="burgundy"
            className="absolute inset-0 w-full h-full opacity-75"
          />

          {/* Centered Rounded Burgundy Visual Container */}
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{
              opacity: 0,
              scale: 1.01,
              transition: { duration: 0.22 },
            }}
            transition={{ duration: 0.26, ease: EASE_STANDARD }}
            className="relative z-10 w-full max-w-4xl rounded-[28px] bg-[#8D193A]/72 border border-white/12 shadow-[0_28px_72px_-20px_rgba(45,8,20,0.58)] px-6 sm:px-10 md:px-12 py-10 sm:py-12 flex flex-col items-center text-center"
          >
            {/* Center Rotating Signal & Orbit Illustration */}
            <div className="relative w-40 h-40 sm:w-44 sm:h-44 flex items-center justify-center mb-6">
              {/* Expanding Concentric Pulse Rings */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-3 rounded-full border border-[#F47461]/55 ftu-radar-ring"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-3 rounded-full border border-[#B9A5EF]/50 ftu-radar-ring-delayed"
              />

              {/* Layer 1: Outer translucent ring + orbiting white & coral dots (counter-clockwise) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 ftu-spin-outer"
              >
                <svg viewBox="0 0 180 180" fill="none" className="w-full h-full">
                  <circle
                    cx="90"
                    cy="90"
                    r="76"
                    stroke="rgba(255, 255, 255, 0.28)"
                    strokeWidth="1.6"
                  />
                  <circle cx="90" cy="14" r="4.6" fill="#FFFFFF" />
                  <circle cx="152" cy="134" r="4.2" fill="#F47461" />
                </svg>
              </div>

              {/* Layer 2: Middle dashed Coral ring rotating smoothly clockwise */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 ftu-spin-middle"
              >
                <svg viewBox="0 0 180 180" fill="none" className="w-full h-full">
                  <circle
                    cx="90"
                    cy="90"
                    r="56"
                    stroke="#F47461"
                    strokeOpacity="0.94"
                    strokeWidth="2.5"
                    strokeDasharray="13 9"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              {/* Layer 3: Inner solid Lavender ring */}
              <svg
                aria-hidden="true"
                viewBox="0 0 180 180"
                fill="none"
                className="pointer-events-none absolute inset-0 w-full h-full"
              >
                <circle
                  cx="90"
                  cy="90"
                  r="35"
                  stroke="#B9A5EF"
                  strokeOpacity="0.96"
                  strokeWidth="2.6"
                />
              </svg>

              {/* Layer 4: Bouncing Coral & Lavender Signal Pair (alternating lively up/down wave) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <span className="absolute w-11 h-11 rounded-full bg-[#F47461]/95 shadow-[0_0_22px_rgba(244,116,97,0.58)] ftu-bounce-left" />
                <span className="absolute w-11 h-11 rounded-full bg-[#B9A5EF]/95 shadow-[0_0_22px_rgba(185,165,239,0.58)] ftu-bounce-right" />
              </div>

              {/* Bright White Center Connection Point pulsing dynamically */}
              <span
                aria-hidden="true"
                className="relative z-10 w-4 h-4 rounded-full bg-white shadow-[0_0_20px_5px_rgba(255,255,255,0.9)] ftu-pulse-core"
              />
            </div>

            {/* Main Headline & Supporting Copy */}
            <div className="space-y-2.5 max-w-xl">
              <h2 className="font-display text-[26px] sm:text-[34px] font-extrabold tracking-[-0.02em] text-white leading-tight">
                Đang tìm người trùng nhịp...
              </h2>
              <p className="text-[14.5px] sm:text-[16px] text-white/90 leading-relaxed">
                Đang đối chiếu sở thích và lịch rảnh của bạn với cộng đồng FTU.
              </p>
              {shieldEnabled && hiddenClass ? (
                <p className="text-[12.5px] font-semibold text-[#FBD3CC]/95 pt-0.5">
                  Đang áp dụng ẩn lớp {hiddenClass}
                </p>
              ) : null}
            </div>

            {/* Left-to-Right Full-Fill Progress Bar (fills 0 -> 100% smoothly before Step 3) */}
            <div className="w-full max-w-3xl mt-8 space-y-2.5">
              <div
                aria-hidden="true"
                className="relative h-2.5 w-full rounded-full bg-white/95 overflow-hidden shadow-inner"
              >
                <div
                  className="h-full w-full rounded-full bg-gradient-to-r from-[#F47461] via-[#F47461] to-[#F79A8B] ftu-progress-fill"
                  style={{ '--ftu-fill-duration': `${fillDurationSec}s` }}
                />
              </div>

              <div className="flex items-center justify-between text-[13.5px] sm:text-[14.5px] font-medium text-white/90 px-0.5">
                <span>Connecting signals</span>
                <span>Please wait...</span>
              </div>
            </div>

            {/* Brand Signature */}
            <p className="mt-7 font-display text-[13.5px] font-bold tracking-[0.02em] text-white">
              {BRAND_SLOGAN}
            </p>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
