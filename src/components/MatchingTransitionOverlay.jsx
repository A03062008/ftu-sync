import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { OrbitBackdrop } from './ui/SignalMotif';
import { BRAND_SLOGAN } from './ui/BrandLogo';
import { DURATION, EASE_STANDARD, SPRING_POP } from '../utils/motion';

/**
 * Signature full-screen Burgundy matching transition (Step 2 -> Step 3).
 * Communicates two connection signals moving into sync while matching runs.
 * Uses an indeterminate progress bar — never fabricates completion percentages.
 */
export default function MatchingTransitionOverlay({ isVisible, shieldEnabled, hiddenClass }) {
  const prefersReducedMotion = useReducedMotion();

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
            scale: prefersReducedMotion ? 1 : 1.015,
            transition: { duration: 0.24, ease: EASE_STANDARD },
          }}
          transition={{ duration: 0.2, ease: EASE_STANDARD }}
          className="fixed inset-0 z-40 bg-stage-burgundy text-white flex flex-col items-center justify-center px-6 overflow-hidden select-none"
        >
          {/* Subtle ambient radial glow + background orbital geometry */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[540px] h-[540px] rounded-full bg-[#F47461]/14 blur-3xl"
          />
          <OrbitBackdrop
            tone="burgundy"
            className="absolute inset-0 w-full h-full opacity-75"
          />

          {/* Center Signal Convergence Stage */}
          <div className="relative z-10 w-full max-w-xl flex flex-col items-center text-center">
            {/* Two Connection Signals + Concentric Orbits */}
            <div className="relative w-44 h-44 sm:w-48 sm:h-48 flex items-center justify-center mb-6">
              {/* Pulsing Concentric Resonance Rings */}
              {!prefersReducedMotion ? (
                <>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-4 rounded-full border border-[#F47461]/55 ftu-radar-ring"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-4 rounded-full border border-[#B9A5EF]/50 ftu-radar-ring-delayed"
                  />
                </>
              ) : null}

              {/* Orbit Lines & Orbiting Connection Nodes */}
              <svg
                aria-hidden="true"
                viewBox="0 0 180 180"
                fill="none"
                className="pointer-events-none absolute inset-0 w-full h-full"
              >
                {/* Outer orbit + white & coral nodes */}
                <g className={prefersReducedMotion ? '' : 'ftu-orbit-loader-reverse'}>
                  <circle
                    cx="90"
                    cy="90"
                    r="76"
                    stroke="rgba(255, 255, 255, 0.24)"
                    strokeWidth="1.5"
                  />
                  <circle cx="90" cy="14" r="4.2" fill="#FFFFFF" />
                  <circle cx="152" cy="134" r="3.8" fill="#F47461" />
                </g>

                {/* Middle dashed Coral orbit */}
                <g className={prefersReducedMotion ? '' : 'ftu-orbit-loader'}>
                  <circle
                    cx="90"
                    cy="90"
                    r="56"
                    stroke="#F47461"
                    strokeOpacity="0.88"
                    strokeWidth="2.2"
                    strokeDasharray="11 9"
                    strokeLinecap="round"
                  />
                </g>

                {/* Inner Lavender resonance ring */}
                <circle
                  cx="90"
                  cy="90"
                  r="36"
                  stroke="#B9A5EF"
                  strokeOpacity="0.92"
                  strokeWidth="2.5"
                />
              </svg>

              {/* Signal A (Current Student — Coral) moving inward from left */}
              <motion.div
                initial={
                  prefersReducedMotion
                    ? { opacity: 0.92, x: -13, scale: 1 }
                    : { opacity: 0, x: -34, scale: 0.82 }
                }
                animate={{ opacity: 0.92, x: -13, scale: 1 }}
                transition={{
                  duration: prefersReducedMotion ? 0.16 : 0.62,
                  ease: EASE_STANDARD,
                }}
                className="absolute w-11 h-11 rounded-full bg-[#F47461] shadow-[0_0_20px_rgba(244,116,97,0.55)]"
              />

              {/* Signal B (FTU Community — Lavender) moving inward from right */}
              <motion.div
                initial={
                  prefersReducedMotion
                    ? { opacity: 0.92, x: 13, scale: 1 }
                    : { opacity: 0, x: 34, scale: 0.82 }
                }
                animate={{ opacity: 0.92, x: 13, scale: 1 }}
                transition={{
                  duration: prefersReducedMotion ? 0.16 : 0.62,
                  ease: EASE_STANDARD,
                }}
                className="absolute w-11 h-11 rounded-full bg-[#B9A5EF] shadow-[0_0_20px_rgba(185,165,239,0.55)]"
              />

              {/* Bright White Connection Point blooming where Signal A & B overlap */}
              <motion.div
                initial={
                  prefersReducedMotion
                    ? { opacity: 1, scale: 1 }
                    : { opacity: 0, scale: 0.25 }
                }
                animate={{ opacity: 1, scale: 1 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0.14 }
                    : { delay: 0.34, ...SPRING_POP }
                }
                className="relative z-10 w-4 h-4 rounded-full bg-white shadow-[0_0_18px_4px_rgba(255,255,255,0.85)]"
              />
            </div>

            {/* Main Headline & Supporting Copy */}
            <motion.div
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: DURATION.base, delay: 0.08, ease: EASE_STANDARD }}
              className="space-y-2.5 max-w-md"
            >
              <h2 className="font-display text-[26px] sm:text-[32px] font-extrabold tracking-[-0.02em] text-white leading-tight">
                Đang tìm người trùng nhịp...
              </h2>
              <p className="text-[14px] sm:text-[15px] text-white/85 leading-relaxed">
                Đang đối chiếu sở thích và lịch rảnh của bạn với cộng đồng FTU.
              </p>
              {shieldEnabled && hiddenClass ? (
                <p className="text-[12px] font-semibold text-[#FBD3CC]/90">
                  Đang áp dụng ẩn lớp {hiddenClass}
                </p>
              ) : null}
            </motion.div>

            {/* Indeterminate Coral Progress Bar (Zero fabricated percentages) */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: DURATION.base, delay: 0.14 }}
              className="w-full max-w-md mt-7 space-y-2.5"
            >
              <div
                aria-hidden="true"
                className="relative h-2 w-full rounded-full bg-white/85 overflow-hidden shadow-inner"
              >
                <div className="absolute inset-y-0 left-0 w-[44%] rounded-full bg-gradient-to-r from-[#F47461] via-[#F47461] to-[#F79A8B] ftu-indeterminate-bar" />
              </div>

              <div className="flex items-center justify-between text-[13px] font-medium text-white/85 px-0.5">
                <span>Connecting signals</span>
                <span>Please wait...</span>
              </div>
            </motion.div>

            {/* Brand Signature */}
            <p className="mt-8 font-display text-[13px] font-bold tracking-[0.02em] text-white">
              {BRAND_SLOGAN}
            </p>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
