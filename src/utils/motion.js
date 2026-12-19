/**
 * Centralized motion design tokens for FTU Sync.
 * Restrained, transform/opacity-first, low-overshoot, reduced-motion friendly.
 */

export const EASE_STANDARD = [0.22, 1, 0.36, 1];

export const DURATION = {
  fast: 0.14,     // Micro-interactions (120-160ms)
  base: 0.2,      // Standard UI & screen transitions (180-240ms)
  reveal: 0.28,   // Deliberate reveals (280-400ms)
};

export const SPRING_TOGGLE = {
  type: 'spring',
  stiffness: 520,
  damping: 34,
  mass: 0.7,
};

export const SPRING_FLIP = {
  type: 'spring',
  stiffness: 210,
  damping: 24,
};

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
  initial: { opacity: 0, scale: 0.97, y: 8 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.97, y: 6 },
  transition: { duration: DURATION.base, ease: EASE_STANDARD },
};
