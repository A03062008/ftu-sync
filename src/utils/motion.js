/**
 * Centralized motion design system for FTU Sync.
 * Cohesive, directional, transform/opacity-first, low-overshoot, reduced-motion friendly.
 *
 * Timing scale:
 * - Micro-interactions: 120–160ms
 * - Screen & UI transitions: 200–280ms
 * - Major reveals: 300–450ms
 */

export const EASE_STANDARD = [0.22, 1, 0.36, 1];
export const EASE_EXIT = [0.4, 0, 1, 1];
export const EASE_SMOOTH = [0.25, 0.8, 0.25, 1];

export const DURATION = {
  fast: 0.14,     // Micro-interactions (120–160ms)
  base: 0.22,     // Standard UI & screen transitions (200–280ms)
  screen: 0.24,   // Directional 5-step transitions
  reveal: 0.34,   // Major reveal animations (300–450ms)
};

export const SPRING_TOGGLE = {
  type: 'spring',
  stiffness: 540,
  damping: 34,
  mass: 0.65,
};

export const SPRING_POP = {
  type: 'spring',
  stiffness: 460,
  damping: 26,
  mass: 0.65,
};

export const SPRING_BUTTON = {
  type: 'spring',
  stiffness: 480,
  damping: 28,
  mass: 0.6,
};

export const SPRING_GENTLE = {
  type: 'spring',
  stiffness: 300,
  damping: 28,
  mass: 0.85,
};

export const SPRING_FLIP = {
  type: 'spring',
  stiffness: 210,
  damping: 24,
};

/**
 * Directional 5-step screen transition variants owned exclusively by App.jsx.
 * Works with <AnimatePresence mode="popLayout" custom={direction} initial={false}>
 * so incoming screens mount immediately without waiting for exits or causing blank flashes.
 */
export const STEP_PAGE_VARIANTS = {
  enter: ({ direction = 1, reduced = false } = {}) => ({
    opacity: 0,
    x: reduced ? 0 : direction > 0 ? 24 : -24,
  }),
  center: {
    opacity: 1,
    x: 0,
    transition: {
      duration: DURATION.screen,
      ease: EASE_STANDARD,
    },
  },
  exit: ({ direction = 1, reduced = false } = {}) => ({
    opacity: 0,
    x: reduced ? 0 : direction > 0 ? -18 : 18,
    transition: {
      duration: 0.16,
      ease: EASE_EXIT,
    },
  }),
};

/**
 * Directional spotlight content crossfade for Step 3 match switching (#01 / #02 / #03)
 * Keeps the outer Spotlight card shell stable while animating only inner profile data.
 */
export const SPOTLIGHT_CONTENT_VARIANTS = {
  enter: ({ direction = 1, reduced = false } = {}) => ({
    opacity: 0,
    x: reduced ? 0 : direction > 0 ? 16 : -16,
  }),
  center: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.2,
      ease: EASE_STANDARD,
    },
  },
  exit: ({ direction = 1, reduced = false } = {}) => ({
    opacity: 0,
    x: reduced ? 0 : direction > 0 ? -14 : 14,
    transition: {
      duration: 0.13,
      ease: EASE_EXIT,
    },
  }),
};

/**
 * Restrained section stagger helpers for major content blocks.
 */
export function getStaggerContainer(stagger = 0.055, delayChildren = 0.02) {
  return {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: stagger,
        delayChildren,
      },
    },
  };
}

export function getStaggerItem(reduced = false, yOffset = 10) {
  return {
    hidden: reduced ? { opacity: 0 } : { opacity: 0, y: yOffset },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: reduced ? 0.14 : DURATION.base,
        ease: EASE_STANDARD,
      },
    },
  };
}

/**
 * Legacy fallback motion helper kept for backwards compatibility.
 */
export const SCREEN_MOTION = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: DURATION.base, ease: EASE_STANDARD },
};

export const MODAL_BACKDROP_MOTION = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: DURATION.fast, ease: 'easeOut' },
};

export const MODAL_PANEL_MOTION = {
  initial: { opacity: 0, scale: 0.96, y: 10 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.97, y: 6 },
  transition: { duration: DURATION.base, ease: EASE_STANDARD },
};
