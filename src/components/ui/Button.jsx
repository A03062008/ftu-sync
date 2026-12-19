import { motion, useReducedMotion } from 'framer-motion';
import { SPRING_BUTTON } from '../../utils/motion';

const VARIANT_CLASSES = {
  // Primary Burgundy CTA — White on #921B3D (8.6:1 contrast)
  primary:
    'bg-[#921B3D] text-white hover:bg-[#7A1532] shadow-[var(--shadow-cta-burgundy)] focus-visible:ring-[#921B3D]/40',

  // Coral Accent CTA (for Deep Ink surfaces) — Deep Ink on #F47461 (5.6:1 contrast, WCAG AA)
  coral:
    'bg-[#F47461] text-[#24212D] hover:bg-[#EB634F] shadow-[var(--shadow-cta-coral)] focus-visible:ring-[#F47461]/50',

  // Deep Ink Secondary Strong CTA — White on #24212D (15.7:1 contrast)
  ink: 'bg-[#24212D] text-white hover:bg-[#332F40] shadow-[var(--shadow-card)] focus-visible:ring-[#24212D]/40',

  // Soft Burgundy Tinted Button — Burgundy on #FBF0F3 (7.9:1 contrast)
  soft: 'bg-[#FBF0F3] text-[#921B3D] border border-[#EFD2DB] hover:bg-[#F5E0E6] focus-visible:ring-[#921B3D]/30',

  // Soft Lavender Tinted Button — Deep Ink on #EFEAFD (13.4:1 contrast, never white text)
  softLavender:
    'bg-[#EFEAFD] text-[#24212D] border border-[#DCD2FA] hover:bg-[#E4DCFB] focus-visible:ring-[#B9A5EF]/50',

  // Outline on Warm Paper / White — Deep Ink on #FFFFFF
  outline:
    'bg-white text-[#24212D] border border-[#E8E0D9] hover:border-[#921B3D]/40 hover:text-[#921B3D] hover:bg-[#FBF8F4] shadow-[0_1px_2px_rgba(36,33,45,0.04)] focus-visible:ring-[#921B3D]/30',

  // Subtle Ghost on Warm Paper
  ghost:
    'bg-transparent text-[#5C5668] hover:text-[#921B3D] hover:bg-[#FBF0F3]/80 focus-visible:ring-[#921B3D]/30',

  // Ghost on Burgundy / Deep Ink surfaces
  ghostLight:
    'bg-white/10 text-white border border-white/20 hover:bg-white/18 focus-visible:ring-white/40',

  // Safety / Report / Destructive Soft Action — Danger on #FFF1F2 (5.75:1 contrast)
  dangerSoft:
    'bg-[#FFF1F2] text-[#BE123C] border border-[#FECDD3] hover:bg-[#FFE4E6] focus-visible:ring-[#BE123C]/30',
};

const SIZE_CLASSES = {
  xs: 'min-h-[32px] px-3 py-1.5 text-[12px] gap-1.5',
  sm: 'min-h-[38px] px-3.5 py-2 text-[13px] gap-1.5',
  md: 'min-h-[44px] px-5 py-2.5 text-[14.5px] gap-2',
  lg: 'min-h-[50px] px-6 py-3 text-[15px] gap-2',
};

const RADIUS_CLASSES = {
  md: 'rounded-[14px]',
  lg: 'rounded-[18px]',
  pill: 'rounded-full',
};

export default function Button({
  variant = 'primary',
  size = 'md',
  radius = 'md',
  fullWidth = false,
  type = 'button',
  disabled = false,
  className = '',
  children,
  ...props
}) {
  const prefersReducedMotion = useReducedMotion();
  const canSpring = !disabled && !prefersReducedMotion;

  return (
    <motion.button
      type={type}
      disabled={disabled}
      whileHover={canSpring ? { y: -1, scale: 1.01 } : undefined}
      whileTap={canSpring ? { y: 0, scale: 0.975 } : undefined}
      transition={SPRING_BUTTON}
      className={`inline-flex items-center justify-center font-semibold tracking-[-0.005em] whitespace-nowrap transition-[background-color,border-color,color,box-shadow,opacity] duration-150 select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-45 disabled:cursor-not-allowed disabled:shadow-none ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${
        RADIUS_CLASSES[radius] || RADIUS_CLASSES.md
      } ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}
