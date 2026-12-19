const SURFACE_CLASSES = {
  paper:
    'bg-white border border-[#E8E0D9] text-[#24212D] shadow-[var(--shadow-card)]',
  subtle:
    'bg-[#FBF8F4] border border-[#E8E0D9] text-[#24212D]',
  // Lavender surfaces strictly use dark ink text for WCAG AA contrast
  lavender:
    'bg-[#EFEAFD] border border-[#DCD2FA] text-[#24212D] shadow-[var(--shadow-card)]',
  ink:
    'bg-[#24212D] border border-white/10 text-white shadow-[var(--shadow-ink)]',
  spotlight:
    'bg-white border border-white/85 text-[#24212D] shadow-[var(--shadow-spotlight)]',
  ticket:
    'bg-white border border-[#E8E0D9] text-[#24212D] shadow-[var(--shadow-card)] overflow-hidden',
  dashed:
    'bg-[#FBF8F4]/90 border border-dashed border-[#D6CBC0] text-[#24212D]',
};

// Step 2 color-blocked editorial tiles (Coral & Lavender strictly use Deep Ink text)
const EDITORIAL_TONES = {
  coral: 'bg-[#F47461] border border-[#E86653] text-[#24212D]',
  ink: 'bg-[#24212D] border border-white/10 text-white',
  paper: 'bg-white border border-[#E8E0D9] text-[#24212D]',
  burgundy: 'bg-[#921B3D] border border-[#7A1532] text-white',
  // Strictly reserved for Step 2 IELTS interest card
  cobalt: 'bg-[#2B4EE6] border border-[#2341C9] text-white',
  lavender: 'bg-[#B9A5EF] border border-[#A58EE8] text-[#24212D]',
};

const PADDING_CLASSES = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-7',
};

const RADIUS_CLASSES = {
  lg: 'rounded-[20px]',
  xl: 'rounded-[28px]',
};

export default function Card({
  variant = 'paper',
  editorialTone = 'paper',
  padding = 'md',
  radius = 'xl',
  interactive = false,
  as: Component = 'div',
  className = '',
  children,
  ...props
}) {
  const variantStyle =
    variant === 'editorial'
      ? EDITORIAL_TONES[editorialTone] || EDITORIAL_TONES.paper
      : SURFACE_CLASSES[variant] || SURFACE_CLASSES.paper;

  return (
    <Component
      className={`relative ${variantStyle} ${
        PADDING_CLASSES[padding] ?? PADDING_CLASSES.md
      } ${RADIUS_CLASSES[radius] || RADIUS_CLASSES.xl} ${
        interactive
          ? 'transition-[transform,box-shadow,border-color] duration-150 hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)]'
          : ''
      } ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
}
