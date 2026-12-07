import { EyeOff } from 'lucide-react';

export default function BlurredAvatar({
  gradient = 'from-[#9B1C2E] via-rose-500 to-amber-400',
  code = '#01',
  size = 'md',
}) {
  const sizeMap = {
    sm: 'w-10 h-10 rounded-xl text-[11px]',
    md: 'w-16 h-16 rounded-2xl text-[14px]',
    lg: 'w-20 h-20 rounded-3xl text-[16px]',
  };

  return (
    <div
      className={`relative overflow-hidden shrink-0 flex items-center justify-center border border-white/60 shadow-sm ${sizeMap[size]}`}
    >
      {/* Abstract blurred organic silhouette layers */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 bg-gradient-to-br ${gradient} scale-125 blur-[6px] opacity-85`}
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-[72%] h-[48%] rounded-t-full bg-white/45 blur-[4px]"
      />
      <div
        aria-hidden="true"
        className="absolute top-[18%] left-1/2 -translate-x-1/2 w-[36%] h-[36%] rounded-full bg-white/55 blur-[3.5px]"
      />
      {/* Frosted glass veil */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-white/15 backdrop-blur-[2px]"
      />
      {/* Subtle anonymous stamp */}
      <div className="relative z-10 flex flex-col items-center justify-center text-white drop-shadow-sm">
        {size !== 'sm' ? <EyeOff className="w-4 h-4 opacity-90 mb-0.5" /> : null}
        <span className="font-extrabold tracking-tight leading-none">{code}</span>
      </div>
    </div>
  );
}
