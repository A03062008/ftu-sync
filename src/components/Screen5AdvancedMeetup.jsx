import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Hourglass,
  MapPin,
  Sparkles,
  UserRound,
  Share2,
  ArrowLeft,
} from 'lucide-react';
import { FTU_VENUES } from '../data/demoData';
import { Badge, BrandLogo, Button, Card, NodeConstellation, SignalPair, BRAND_SLOGAN } from './ui';

function formatTime(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Step 5 Advanced Mode — Confirmed 18-Minute Campus Meetup Pass (FR-04 & FR-06).
 * - Progressive Reveal: Displays partner's CLEAR, UNBLURRED portrait (if uploaded)
 *   + revealed name & contacts + shared Recognition Code + 18-minute timer.
 */
export default function Screen5AdvancedMeetup({
  batch,
  match,
  onBackToChat,
}) {
  const [selectedVenueId, setSelectedVenueId] = useState(FTU_VENUES[0].id);
  const [secondsLeft, setSecondsLeft] = useState(18 * 60);

  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const partner = match?.partner || {};
  const breakdown = match?.scoreBreakdown || {};
  const primarySlotLabel =
    (breakdown.overlappingSlotLabels && breakdown.overlappingSlotLabels[0]) ||
    'Gặp trực tiếp ngay tại phòng Showcase FTU';
  const currentVenue =
    FTU_VENUES.find((v) => v.id === selectedVenueId) || FTU_VENUES[0];

  const progressRatio = secondsLeft / (18 * 60);
  const circumference = 2 * Math.PI * 58;
  const strokeDashoffset = circumference * (1 - progressRatio);

  return (
    <div className="space-y-6">
      <Card variant="ticket" padding="none">
        {/* Lavender Ticket Header */}
        <div className="relative overflow-hidden bg-[#B9A5EF]/75 px-5 sm:px-6 pt-5 pb-6 text-[#24212D] space-y-4">
          <NodeConstellation
            tone="paper"
            className="absolute -top-6 -right-4 w-44 h-44 opacity-50"
          />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-2">
              <Badge variant="verified" size="md">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Vé gặp mặt 18 phút · Cả hai đã xác nhận</span>
              </Badge>

              <div className="flex items-center gap-3.5 pt-1">
                <SignalPair leftLabel="Bạn" rightLabel="Match" size="sm" />
                <div>
                  <h1 className="font-display text-[22px] sm:text-[26px] font-extrabold text-[#24212D] leading-tight">
                    Bạn × {partner.revealedName || partner.displayAlias}
                  </h1>
                  <p className="text-[13px] font-semibold text-[#24212D]/85 mt-0.5">
                    Đợt {batch?.code} · Tương thích{' '}
                    {Number(match?.compatibilityScore || 0).toFixed(1)}/10 ·{' '}
                    {primarySlotLabel}
                  </p>
                </div>
              </div>
            </div>

            {onBackToChat ? (
              <Button
                variant="outline"
                size="xs"
                radius="pill"
                onClick={onBackToChat}
                className="self-start bg-white/90 shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Quay lại chat</span>
              </Button>
            ) : null}
          </div>

          {/* Shared Burgundy Recognition Code Bar */}
          <div className="relative z-10 rounded-[18px] bg-[#921B3D] text-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[var(--shadow-cta-burgundy)]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[12px] bg-[#F47461] text-[#24212D] flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <span className="text-eyebrow text-white/80">
                  Mã nhận diện chung của hai bạn
                </span>
                <p className="font-display text-[20px] font-extrabold text-white tracking-wide mt-0.5">
                  {match?.recognitionCode || 'FTU-SYNC'}
                </p>
              </div>
            </div>

            <Badge variant="glass" size="md">
              <MapPin className="w-3.5 h-3.5 text-[#F47461]" />
              <span>{currentVenue.name}</span>
            </Badge>
          </div>
        </div>

        {/* Perforated Seam */}
        <div className="relative h-0">
          <div className="border-t-2 border-dashed border-[#E8E0D9]" />
          <span className="absolute -left-2.5 -top-2.5 w-5 h-5 rounded-full bg-[#F7F2EC] border border-[#E8E0D9]" />
          <span className="absolute -right-2.5 -top-2.5 w-5 h-5 rounded-full bg-[#F7F2EC] border border-[#E8E0D9]" />
        </div>

        {/* Ticket Body: Clear Progressive Reveal Photo + 18-Min Countdown */}
        <div className="p-5 sm:p-6 bg-white grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left: Clear Unblurred Partner Portrait Reveal (FR-04) */}
          <div className="lg:col-span-7 flex flex-col sm:flex-row items-center sm:items-start gap-5 rounded-[22px] bg-[#FBF8F4] border border-[#E8E0D9] p-5">
            <div className="w-32 h-32 rounded-[22px] overflow-hidden border-[3px] border-white shadow-lg shrink-0 bg-[#24212D] flex items-center justify-center">
              {partner.portraitSignedUrl ? (
                <img
                  src={partner.portraitSignedUrl}
                  alt={`Ảnh rõ nét của ${partner.revealedName || partner.displayAlias}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#B9A5EF] via-[#F47461]/80 to-[#921B3D] flex flex-col items-center justify-center text-[#24212D]">
                  <UserRound className="w-10 h-10" />
                  <span className="text-[11px] font-bold mt-1">Avatar ẩn danh</span>
                </div>
              )}
            </div>

            <div className="space-y-2.5 text-center sm:text-left min-w-0 flex-1">
              <Badge variant="verified" size="sm">
                <Sparkles className="w-3 h-3" />
                <span>
                  {partner.portraitSignedUrl
                    ? 'Đã mở rõ ảnh chân dung (Lớp 3)'
                    : 'Đã mở danh thiếp (Lớp 3)'}
                </span>
              </Badge>

              <h2 className="font-display text-[22px] font-extrabold text-[#24212D] leading-tight">
                {partner.revealedName || partner.displayAlias}
              </h2>

              <p className="text-[12.5px] text-[#5C5668] leading-relaxed">
                {breakdown.summary || 'Hãy giơ mã nhận diện để nhận ra nhau nhanh nhé!'}
              </p>

              {partner.revealedFacebook || partner.revealedInstagram ? (
                <div className="pt-1 space-y-1 text-[12.5px] font-semibold text-[#24212D]">
                  {partner.revealedFacebook ? (
                    <p className="inline-flex items-center gap-1.5 mr-3">
                      <Share2 className="w-3.5 h-3.5 text-[#921B3D]" />
                      <span>FB: {partner.revealedFacebook}</span>
                    </p>
                  ) : null}
                  {partner.revealedInstagram ? (
                    <p className="inline-flex items-center gap-1.5">
                      <Share2 className="w-3.5 h-3.5 text-[#921B3D]" />
                      <span>IG: {partner.revealedInstagram}</span>
                    </p>
                  ) : null}
                </div>
              ) : null}

              {/* Quick Campus Venue Switcher */}
              <div className="pt-2 flex flex-wrap justify-center sm:justify-start gap-1.5">
                {FTU_VENUES.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVenueId(v.id)}
                    className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold border transition-colors cursor-pointer ${
                      v.id === selectedVenueId
                        ? 'bg-[#921B3D] text-white border-[#921B3D]'
                        : 'bg-white text-[#5C5668] border-[#E8E0D9] hover:border-[#921B3D]/50'
                    }`}
                  >
                    {v.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: 18-Minute Countdown Ring */}
          <div className="lg:col-span-5 rounded-[22px] bg-[#FBF8F4] border border-[#E8E0D9] p-5 flex flex-col items-center justify-center text-center space-y-3">
            <Badge variant="burgundy" size="sm">
              <Hourglass className="w-3.5 h-3.5" />
              <span>Đồng hồ 18 phút Hard-Stop</span>
            </Badge>

            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 132 132">
                <circle
                  cx="66"
                  cy="66"
                  r="58"
                  fill="none"
                  stroke="#E8E0D9"
                  strokeWidth="9"
                />
                <circle
                  cx="66"
                  cy="66"
                  r="58"
                  fill="none"
                  stroke="#921B3D"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-[stroke-dashoffset] duration-500 ease-linear"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-[28px] font-extrabold text-[#24212D] tabular-nums leading-none">
                  {formatTime(secondsLeft)}
                </span>
                <span className="text-eyebrow text-[#921B3D] mt-1">
                  Đang diễn ra
                </span>
              </div>
            </div>

            <p className="text-[12px] text-[#5C5668] leading-relaxed">
              Hết 18 phút hai bạn chủ động quay lại lớp — thoải mái không gượng
              gạo.
            </p>
          </div>
        </div>
      </Card>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1 text-[12px] text-[#6E6878]">
        <BrandLogo
          variant="compact"
          surface="paper"
          showWordmark
          showTagline={false}
          className="scale-[0.82]"
        />
        <span className="hidden sm:inline-block w-1 h-1 rounded-full bg-[#D6CBC0]" />
        <span>{BRAND_SLOGAN}</span>
      </div>
    </div>
  );
}
