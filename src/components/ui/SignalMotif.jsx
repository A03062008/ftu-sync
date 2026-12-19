import { motion, useReducedMotion } from 'framer-motion';
import { EASE_STANDARD } from '../../utils/motion';

/**
 * Signal & Orbit visual motif primitives for FTU Sync.
 * Strictly decorative geometric motifs — never replaces the authoritative BrandLogo emblem.
 * All continuous motion uses GPU-composited transforms and stops cleanly under prefers-reduced-motion.
 */

export function OrbitBackdrop({
  tone = 'paper',
  className = '',
}) {
  const prefersReducedMotion = useReducedMotion();

  const strokeMain =
    tone === 'burgundy' || tone === 'ink'
      ? 'rgba(255, 255, 255, 0.14)'
      : 'rgba(146, 27, 61, 0.09)';
  const strokeDash =
    tone === 'burgundy' || tone === 'ink'
      ? 'rgba(255, 255, 255, 0.22)'
      : 'rgba(185, 165, 239, 0.35)';
  const nodeCoral = '#F47461';
  const nodeLav = tone === 'burgundy' ? 'rgba(255, 255, 255, 0.78)' : '#B9A5EF';

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 800 520"
      fill="none"
      className={`pointer-events-none select-none ${className}`}
      preserveAspectRatio="xMidYMid slice"
    >
      <circle cx="400" cy="260" r="145" stroke={strokeMain} strokeWidth="1.25" />

      {/* Slow clockwise dashed orbit + connected nodes */}
      <g className={prefersReducedMotion ? '' : 'ftu-orbit-slow'}>
        <circle
          cx="400"
          cy="260"
          r="225"
          stroke={strokeDash}
          strokeWidth="1.25"
          strokeDasharray="6 8"
        />
        <circle cx="255" cy="260" r="4.5" fill={nodeCoral} />
        <circle cx="545" cy="260" r="4" fill={nodeLav} />
      </g>

      <circle cx="400" cy="260" r="315" stroke={strokeMain} strokeWidth="1.25" />

      {/* Slow counter-clockwise outer dashed orbit + nodes */}
      <g className={prefersReducedMotion ? '' : 'ftu-orbit-slow-reverse'}>
        <circle
          cx="400"
          cy="260"
          r="395"
          stroke={strokeDash}
          strokeWidth="1"
          strokeDasharray="4 10"
        />
        <circle cx="560" cy="102" r="5" fill={nodeCoral} />
        <circle cx="220" cy="402" r="4.5" fill={nodeLav} />
        <circle cx="622" cy="368" r="3.5" fill={nodeCoral} opacity="0.85" />
      </g>
    </svg>
  );
}

export function SignalPair({
  leftLabel = 'Bạn',
  rightLabel = 'Ẩn số',
  size = 'md',
  animated = false,
  className = '',
}) {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = animated && !prefersReducedMotion;

  const sizes = {
    sm: { circle: 'w-9 h-9 text-[10px]', overlap: '-ml-2.5' },
    md: { circle: 'w-14 h-14 text-[12px]', overlap: '-ml-3.5' },
    lg: { circle: 'w-20 h-20 text-[13.5px]', overlap: '-ml-5' },
  };
  const cfg = sizes[size] || sizes.md;

  return (
    <div className={`relative inline-flex items-center select-none ${className}`}>
      {/* Subtle breathing resonance glow at overlap point */}
      {shouldAnimate ? (
        <motion.span
          aria-hidden="true"
          animate={{ scale: [0.92, 1.14, 0.92], opacity: [0.22, 0.45, 0.22] }}
          transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#B9A5EF]/50 blur-md"
        />
      ) : null}

      {/* Coral circle uses Deep Ink text for WCAG AA contrast */}
      <motion.div
        animate={
          shouldAnimate
            ? { scale: [1, 1.05, 1], x: [0, 1.5, 0] }
            : undefined
        }
        transition={
          shouldAnimate
            ? { duration: 3.6, repeat: Infinity, ease: 'easeInOut' }
            : undefined
        }
        className={`relative z-10 ${cfg.circle} rounded-full bg-[#F47461]/92 text-[#24212D] font-display font-extrabold flex items-center justify-center border-2 border-white shadow-sm`}
      >
        {leftLabel}
      </motion.div>
      {/* Lavender circle uses Deep Ink text for WCAG AA contrast */}
      <motion.div
        animate={
          shouldAnimate
            ? { scale: [1, 1.05, 1], x: [0, -1.5, 0] }
            : undefined
        }
        transition={
          shouldAnimate
            ? {
                duration: 3.6,
                delay: 0.35,
                repeat: Infinity,
                ease: 'easeInOut',
              }
            : undefined
        }
        className={`relative z-10 ${cfg.circle} ${cfg.overlap} rounded-full bg-[#B9A5EF]/92 text-[#24212D] font-display font-extrabold flex items-center justify-center border-2 border-white shadow-sm`}
      >
        {rightLabel}
      </motion.div>
    </div>
  );
}

export function NodeConstellation({
  tone = 'ink',
  className = '',
}) {
  const prefersReducedMotion = useReducedMotion();
  const stroke =
    tone === 'ink' || tone === 'burgundy'
      ? 'rgba(255, 255, 255, 0.14)'
      : 'rgba(146, 27, 61, 0.12)';

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 180 180"
      fill="none"
      className={`pointer-events-none select-none ${className}`}
    >
      <circle cx="150" cy="30" r="64" stroke={stroke} strokeWidth="1.25" />
      <circle
        cx="150"
        cy="30"
        r="102"
        stroke={stroke}
        strokeWidth="1.25"
        strokeDasharray="5 7"
      />
      <circle
        cx="86"
        cy="30"
        r="4"
        fill="#F47461"
        className={prefersReducedMotion ? '' : 'ftu-node-twinkle'}
      />
      <circle
        cx="102"
        cy="118"
        r="3.5"
        fill="#B9A5EF"
        className={prefersReducedMotion ? '' : 'ftu-node-twinkle'}
        style={prefersReducedMotion ? undefined : { animationDelay: '1.2s' }}
      />
    </svg>
  );
}

export function WavyUnderline({
  children,
  color = '#F47461',
  className = '',
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <span className={`relative inline-block ${className}`}>
      <span className="relative z-10">{children}</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 220 14"
        fill="none"
        preserveAspectRatio="none"
        className="pointer-events-none absolute -bottom-1.5 left-0 w-full h-[10px] z-0"
      >
        <motion.path
          d="M3 9.5C38 3 74 12 110 7.5C146 3 182 11.5 217 6.5"
          stroke={color}
          strokeWidth="3.2"
          strokeLinecap="round"
          initial={prefersReducedMotion ? false : { pathLength: 0, opacity: 0.4 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.42, delay: 0.14, ease: EASE_STANDARD }}
        />
      </svg>
    </span>
  );
}
