import { Clock, RefreshCw, ArrowLeft, Lock, Sparkles, CheckCircle2 } from 'lucide-react';
import { CURIOSITY_TAGS } from '../data/demoData';
import { NO_CLUB_LABEL } from '../utils/liveValidation';
import { Badge, Button, Card, WavyUnderline } from './ui';

/**
 * Step 3 Live Showcase placeholder for Phase A.
 * Displays real locked participant state ("Đang chờ ghép cặp") — zero fake blind boxes or AI.
 */
export default function Screen3LiveWaiting({
  participant,
  cohort,
  portraitUrl,
  isRefreshing = false,
  onRefreshStatus,
  onBackToProfile,
}) {
  const interestLabels = (participant?.interestTags || [])
    .map((id) => CURIOSITY_TAGS.find((t) => t.id === id)?.label || id);

  return (
    <div className="relative pb-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-[560px] h-[560px] rounded-full bg-[#F47461]/14 blur-3xl -z-10"
      />

      <header className="text-center space-y-2.5 mb-7">
        <div className="flex justify-center">
          <Badge variant="glass" size="md">
            <Clock className="w-3.5 h-3.5 text-[#F47461]" />
            <span>Live Showcase · Đang chờ ghép cặp</span>
          </Badge>
        </div>

        <h1 className="text-hero text-[26px] sm:text-[34px] text-white">
          Hồ sơ của bạn đang{' '}
          <WavyUnderline color="#F47461" className="text-white">
            chờ ghép cặp
          </WavyUnderline>
        </h1>

        <p className="text-[14px] text-white/85 max-w-lg mx-auto leading-relaxed">
          Host sẽ kích hoạt ghép cặp 1-1 cho cả lớp trong buổi showcase. Khi kết
          quả được công bố, Hộp mù Lớp 1 của bạn sẽ hiển thị ngay tại bước này.
        </p>
      </header>

      <Card
        variant="spotlight"
        padding="lg"
        className="max-w-xl mx-auto space-y-5 text-left"
      >
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            {portraitUrl ? (
              <img
                src={portraitUrl}
                alt="Ảnh chân dung đã lưu của bạn"
                className="w-14 h-14 rounded-full object-cover border-2 border-[#EFD2DB] shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-[#FBF0F3] border border-[#EFD2DB] text-[#921B3D] flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-eyebrow text-[#921B3D]">
                Hồ sơ đã xác nhận &amp; khóa
              </p>
              <h2 className="font-display text-[19px] font-extrabold text-[#24212D] truncate">
                {participant?.fullName || 'Sinh viên FTU'}
              </h2>
              <p className="text-[12px] text-[#6E6878] truncate">
                {participant?.emailMasked || '@ftu.edu.vn'} ·{' '}
                {participant?.adminClass}
              </p>
            </div>
          </div>

          <Badge variant="verified" size="sm">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Đã khóa</span>
          </Badge>
        </div>

        <div className="rounded-[16px] bg-[#EFEAFD] border border-[#DCD2FA] p-4 space-y-2 text-[13px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#5C5668] font-medium">Lớp showcase</span>
            <span className="font-display font-bold text-[#24212D] text-right">
              {cohort?.name || 'FTU Live Showcase'}
              {cohort?.major ? ` · ${cohort.major} ${cohort.cohort}` : ''}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#5C5668] font-medium">CLB</span>
            <span className="font-semibold text-[#24212D]">
              {participant?.club || NO_CLUB_LABEL}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#5C5668] font-medium">Số ca rảnh đã chọn</span>
            <span className="font-semibold text-[#921B3D]">
              {(participant?.availableSlots || []).length} ca trong tuần
            </span>
          </div>
        </div>

        {interestLabels.length > 0 ? (
          <div className="space-y-2">
            <p className="text-eyebrow text-[#6E6878]">3 chủ đề bạn đã chọn</p>
            <div className="flex flex-wrap gap-1.5">
              {interestLabels.map((label) => (
                <Badge key={label} variant="burgundy" size="sm">
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span>{label}</span>
                </Badge>
              ))}
            </div>
          </div>
        ) : null}

        <div className="rounded-[14px] bg-[#FBF8F4] border border-[#E8E0D9] px-4 py-3 text-[12.5px] text-[#5C5668] leading-relaxed">
          Mã truy cập của bạn đã được lưu tự động trên trình duyệt này. Khi tải
          lại trang, hệ thống sẽ tự nhận ra hồ sơ của bạn mà không cần đăng ký
          lại.
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-1">
          <Button
            variant="outline"
            size="md"
            radius="lg"
            fullWidth
            onClick={onBackToProfile}
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Xem hồ sơ Bước 2</span>
          </Button>
          <Button
            variant="primary"
            size="md"
            radius="lg"
            fullWidth
            disabled={isRefreshing}
            onClick={onRefreshStatus}
          >
            <RefreshCw
              className={`w-4 h-4 shrink-0 ${isRefreshing ? 'animate-spin' : ''}`}
            />
            <span>Kiểm tra lại trạng thái</span>
          </Button>
        </div>
      </Card>
    </div>
  );
}
