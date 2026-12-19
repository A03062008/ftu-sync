import { motion, useReducedMotion } from 'framer-motion';
import brandLogoSrc from '../../assets/ftu-blind-sync-logo.png';
import { EASE_STANDARD } from '../../utils/motion';

export const BRAND_NAME_PREFIX = 'FTU';
export const BRAND_NAME_ACCENT = 'Sync';
export const BRAND_SLOGAN = 'Sync your network. Secure your future.';

const EMBLEM_SIZES = {
  sm: 'w-12 h-12',
  md: 'w-16 h-16',
  lg: 'w-20 h-20',
  xl: 'w-28 h-28',
};

/**
 * Authoritative FTU Blind-Sync brand logo component.
 * Renders the unmodified transparent emblem PNG with `object-contain`
 * so the circular artwork is never cropped, distorted, or placed on a black box.
 */
export default function BrandLogo({
  variant = 'compact',
  size = 'md',
  surface = 'paper',
  showWordmark = true,
  showTagline = false,
  showRings = false,
  animateEntrance = false,
  className = '',
}) {
  const isDarkSurface = surface === 'burgundy' || surface === 'ink';
  const prefersReducedMotion = useReducedMotion();

  if (variant === 'emblem') {
    const sizeClass = EMBLEM_SIZES[size] || EMBLEM_SIZES.md;

    return (
      <div className={`inline-flex flex-col items-center gap-3 ${className}`}>
        <div className="relative inline-flex items-center justify-center">
          {showRings ? (
            <>
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute -inset-3 rounded-full border ${
                  isDarkSurface ? 'border-white/20' : 'border-[#921B3D]/15'
                }`}
              />
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute -inset-6 rounded-full border border-dashed ${
                  isDarkSurface ? 'border-white/15' : 'border-[#B9A5EF]/45'
                }`}
              />
            </>
          ) : null}

          <img
            src={brandLogoSrc}
            alt="Logo FTU Sync"
            draggable={false}
            className={`${sizeClass} object-contain bg-transparent select-none shrink-0 drop-shadow-[0_4px_12px_rgba(36,33,45,0.12)]`}
          />
        </div>

        {showWordmark ? (
          <div className="text-center leading-tight">
            <div
              className={`font-display text-[18px] sm:text-[20px] font-extrabold tracking-tight ${
                isDarkSurface ? 'text-white' : 'text-[#24212D]'
              }`}
            >
              FTU{' '}
              <span className={isDarkSurface ? 'text-[#F47461]' : 'text-[#921B3D]'}>
                Sync
              </span>
            </div>
            {showTagline ? (
              <p
                className={`text-[12px] font-medium mt-1 tracking-[0.01em] ${
                  isDarkSurface ? 'text-white/80' : 'text-[#6E6878]'
                }`}
              >
                {BRAND_SLOGAN}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    );
  }

  // Compact navigation mark for sticky header and inline lockups
  return (
    <motion.div
      initial={
        animateEntrance && !prefersReducedMotion
          ? { opacity: 0, scale: 0.94, y: -3 }
          : false
      }
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.3, ease: EASE_STANDARD }}
      className={`inline-flex items-center gap-2.5 sm:gap-3 shrink-0 ${className}`}
    >
      <motion.img
        src={brandLogoSrc}
        alt="Logo FTU Sync"
        draggable={false}
        whileHover={prefersReducedMotion ? undefined : { rotate: -6, scale: 1.04 }}
        transition={{ duration: 0.18, ease: EASE_STANDARD }}
        className="w-9 h-9 sm:w-10 sm:h-10 object-contain bg-transparent select-none shrink-0"
      />
      {showWordmark ? (
        <div className="leading-none">
          <div
            className={`font-display text-[15.5px] sm:text-[17.5px] font-extrabold tracking-tight whitespace-nowrap transition-colors duration-200 ${
              isDarkSurface ? 'text-white' : 'text-[#24212D]'
            }`}
          >
            FTU{' '}
            <span className={isDarkSurface ? 'text-white/95' : 'text-[#921B3D]'}>
              Sync
            </span>
          </div>
          {showTagline ? (
            <div
              className={`hidden sm:block text-[11.5px] font-medium mt-0.5 tracking-[0.01em] whitespace-nowrap transition-colors duration-200 ${
                isDarkSurface ? 'text-white/80' : 'text-[#6E6878]'
              }`}
            >
              {BRAND_SLOGAN}
            </div>
          ) : null}
        </div>
      ) : null}
    </motion.div>
  );
}
