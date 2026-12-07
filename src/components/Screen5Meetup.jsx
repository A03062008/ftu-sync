import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarClock,
  MapPin,
  Hourglass,
  ShieldCheck,
  Ticket,
  Check,
  Sparkles,
  BellRing,
  Lock,
  AlertTriangle,
  QrCode,
  CheckCircle2,
  SlidersHorizontal,
  Edit3,
} from 'lucide-react';
import { BLIND_BOXES, FTU_VENUES, MEETUP_SLOTS } from '../data/demoData';
import BlurredAvatar from './BlurredAvatar';
import { CancelVoucherModal, QrUnlockLayer3Modal } from './Screen5DemoModals';

function StylizedQrSvg({ seed = 0, accent = '#9B1C2E' }) {
  // Deterministic 7x7 pattern for crisp visual voucher QR
  const cells = [];
  for (let r = 0; r < 7; r += 1) {
    for (let c = 0; c < 7; c += 1) {
      const isCorner =
        (r < 2 && c < 2) || (r < 2 && c > 4) || (r > 4 && c < 2);
      const isFilled = isCorner || (r * 7 + c * 3 + seed) % 2 === 0;
      if (isFilled) {
        cells.push({ r, c, isCorner });
      }
    }
  }

  return (
    <svg
      viewBox="0 0 70 70"
      className="w-20 h-20 rounded-xl bg-white p-1.5 border border-[#1F2937]/10 shrink-0"
      aria-hidden="true"
    >
      {cells.map((cell) => (
        <rect
          key={`${cell.r}-${cell.c}`}
          x={cell.c * 10 + 1}
          y={cell.r * 10 + 1}
          width="8"
          height="8"
          rx="2"
          fill={cell.isCorner ? accent : '#1F2937'}
        />
      ))}
    </svg>
  );
}

function formatTime(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function Screen5Meetup({ selectedBox, onReset }) {
  const box = selectedBox || BLIND_BOXES[0];

  const [selectedSlotId, setSelectedSlotId] = useState(MEETUP_SLOTS[0].id);
  const [selectedVenueId, setSelectedVenueId] = useState(FTU_VENUES[0].id);
  const [escrowEnabled, setEscrowEnabled] = useState(true);
  const [phase, setPhase] = useState('setup'); // 'setup' | 'confirmed'

  // Live 18-minute hourglass countdown (1080 seconds)
  const [secondsLeft, setSecondsLeft] = useState(18 * 60);

  // Demo Showcase Modals
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isQrUnlockOpen, setIsQrUnlockOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [phase]);

  useEffect(() => {
    if (phase !== 'confirmed') return;
    setSecondsLeft(18 * 60);
    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [phase]);

  const currentSlot =
    MEETUP_SLOTS.find((s) => s.id === selectedSlotId) || MEETUP_SLOTS[0];
  const currentVenue =
    FTU_VENUES.find((v) => v.id === selectedVenueId) || FTU_VENUES[0];

  const progressRatio = secondsLeft / (18 * 60);
  const circumference = 2 * Math.PI * 58;
  const strokeDashoffset = circumference * (1 - progressRatio);

  return (
    <motion.div
      key="screen-5"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      <AnimatePresence mode="wait">
        {phase === 'setup' ? (
          <motion.div
            key="meetup-setup"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            {/* Header Strip */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#9B1C2E] bg-[#FDF2F4] border border-[#F5CFD6] px-3 py-1 rounded-full mb-2">
                  <Hourglass className="w-3.5 h-3.5" />
                  Bước 5 · Khớp lịch 1 chạm, Đồng hồ cát 18 phút & Ký quỹ
                </span>
                <h1 className="text-[22px] sm:text-[27px] font-extrabold text-[#1F2937] tracking-tight">
                  Chốt kèo 18 phút cùng{' '}
                  <span className="text-[#9B1C2E]">{box.anonName}</span>
                </h1>
              </div>

              <div className="inline-flex items-center gap-2.5 bg-white border border-[#1F2937]/[0.07] rounded-2xl px-3.5 py-2 shadow-[0_2px_10px_rgba(31,41,55,0.03)] self-start sm:self-auto">
                <BlurredAvatar
                  gradient={box.avatarGradient}
                  code={box.code}
                  size="sm"
                />
                <div className="text-[12px] leading-tight">
                  <p className="font-extrabold text-[#1F2937]">
                    {box.anonName} · {box.matchScore}%
                  </p>
                  <p className="text-[#6B7280] font-medium">{box.layer2.major}</p>
                </div>
              </div>
            </div>

            {/* 2-Column Desktop Bento Grid */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
              {/* LEFT COLUMN: Part A — 1-Tap Overlapping Slots + Venues */}
              <div className="md:col-span-6 space-y-5">
                {/* Part A: 3 Overlapping Free Slots */}
                <section className="bg-white rounded-3xl p-5 border border-[#1F2937]/[0.07] shadow-[0_2px_14px_rgba(31,41,55,0.04)] space-y-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-[15.5px] font-extrabold text-[#1F2937] flex items-center gap-2">
                        <CalendarClock className="w-4.5 h-4.5 text-[#9B1C2E]" />
                        <span>Khớp lịch 1 chạm tại trường</span>
                      </h2>
                      <p className="text-[12px] text-[#6B7280] mt-0.5">
                        3 khung giờ 18 phút trùng nhau giữa hai bạn — chạm để chọn ngay
                      </p>
                    </div>
                    <span className="text-[11px] font-bold text-[#9B1C2E] bg-[#FDF2F4] border border-[#F5CFD6] px-2.5 py-0.5 rounded-full shrink-0">
                      3 ca trùng
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {MEETUP_SLOTS.map((slot) => {
                      const isSelected = slot.id === selectedSlotId;
                      return (
                        <motion.button
                          key={slot.id}
                          type="button"
                          whileTap={{ scale: 0.985 }}
                          onClick={() => setSelectedSlotId(slot.id)}
                          className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                            isSelected
                              ? 'bg-[#9B1C2E] text-white border-[#9B1C2E] shadow-[0_10px_22px_-6px_rgba(155,28,46,0.45)]'
                              : 'bg-[#FAF8F6] hover:bg-[#FDF2F4]/60 text-[#1F2937] border-[#9B1C2E]/20 hover:border-[#9B1C2E]/50'
                          }`}
                        >
                          <div className="space-y-1 min-w-0">
                            <span
                              className={`inline-block text-[10.5px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                                isSelected
                                  ? 'bg-white/18 text-white'
                                  : 'bg-[#FDF2F4] text-[#9B1C2E] border border-[#F5CFD6]'
                              }`}
                            >
                              {slot.badge}
                            </span>
                            <p
                              className={`text-[13.5px] sm:text-[14px] font-extrabold leading-snug ${
                                isSelected ? 'text-white' : 'text-[#1F2937]'
                              }`}
                            >
                              {slot.fullLabel}
                            </p>
                          </div>

                          <span
                            className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-all ${
                              isSelected
                                ? 'bg-white text-[#9B1C2E] border-white'
                                : 'bg-white border-[#9B1C2E]/30'
                            }`}
                          >
                            {isSelected ? (
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            ) : null}
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>
                </section>

                {/* FTU Campus Venue Selector */}
                <section className="bg-white rounded-3xl p-5 border border-[#1F2937]/[0.07] shadow-[0_2px_14px_rgba(31,41,55,0.04)] space-y-3.5">
                  <div>
                    <h2 className="text-[15.5px] font-extrabold text-[#1F2937] flex items-center gap-2">
                      <MapPin className="w-4.5 h-4.5 text-[#9B1C2E]" />
                      <span>Chọn địa điểm quanh FTU</span>
                    </h2>
                    <p className="text-[12px] text-[#6B7280] mt-0.5">
                      Không gian công cộng sáng sủa, an toàn ngay khu Chùa Láng
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {FTU_VENUES.map((venue) => {
                      const isSelected = venue.id === selectedVenueId;
                      return (
                        <button
                          key={venue.id}
                          type="button"
                          onClick={() => setSelectedVenueId(venue.id)}
                          className={`text-left p-3 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                            isSelected
                              ? 'bg-[#FDF2F4] border-[#9B1C2E] text-[#9B1C2E] shadow-xs'
                              : 'bg-[#FAF8F6] hover:bg-[#FDF2F4]/50 border-[#1F2937]/[0.08] text-[#1F2937]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-1">
                            <p className="text-[13px] font-extrabold leading-snug">
                              {venue.name}
                            </p>
                            {isSelected ? (
                              <CheckCircle2 className="w-4 h-4 text-[#9B1C2E] shrink-0" />
                            ) : null}
                          </div>
                          <div>
                            <p className="text-[11px] font-semibold text-[#6B7280]">
                              {venue.distance}
                            </p>
                            <p className="text-[10.5px] text-[#6B7280]">
                              {venue.vibe}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>

              {/* RIGHT COLUMN: Part B — 18-Min Hourglass Rule + 25k Escrow + Confirm CTA */}
              <div className="md:col-span-6 space-y-5">
                {/* Hard-Stop 18-Minute Rule Card */}
                <section className="bg-gradient-to-br from-white via-[#FFFDFD] to-[#FDF2F4] rounded-3xl p-5 border border-[#9B1C2E]/25 shadow-[0_6px_22px_rgba(155,28,46,0.07)] space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-[#9B1C2E] text-white flex items-center justify-center shrink-0 shadow-sm shadow-[#9B1C2E]/30">
                      <Hourglass className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-[#9B1C2E]">
                        <BellRing className="w-3 h-3" />
                        Cơ chế Đồng hồ cát 18 phút
                      </span>
                      <h2 className="text-[15.5px] font-extrabold text-[#1F2937] mt-0.5">
                        Quy tắc Hard-Stop 18 phút
                      </h2>
                      <p className="text-[13px] text-[#4B5563] leading-relaxed mt-1">
                        Hết giờ có chuông báo hợp pháp để về học tiếp — không bao giờ sợ ngồi gượng.
                      </p>
                    </div>
                  </div>
                </section>

                {/* Escrow 25.000đ Toggle Card */}
                <section
                  className={`rounded-3xl p-5 border transition-all ${
                    escrowEnabled
                      ? 'bg-white border-[#9B1C2E]/35 shadow-[0_6px_22px_rgba(155,28,46,0.08)]'
                      : 'bg-white border-[#1F2937]/[0.08] shadow-[0_2px_14px_rgba(31,41,55,0.04)]'
                  } space-y-4`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
                          escrowEnabled
                            ? 'bg-[#FDF2F4] text-[#9B1C2E] border border-[#F5CFD6]'
                            : 'bg-[#FAF8F6] text-[#6B7280] border border-[#1F2937]/10'
                        }`}
                      >
                        <Ticket className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-[15.5px] font-extrabold text-[#1F2937]">
                            Ký quỹ chống bùng kèo (Escrow 25.000đ)
                          </h2>
                        </div>
                        <p className="text-[12.5px] text-[#6B7280] leading-relaxed mt-1">
                          Mỗi bên treo 1 voucher đồ uống 25k. Nếu đến đúng hẹn, mỗi người tự dùng mã của mình; nếu bận đột xuất hủy sát giờ, voucher tự động gửi tặng người chờ.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={escrowEnabled}
                      aria-label="Bật hoặc tắt Ký quỹ chống bùng kèo 25.000đ"
                      onClick={() => setEscrowEnabled(!escrowEnabled)}
                      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors duration-200 cursor-pointer focus:outline-none focus:ring-3 focus:ring-[#9B1C2E]/25 ${
                        escrowEnabled ? 'bg-[#9B1C2E]' : 'bg-[#D1D5DB]'
                      }`}
                    >
                      <motion.span
                        layout
                        transition={{
                          type: 'spring',
                          stiffness: 500,
                          damping: 32,
                        }}
                        className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm ${
                          escrowEnabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Escrow Visual Summary */}
                  <div className="rounded-2xl bg-[#FAF8F6] border border-[#1F2937]/[0.06] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-[12px]">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-xl bg-white border border-[#1F2937]/10 flex items-center justify-center text-[#9B1C2E] shrink-0">
                        <Lock className="w-3.5 h-3.5" />
                      </span>
                      <div>
                        <p className="font-bold text-[#1F2937]">Ví của bạn</p>
                        <p className="text-[#6B7280]">
                          {escrowEnabled ? 'Treo 1 voucher 25k' : 'Không ký quỹ'}
                        </p>
                      </div>
                    </div>

                    <span className="self-start sm:self-center text-[11px] font-extrabold text-[#9B1C2E] bg-[#FDF2F4] border border-[#F5CFD6] px-2.5 py-1 rounded-full whitespace-nowrap">
                      ⇄ Đảm bảo 2 chiều
                    </span>

                    <div className="sm:text-right">
                      <p className="font-bold text-[#1F2937]">{box.anonName}</p>
                      <p className="text-[#6B7280]">
                        {escrowEnabled ? 'Treo 1 voucher 25k' : 'Không ký quỹ'}
                      </p>
                    </div>
                  </div>
                </section>

                {/* Summary + Confirm CTA */}
                <section className="bg-white rounded-3xl p-5 border border-[#1F2937]/[0.07] shadow-[0_2px_14px_rgba(31,41,55,0.04)] space-y-3.5">
                  <div className="space-y-1 text-[12.5px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#6B7280] font-medium">Khung giờ đã chọn</span>
                      <span className="font-bold text-[#1F2937] text-right">
                        {currentSlot.day} · {currentSlot.time}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#6B7280] font-medium">Địa điểm gặp mặt</span>
                      <span className="font-bold text-[#9B1C2E] text-right">
                        {currentVenue.name}
                      </span>
                    </div>
                  </div>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.99 }}
                    onClick={() => setPhase('confirmed')}
                    className="w-full py-4 px-5 rounded-2xl bg-[#9B1C2E] hover:bg-[#7E1423] text-white font-extrabold text-[15px] flex items-center justify-center gap-2 shadow-[0_10px_24px_-6px_rgba(155,28,46,0.5)] cursor-pointer transition-all"
                  >
                    <ShieldCheck className="w-5 h-5 shrink-0" />
                    <span>
                      {escrowEnabled
                        ? 'Chốt kèo & Treo Voucher 25k'
                        : 'Chốt kèo 18 phút ngay'}
                    </span>
                  </motion.button>
                </section>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="meetup-confirmed"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="space-y-6"
          >
            {/* Confirmed Status Banner */}
            <section className="bg-gradient-to-r from-[#9B1C2E] to-[#B8253A] text-white rounded-3xl p-5 sm:p-6 shadow-[0_14px_30px_-10px_rgba(155,28,46,0.45)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white/18 text-white text-[11.5px] font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Trạng thái Kèo đã xác nhận</span>
                </div>
                <h1 className="text-[22px] sm:text-[26px] font-extrabold leading-tight">
                  Hẹn gặp {box.anonName} tại {currentVenue.name}
                </h1>
                <p className="text-[13px] text-white/90 font-medium flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="inline-flex items-center gap-1">
                    <CalendarClock className="w-3.5 h-3.5" />
                    {currentSlot.fullLabel}
                  </span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => setPhase('setup')}
                className="inline-flex items-center gap-1.5 self-start sm:self-center px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[12px] font-bold transition-colors cursor-pointer shrink-0"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Đổi lịch / quán</span>
              </button>
            </section>

            {/* 2-Column Confirmed Dashboard: Countdown + 2 Voucher QR Cards */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
              {/* Left (5 cols): 18-Minute Hourglass Countdown */}
              <section className="md:col-span-5 bg-white rounded-3xl p-5 border border-[#1F2937]/[0.07] shadow-[0_3px_18px_rgba(31,41,55,0.04)] flex flex-col items-center justify-center text-center space-y-4">
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#9B1C2E] bg-[#FDF2F4] border border-[#F5CFD6] px-3 py-1 rounded-full">
                  <Hourglass className="w-3.5 h-3.5" />
                  Đồng hồ cát Hard-Stop
                </span>

                <div className="relative w-40 h-40 flex items-center justify-center">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 132 132">
                    <circle
                      cx="66"
                      cy="66"
                      r="58"
                      fill="none"
                      stroke="#F3F0EC"
                      strokeWidth="9"
                    />
                    <circle
                      cx="66"
                      cy="66"
                      r="58"
                      fill="none"
                      stroke="#9B1C2E"
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      className="transition-all duration-700"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center px-4">
                    <span className="text-[28px] font-extrabold text-[#1F2937] tabular-nums tracking-tight leading-none">
                      {formatTime(secondsLeft)}
                    </span>
                    <span className="text-[10px] font-bold text-[#9B1C2E] uppercase tracking-wider mt-1.5">
                      Đếm ngược
                    </span>
                  </div>
                </div>

                <p className="text-[12.5px] text-[#6B7280] leading-relaxed max-w-xs">
                  Khi đến nơi, quét QR để bắt đầu phiên trò chuyện 18 phút. Hết giờ có chuông báo hợp pháp để về học tiếp!
                </p>
              </section>

              {/* Right (7 cols): Dual 25k Voucher QR Tickets */}
              <section className="md:col-span-7 bg-white rounded-3xl p-5 border border-[#1F2937]/[0.07] shadow-[0_3px_18px_rgba(31,41,55,0.04)] flex flex-col justify-between space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-[16px] font-extrabold text-[#1F2937] flex items-center gap-2">
                      <Ticket className="w-4.5 h-4.5 text-[#9B1C2E]" />
                      <span>Mã QR Voucher 25k của 2 người</span>
                    </h2>
                    <p className="text-[12px] text-[#6B7280] mt-0.5">
                      Áp dụng tại {currentVenue.name} · Mở khóa tự do khi check-in đúng hẹn
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full shrink-0">
                    <Lock className="w-3 h-3" />
                    Escrow an toàn
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Your Voucher */}
                  <div className="rounded-2xl bg-[#FAF8F6] border border-[#1F2937]/[0.07] p-3.5 flex items-center gap-3">
                    <StylizedQrSvg seed={3} accent="#9B1C2E" />
                    <div className="min-w-0 space-y-1">
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#9B1C2E] bg-[#FDF2F4] px-2 py-0.5 rounded-md">
                        Voucher của bạn
                      </span>
                      <p className="text-[16px] font-extrabold text-[#1F2937]">
                        25.000đ
                      </p>
                      <p className="text-[11px] font-mono text-[#6B7280] truncate">
                        #FTU-V25-KIET
                      </p>
                      <p className="text-[10.5px] font-semibold text-emerald-700">
                        ● Đang treo ký quỹ
                      </p>
                    </div>
                  </div>

                  {/* Peer Voucher */}
                  <div className="rounded-2xl bg-[#FAF8F6] border border-[#1F2937]/[0.07] p-3.5 flex items-center gap-3">
                    <StylizedQrSvg seed={9} accent="#1F2937" />
                    <div className="min-w-0 space-y-1">
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#4B5563] bg-white border border-[#1F2937]/10 px-2 py-0.5 rounded-md">
                        Voucher {box.anonName}
                      </span>
                      <p className="text-[16px] font-extrabold text-[#1F2937]">
                        25.000đ
                      </p>
                      <p className="text-[11px] font-mono text-[#6B7280] truncate">
                        #FTU-V25-{box.code.replace('#', '')}
                      </p>
                      <p className="text-[10.5px] font-semibold text-emerald-700">
                        ● Đã ký quỹ đối ứng
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#FDF2F4]/70 border border-[#F5CFD6] px-3.5 py-2.5 text-[12px] text-[#9B1C2E] font-medium flex items-center gap-2">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>
                    Đến đúng hẹn → quét QR gặp mặt để dùng mã của mình & mở khóa toàn bộ Lớp 3!
                  </span>
                </div>
              </section>
            </div>

            {/* DEMO SHOWCASE CONTROL BOX (Dashed Border at Bottom) */}
            <section className="rounded-3xl border-2 border-dashed border-[#9B1C2E]/35 bg-white/85 p-5 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-[#FDF2F4] text-[#9B1C2E] flex items-center justify-center shrink-0">
                    <SlidersHorizontal className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="text-[14.5px] font-extrabold text-[#1F2937]">
                      Bảng điều khiển Demo Showcase
                    </h3>
                    <p className="text-[11.5px] text-[#6B7280]">
                      Chọn 1 trong 2 kịch bản giả lập bên dưới để trình diễn trực tiếp trước giảng viên
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center text-[10.5px] font-bold uppercase tracking-wider text-[#9B1C2E] bg-[#FDF2F4] border border-[#F5CFD6] px-2.5 py-1 rounded-full self-start sm:self-center">
                  Presenter Mode
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Orange Simulation Button: Sudden Cancel / Voucher Transfer */}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  onClick={() => setIsCancelModalOpen(true)}
                  className="w-full py-3.5 px-4 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-[13.5px] flex items-center justify-center gap-2 shadow-[0_8px_20px_-6px_rgba(245,158,11,0.55)] transition-all cursor-pointer text-center"
                >
                  <AlertTriangle className="w-4.5 h-4.5 shrink-0" />
                  <span>Giả lập sự cố: Bận đột xuất / Hủy kèo sát giờ</span>
                </motion.button>

                {/* Green Simulation Button: Meet & Scan QR to Unlock Layer 3 */}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  onClick={() => setIsQrUnlockOpen(true)}
                  className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[13.5px] flex items-center justify-center gap-2 shadow-[0_8px_20px_-6px_rgba(5,150,105,0.5)] transition-all cursor-pointer text-center"
                >
                  <QrCode className="w-4.5 h-4.5 shrink-0" />
                  <span>Giả lập gặp mặt: Quét mã mở khóa Lớp 3</span>
                </motion.button>
              </div>
            </section>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Demo Modals */}
      <CancelVoucherModal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        box={box}
      />

      <QrUnlockLayer3Modal
        isOpen={isQrUnlockOpen}
        onClose={() => setIsQrUnlockOpen(false)}
        box={box}
        onReset={onReset}
      />
    </motion.div>
  );
}
