import { useEffect, useState } from 'react';
import {
  Clock,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  EyeOff,
  CheckCircle2,
  BarChart3,
  Users,
  Gift,
} from 'lucide-react';
import { CURIOSITY_TAGS } from '../data/demoData';
import { NO_CLUB_LABEL } from '../utils/liveValidation';
import { Badge, Button, Card, WavyUnderline } from './ui';

/**
 * Step 3 Advanced Mode — Multi-Batch Match Reveal (FR-04 & FR-05).
 * - Polls every 4s while batch is registration_open until BTC publishes matching.
 * - Shows friendly unpaired state if odd N.
 * - Shows Compatibility Score (0.0 - 10.0) + score_breakdown + BLURRED (blur-md)
 *   partner portrait (unblurred only at Step 5 for true 3-layer Blind Box reveal).
 */
export default function Screen3AdvancedMatch({
  batch,
  participant,
  match,
  onRefreshSession,
  onBackToProfile,
  onProceedToChat,
  onLeaveBatch,
}) {
  const isWaiting = !batch || batch.status === 'registration_open';
  const [hasRevealed, setHasRevealed] = useState(
    () => Boolean(batch && batch.status !== 'registration_open')
  );
  const isReadyToReveal = !isWaiting && !hasRevealed;
  const isUnpaired =
    !isWaiting && (!match || participant?.status === 'unpaired');

  // If user switches to a new open batch, reset reveal gate
  useEffect(() => {
    if (isWaiting) {
      setHasRevealed(false);
    }
  }, [isWaiting]);

  // Auto-poll every 4s while waiting for BTC to run matching in /admin
  useEffect(() => {
    if (!isWaiting || !onRefreshSession) return;
    const interval = setInterval(() => {
      onRefreshSession(true);
    }, 4000);
    return () => clearInterval(interval);
  }, [isWaiting, onRefreshSession]);

  if (isWaiting || isReadyToReveal) {
    const myTags = (participant?.profileData?.interestTags || []).map(
      (id) => CURIOSITY_TAGS.find((t) => t.id === id)?.label || id
    );

    return (
      <div className="relative pb-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-[560px] h-[560px] rounded-full bg-[#F47461]/14 blur-3xl -z-10"
        />

        <header className="text-center space-y-3 mb-7">
          <div className="flex justify-center">
            <Badge variant="glass" size="md">
              {isReadyToReveal ? (
                <Sparkles className="w-3.5 h-3.5 text-[#F47461]" />
              ) : (
                <Clock className="w-3.5 h-3.5 text-[#F47461]" />
              )}
              <span>
                Đợt {batch?.code || 'Live'} ·{' '}
                {isReadyToReveal ? 'Đã có kết quả ghép cặp' : 'Đang mở đăng ký'}
              </span>
            </Badge>
          </div>

          <div className="relative mx-auto my-3 flex items-center justify-center w-24 h-24 sm:w-28 sm:h-28">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-2.5 rounded-full bg-[#F47461]/25 blur-md animate-pulse"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full border border-[#F47461]/55 ftu-radar-ring"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full border border-[#B9A5EF]/45 ftu-radar-ring-delayed"
            />
            <div className="relative z-10 w-full h-full rounded-full overflow-hidden ring-2 ring-white/80 shadow-[0_0_28px_rgba(244,116,97,0.45)] bg-white">
              <img
                src="/ftu-sync-logo.jpg"
                alt="Logo FTU Sync đang kết nối"
                className={`w-full h-full object-cover scale-[1.02] select-none pointer-events-none ${
                  isWaiting ? 'ftu-logo-radar-spin' : ''
                }`}
              />
            </div>
          </div>

          <h1 className="text-hero text-[26px] sm:text-[34px] text-white">
            {isReadyToReveal ? (
              <>
                Đã có{' '}
                <WavyUnderline color="#F47461" className="text-white">
                  kết quả ghép cặp!
                </WavyUnderline>
              </>
            ) : (
              <>
                Đang chờ BTC{' '}
                <WavyUnderline color="#F47461" className="text-white">
                  chạy ghép cặp
                </WavyUnderline>
              </>
            )}
          </h1>
          <p className="text-[14px] text-white/85 max-w-lg mx-auto leading-relaxed">
            {isReadyToReveal ? (
              <>
                BTC đã hoàn tất ghép cặp cho đợt{' '}
                <strong>{batch?.name || batch?.code}</strong>. Bấm nút bên dưới
                để mở kết quả của bạn ngay!
              </>
            ) : (
              <>
                Hồ sơ của bạn trong đợt{' '}
                <strong>{batch?.name || batch?.code}</strong> đã sẵn sàng. Hệ
                thống đang tự động cập nhật — bạn vẫn có thể quay lại Bước 2
                chỉnh sửa cho tới khi BTC chốt sổ.
              </>
            )}
          </p>
        </header>

        <Card
          variant="spotlight"
          padding="lg"
          className="max-w-xl mx-auto space-y-5 text-left"
        >
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <p className="text-eyebrow text-[#921B3D]">Hồ sơ đã ghi nhận</p>
              <h2 className="font-display text-[19px] font-extrabold text-[#24212D] mt-0.5">
                {participant?.profileData?.fullName || participant?.displayAlias}
              </h2>
              <p className="text-[12.5px] text-[#6E6878]">
                {participant?.displayAlias} · {participant?.emailMasked}
              </p>
            </div>
            <Badge variant={isReadyToReveal ? 'burgundy' : 'verified'} size="sm">
              {isReadyToReveal ? (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Đã xong ghép cặp</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Đang chờ ghép cặp</span>
                </>
              )}
            </Badge>
          </div>

          {myTags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {myTags.map((label) => (
                <Badge key={label} variant="burgundy" size="sm">
                  {label}
                </Badge>
              ))}
            </div>
          ) : null}

          <div className="pt-1">
            {isReadyToReveal ? (
              <Button
                variant="primary"
                size="lg"
                radius="lg"
                fullWidth
                onClick={() => setHasRevealed(true)}
                className="group font-display font-extrabold text-[15.5px]"
              >
                <Sparkles className="w-4.5 h-4.5 shrink-0" />
                <span>Xem kết quả</span>
                <ArrowRight className="w-4.5 h-4.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
              </Button>
            ) : (
              <Button
                variant="outline"
                size="md"
                radius="lg"
                fullWidth
                onClick={onBackToProfile}
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>Chỉnh sửa hồ sơ (Bước 2)</span>
              </Button>
            )}
          </div>
        </Card>
      </div>
    );
  }

  if (isUnpaired) {
    return (
      <div className="relative pb-8 pt-4">
        <Card
          variant="spotlight"
          padding="lg"
          className="max-w-lg mx-auto text-center space-y-5"
        >
          <div className="w-16 h-16 rounded-full bg-[#EFEAFD] border border-[#DCD2FA] text-[#921B3D] flex items-center justify-center mx-auto">
            <Gift className="w-7 h-7" />
          </div>

          <div className="space-y-2">
            <p className="text-eyebrow text-[#921B3D]">
              Đợt {batch?.code} · Chưa có cặp (Số lẻ)
            </p>
            <h1 className="font-display text-[23px] font-extrabold text-[#24212D] leading-snug">
              Lượt này hơi lẻ 1 chút rồi!
            </h1>
            <p className="text-[14px] text-[#5C5668] leading-relaxed">
              Bạn sẽ được ưu tiên ghép ở đợt kế tiếp hoặc nhận lượt bốc thăm đặc
              biệt tại quầy BTC.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <Button
              variant="primary"
              size="md"
              radius="lg"
              fullWidth
              onClick={onLeaveBatch}
            >
              <span>Tham gia đợt kế tiếp (Nhập mã mới)</span>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Matched Blind Box Reveal (FR-04 Blurred Portrait + FR-05 0-10 Score & Breakdown)
  const partner = match.partner || {};
  const breakdown = match.scoreBreakdown || {};
  const sharedTagLabels = Array.isArray(breakdown.sharedTagLabels)
    ? breakdown.sharedTagLabels
    : [];
  const overlappingSlotLabels = Array.isArray(breakdown.overlappingSlotLabels)
    ? breakdown.overlappingSlotLabels
    : [];
  const scoreDisplay = Number(match.compatibilityScore || 0).toFixed(1);

  return (
    <div className="relative pb-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-[560px] h-[560px] rounded-full bg-[#F47461]/14 blur-3xl -z-10"
      />

      <header className="text-center space-y-2.5 mb-8">
        <div className="flex justify-center">
          <Badge variant="glass" size="md">
            <Sparkles className="w-3.5 h-3.5 text-[#F47461]" />
            <span>Đợt {batch?.code} · Kết quả ghép 1-1</span>
          </Badge>
        </div>

        <h1 className="text-hero text-[26px] sm:text-[36px] text-white">
          Đã tìm thấy người{' '}
          <WavyUnderline color="#F47461" className="text-white">
            trùng nhịp
          </WavyUnderline>{' '}
          với bạn!
        </h1>
      </header>

      <div className="max-w-[520px] mx-auto">
        <Card
          variant="spotlight"
          padding="none"
          className="overflow-hidden text-left"
        >
          {/* Top Progressive Reveal Portrait Area (Blurred at Step 3 -> Clear at Step 5) */}
          <div className="relative bg-gradient-to-br from-[#24212D] via-[#3A2233] to-[#631028] px-6 pt-7 pb-6 text-center text-white space-y-3">
            <div className="relative w-28 h-28 mx-auto rounded-full overflow-hidden border-[3px] border-white/90 shadow-xl">
              {partner.portraitSignedUrl ? (
                <>
                  <img
                    src={partner.portraitSignedUrl}
                    alt="Ảnh chân dung ẩn danh của đối phương (đang làm mờ)"
                    className="w-full h-full object-cover blur-md scale-110 select-none pointer-events-none"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-[#24212D]/20 flex items-center justify-center"
                  >
                    <EyeOff className="w-6 h-6 text-white drop-shadow" />
                  </div>
                </>
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#B9A5EF] via-[#F47461]/80 to-[#921B3D] flex flex-col items-center justify-center text-[#24212D]">
                  <EyeOff className="w-5 h-5 mb-0.5 stroke-[2.3]" />
                  <span className="font-display text-[13px] font-extrabold">
                    Hộp mù
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-1">
              <p className="text-eyebrow text-[#F47461]">
                {partner.displayAlias || 'Ẩn số FTU'} · Sinh viên FTU
              </p>
              <div className="inline-flex items-baseline gap-1.5 justify-center">
                <span className="font-display text-[36px] font-extrabold leading-none tracking-tight text-white">
                  {scoreDisplay}
                </span>
                <span className="font-display text-[16px] font-bold text-white/75">
                  / 10
                </span>
              </div>
              <p className="text-[12.5px] font-semibold text-[#EFEAFD]">
                Điểm tương thích · {breakdown.summary || 'Ghép theo sở thích & lịch rảnh'}
              </p>
            </div>

            {partner.hasPortrait ? (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/14 border border-white/20 text-[11.5px] font-semibold text-white/95">
                <EyeOff className="w-3.5 h-3.5 text-[#F47461] shrink-0" />
                <span>Ảnh sẽ mở rõ khi xác nhận gặp mặt ở Bước 5</span>
              </div>
            ) : null}
          </div>

          {/* Score Breakdown Details */}
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E8E0D9]">
              <span className="inline-flex items-center gap-2 font-display text-[14.5px] font-extrabold text-[#24212D]">
                <BarChart3 className="w-4 h-4 text-[#921B3D]" />
                <span>Chi tiết điểm chung</span>
              </span>
              <Badge variant="burgundy" size="sm">
                Mã hẹn: {match.recognitionCode}
              </Badge>
            </div>

            <div className="space-y-2.5">
              {/* Shared Interests */}
              <div className="rounded-[16px] bg-[#EFEAFD] border border-[#DCD2FA] px-3.5 py-3 flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#B9A5EF] text-[#24212D] flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-[13.5px] font-extrabold text-[#24212D]">
                    {sharedTagLabels.length > 0
                      ? `Trùng ${sharedTagLabels.length} chủ đề quan tâm`
                      : 'Chủ đề bổ trợ mới mẻ'}
                  </p>
                  <p className="text-[12px] text-[#5C5668] mt-0.5">
                    {sharedTagLabels.length > 0
                      ? sharedTagLabels.join(' · ')
                      : 'Hai bạn có góc nhìn mới để chia sẻ cùng nhau'}
                  </p>
                </div>
              </div>

              {/* Shared Schedule */}
              <div className="rounded-[16px] bg-[#FFF1EE] border border-[#FBD3CC] px-3.5 py-3 flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#F47461] text-[#24212D] flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-[13.5px] font-extrabold text-[#24212D]">
                    {overlappingSlotLabels.length > 0
                      ? `Trùng ${overlappingSlotLabels.length} khung giờ rảnh`
                      : 'Linh hoạt gặp trực tiếp tại buổi showcase'}
                  </p>
                  <p className="text-[12px] text-[#5C5668] mt-0.5">
                    {overlappingSlotLabels.length > 0
                      ? overlappingSlotLabels.slice(0, 3).join(' · ')
                      : 'Trao đổi nhanh ở Bước 4 để chốt góc ngồi 18 phút'}
                  </p>
                </div>
              </div>

              {/* Partner Club (Layer 2 info) */}
              <div className="rounded-[16px] bg-[#FBF8F4] border border-[#E8E0D9] px-3.5 py-3 flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#24212D] text-white flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-[13.5px] font-extrabold text-[#24212D]">
                    CLB tại FTU
                  </p>
                  <p className="text-[12px] text-[#5C5668] mt-0.5">
                    {partner.club || NO_CLUB_LABEL}
                  </p>
                </div>
              </div>
            </div>

            <Button
              variant="primary"
              size="lg"
              radius="lg"
              fullWidth
              onClick={onProceedToChat}
              className="group font-display font-extrabold text-[15.5px] mt-2"
            >
              <span>Mở khóa &amp; Nhắn tin ẩn danh (Bước 4)</span>
              <ArrowRight className="w-4.5 h-4.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
