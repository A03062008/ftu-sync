const BADGE_VARIANTS = {
  verified: 'bg-[#ECFDF3] text-[#15803D] border-[#BBF7D0]',
  sample: 'bg-white/85 text-[#5C5668] border-[#E8E0D9]',
  signal: 'bg-[#FFF1EE] text-[#921B3D] border-[#FBD3CC]',
  burgundy: 'bg-[#FBF0F3] text-[#921B3D] border-[#EFD2DB]',
  // Lavender & Coral pills strictly pair with Deep Ink (#24212D) text for WCAG AA
  lavender: 'bg-[#EFEAFD] text-[#24212D] border-[#DCD2FA]',
  lavenderStrong: 'bg-[#B9A5EF] text-[#24212D] border-[#A58EE8]',
  coral: 'bg-[#F47461] text-[#24212D] border-transparent',
  ink: 'bg-[#24212D] text-white border-transparent',
  warning: 'bg-[#FEF3C7] text-[#9A4207] border-[#FDE68A]',
  danger: 'bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]',
  glass: 'bg-white/14 backdrop-blur-md text-white border-white/25 shadow-[var(--shadow-glass)]',
};

const BADGE_SIZES = {
  sm: 'px-2.5 py-0.5 text-[11.5px] gap-1',
  md: 'px-3 py-1 text-[12px] gap-1.5',
};

export default function Badge({
  variant = 'sample',
  size = 'sm',
  dot = false,
  dotColor = 'bg-[#F47461]',
  className = '',
  children,
  ...props
}) {
  return (
    <span
      className={`inline-flex items-center font-semibold rounded-full border leading-tight whitespace-nowrap transition-[background-color,border-color,color,opacity] duration-150 ${
        BADGE_VARIANTS[variant] || BADGE_VARIANTS.sample
      } ${BADGE_SIZES[size] || BADGE_SIZES.sm} ${className}`}
      {...props}
    >
      {dot ? (
        <span
          aria-hidden="true"
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`}
        />
      ) : null}
      {children}
    </span>
  );
}
