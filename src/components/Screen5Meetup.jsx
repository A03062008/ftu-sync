import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  CalendarClock,
  CalendarCheck,
  Coffee,
  Sun,
  Store,
  Hourglass,
  ShieldAlert,
  Ticket,
  Check,
  Sparkles,
  Lock,
  AlertTriangle,
  QrCode,
  CheckCircle2,
  SlidersHorizontal,
  Edit3,
  KeyRound,
  RotateCcw,
} from 'lucide-react';
import {
  BLIND_BOXES,
  FTU_VENUES,
  formatSlotKey,
  getOverlappingSlots,
} from '../data/demoData';
import {
  Badge,
  BrandLogo,
  Button,
  Card,
  NodeConstellation,
  SignalPair,
  WavyUnderline,
  BRAND_SLOGAN,
} from './ui';
import {
  CancelVoucherModal,
  QrUnlockLayer3Modal,
  UnsafeCancelModal,
} from './Screen5DemoModals';
import {
  DURATION,
  EASE_STANDARD,
  SPRING_POP,
  SPRING_TOGGLE,
} from '../utils/motion';

// Venue card pastel styling aligned with Page 5 (all dark Deep Ink text for WCAG AA)
const VENUE_STYLES = {
  highlands: {
    Icon: Coffee,
    bg: 'bg-white border-[#E8E0D9]',
    iconClass: 'text-[#921B3D]',
  },
  trachanh: {
    Icon: Sun,
    bg: 'bg-[#EFEAFD] border-[#DCD2FA]',
    iconClass: 'text-[#24212D]',
  },
  canteen: {
    Icon: Store,
    bg: 'bg-[#FFF1EE] border-[#FBD3CC]',
    iconClass: 'text-[#921B3D]',
  },
};

function StylizedQrSvg({ seed = 0, accent = '#921B3D' }) {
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
      className="w-20 h-20 rounded-[14px] bg-white p-1.5 border border-[#E8E0D9] shrink-0"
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
          fill={cell.isCorner ? accent : '#24212D'}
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

export default function Screen5Meetup({
  selectedBox,
  selectedSlots = [],
  sessionId,
  initialDraft = null,
  onDraftChange,
  onReset,
}) {
  const prefersReducedMotion = useReducedMotion();
  const box = selectedBox || BLIND_BOXES[0];

  // Dynamically generate up to 3 overlapping meetup slots between user & selected Blind Box
  const meetupSlots = useMemo(() => {
    const computed = getOverlappingSlots(selectedSlots, box);
    if (computed.length > 0) return computed.slice(0, 3);
    if (Array.isArray(box.overlappingSlots) && box.overlappingSlots.length > 0) {
      return box.overlappingSlots.slice(0, 3);
    }
    return (box.availableSlots || ['T4-2']).map(formatSlotKey).slice(0, 3);
  }, [selectedSlots, box]);

  const [selectedSlotId, setSelectedSlotId] = useState(() => {
    if (
      initialDraft?.selectedSlotId &&
      meetupSlots.some((s) => s.id === initialDraft.selectedSlotId)
    ) {
      return initialDraft.selectedSlotId;
    }
    return meetupSlots[0]?.id || 'T4-2';
  });
  const [selectedVenueId, setSelectedVenueId] = useState(() => {
    if (
      initialDraft?.selectedVenueId &&
      FTU_VENUES.some((v) => v.id === initialDraft.selectedVenueId)
    ) {
      return initialDraft.selectedVenueId;
    }
    return FTU_VENUES[0].id;
  });
  const [escrowEnabled, setEscrowEnabled] = useState(() =>
    typeof initialDraft?.escrowEnabled === 'boolean'
      ? initialDraft.escrowEnabled
      : true
  );
  const [phase, setPhase] = useState('setup'); // 'setup' | 'confirmed'

  // Persist per-box Step 5 draft selections across Step 5 <-> Step 4 navigation (guarded by sessionId)
  useEffect(() => {
    if (onDraftChange) {
      onDraftChange(
        box.id,
        {
          selectedSlotId,
          selectedVenueId,
          escrowEnabled,
        },
        sessionId
      );
    }
  }, [box.id, selectedSlotId, selectedVenueId, escrowEnabled, sessionId, onDraftChange]);

  // Mutually exclusive finalized outcome: null | 'cancelled_late' | 'cancelled_unsafe' | 'completed_qr'
  const [meetupOutcome, setMeetupOutcome] = useState(null);

  const [secondsLeft, setSecondsLeft] = useState(18 * 60);

  // Demo Showcase Modals
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isUnsafeModalOpen, setIsUnsafeModalOpen] = useState(false);
  const [isQrUnlockOpen, setIsQrUnlockOpen] = useState(false);

  // Keep selectedSlotId synced if meetupSlots changes
  useEffect(() => {
    if (
      meetupSlots.length > 0 &&
      !meetupSlots.some((s) => s.id === selectedSlotId)
    ) {
      setSelectedSlotId(meetupSlots[0].id);
    }
  }, [meetupSlots, selectedSlotId]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [phase]);

  useEffect(() => {
    if (phase !== 'confirmed' || meetupOutcome !== null) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [phase, meetupOutcome]);

  const handleConfirmMeetup = () => {
    setSecondsLeft(18 * 60);
    setMeetupOutcome(null);
    setPhase('confirmed');
  };

  const currentSlot =
    meetupSlots.find((s) => s.id === selectedSlotId) || meetupSlots[0];
  const currentVenue =
    FTU_VENUES.find((v) => v.id === selectedVenueId) || FTU_VENUES[0];

  const progressRatio = secondsLeft / (18 * 60);
  const circumference = 2 * Math.PI * 58;
  const strokeDashoffset = circumference * (1 - progressRatio);

  const isLocked = meetupOutcome !== null;

  return (
    <div className="space-y-6">
      {phase === 'setup' ? (
        <motion.div
          key="meetup-setup"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: DURATION.base, ease: EASE_STANDARD }}
          className="space-y-6"
        >
            {/* Editorial Headline */}
            <header className="space-y-1.5">
              <p className="text-eyebrow text-[#921B3D]">
                Bước 5 · Hẹn gặp 18 phút
              </p>
              <h1 className="text-hero text-[28px] sm:text-[34px] text-[#24212D]">
                Hẹn gặp {box.anonName}{' '}
                <WavyUnderline color="#F47461" className="text-[#921B3D]">
                  nhé.
                </WavyUnderline>
              </h1>
            </header>

            {/* 2-Column Layout: Left Selection Flow (7 cols) + Right Lavender Connection Ticket (5 cols) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* LEFT COLUMN: Dynamic Overlapping Slots + Campus Venues + 18-Min Rule */}
              <div className="lg:col-span-7 space-y-5">
                {/* Part A: Overlapping Free Slots (max 3) */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-[16.5px] font-extrabold text-[#24212D]">
                      Khung giờ trống trùng nhau
                    </h2>
                    <Badge variant="burgundy" size="sm">
                      {meetupSlots.length} ca trùng
                    </Badge>
                  </div>

                  <div className="space-y-2.5">
                    {meetupSlots.map((slot, idx) => {
                      const isSelected = slot.id === currentSlot?.id;
                      return (
                        <motion.button
                          key={slot.id}
                          type="button"
                          whileHover={prefersReducedMotion ? undefined : { y: -1.5 }}
                          whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
                          transition={{ duration: DURATION.fast, ease: EASE_STANDARD }}
                          onClick={() => setSelectedSlotId(slot.id)}
                          aria-pressed={isSelected}
                          className={`w-full text-left px-5 py-4 rounded-[20px] border transition-[background-color,border-color,box-shadow,color] duration-150 cursor-pointer flex items-center justify-between gap-3 ${
                            isSelected
                              ? 'bg-[#921B3D] text-white border-[#921B3D] shadow-[var(--shadow-cta-burgundy)]'
                              : 'bg-white hover:bg-[#FBF0F3]/60 text-[#24212D] border-[#E8E0D9] hover:border-[#921B3D]/45 shadow-[var(--shadow-card)]'
                          }`}
                        >
                          <div className="space-y-1 min-w-0">
                            <span
                              className={`block text-eyebrow ${
                                isSelected ? 'text-white/80' : 'text-[#921B3D]'
                              }`}
                            >
                              {idx === 0
                                ? `Khung sớm nhất · ${slot.caLabel}`
                                : `Khung khác · ${slot.caLabel}`}
                            </span>
                            <p
                              className={`font-display text-[19px] sm:text-[21px] font-extrabold leading-tight tracking-[-0.015em] ${
                                isSelected ? 'text-white' : 'text-[#24212D]'
                              }`}
                            >
                              {slot.day} · {slot.time}
                            </p>
                            <p
                              className={`text-[12px] font-medium ${
                                isSelected ? 'text-white/85' : 'text-[#5C5668]'
                              }`}
                            >
                              Điểm hẹn nhận diện: {slot.campusSpot}
                            </p>
                          </div>

                          <span
                            className={`w-7 h-7 rounded-full border flex items-center justify-center shrink-0 transition-colors duration-150 ${
                              isSelected
                                ? 'bg-white text-[#921B3D] border-white'
                                : 'bg-[#FBF8F4] border-[#D6CBC0]'
                            }`}
                          >
                            <AnimatePresence initial={false}>
                              {isSelected ? (
                                <motion.span
                                  key="slot-check"
                                  initial={
                                    prefersReducedMotion
                                      ? false
                                      : { scale: 0.4, opacity: 0 }
                                  }
                                  animate={{ scale: 1, opacity: 1 }}
                                  exit={{ scale: 0.4, opacity: 0 }}
                                  transition={
                                    prefersReducedMotion
                                      ? { duration: 0.1 }
                                      : SPRING_POP
                                  }
                                  className="inline-flex items-center justify-center"
                                >
                                  <Check className="w-4 h-4 stroke-[3]" />
                                </motion.span>
                              ) : null}
                            </AnimatePresence>
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>
                </section>

                {/* Part B: Campus Venue Selector (3 Pastel/Tinted Cards) */}
                <section className="space-y-3">
                  <h2 className="font-display text-[16.5px] font-extrabold text-[#24212D]">
                    Địa điểm gặp quanh FTU
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {FTU_VENUES.map((venue) => {
                      const isSelected = venue.id === selectedVenueId;
                      const style =
                        VENUE_STYLES[venue.id] || VENUE_STYLES.highlands;
                      const VenueIcon = style.Icon;

                      return (
                        <motion.button
                          key={venue.id}
                          type="button"
                          whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                          whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                          transition={{ duration: DURATION.fast, ease: EASE_STANDARD }}
                          onClick={() => setSelectedVenueId(venue.id)}
                          aria-pressed={isSelected}
                          className={`text-left p-4 rounded-[20px] border transition-[border-color,box-shadow,background-color] duration-150 cursor-pointer flex flex-col justify-between min-h-[138px] ${
                            style.bg
                          } ${
                            isSelected
                              ? 'border-[#921B3D] ring-2 ring-[#921B3D]/20 shadow-[var(--shadow-card-hover)]'
                              : 'hover:border-[#921B3D]/45'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <VenueIcon
                              className={`w-5 h-5 shrink-0 ${style.iconClass}`}
                            />
                            <span
                              className={`w-5 h-5 rounded-full flex items-center justify-center border transition-colors duration-150 shrink-0 ${
                                isSelected
                                  ? 'bg-[#921B3D] border-[#921B3D] text-white'
                                  : 'border-[#24212D]/20 bg-white/60'
                              }`}
                            >
                              <AnimatePresence initial={false}>
                                {isSelected ? (
                                  <motion.span
                                    key="venue-check"
                                    initial={
                                      prefersReducedMotion
                                        ? false
                                        : { scale: 0.4, opacity: 0 }
                                    }
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0.4, opacity: 0 }}
                                    transition={
                                      prefersReducedMotion
                                        ? { duration: 0.1 }
                                        : SPRING_POP
                                    }
                                    className="inline-flex items-center justify-center"
                                  >
                                    <Check className="w-3 h-3 stroke-[3]" />
                                  </motion.span>
                                ) : null}
                              </AnimatePresence>
                            </span>
                          </div>

                          <div className="mt-4 space-y-1">
                            <p className="font-display text-[14.5px] font-extrabold text-[#24212D] leading-snug">
                              {venue.name}
                            </p>
                            <p className="text-[11.5px] text-[#5C5668] leading-snug">
                              {venue.distance} · {venue.vibe}
                            </p>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </section>

                {/* Part C: 18-Minute Hourglass Rule (Dashed Warm Paper Card) */}
                <Card
                  variant="dashed"
                  padding="sm"
                  radius="lg"
                  className="flex items-start gap-3.5"
                >
                  <div className="w-10 h-10 rounded-[12px] bg-[#24212D] text-white flex items-center justify-center shrink-0">
                    <Hourglass className="w-4.5 h-4.5" />
                  </div>
                  <div className="space-y-0.5">
                    <h3 className="font-display text-[14.5px] font-extrabold text-[#24212D]">
                      Giới hạn 18 phút
                    </h3>
                    <p className="text-[12.5px] text-[#5C5668] leading-relaxed">
                      Hết 18 phút, ứng dụng sẽ báo giờ để hai bạn chủ động quay
                      lại lớp học, tránh cảm giác ngại khi kết thúc.
                    </p>
                  </div>
                </Card>
              </div>

              {/* RIGHT COLUMN: Collectible Lavender 18-Minute Connection Ticket + Primary CTA + Optional Voucher Toggle */}
              <div className="lg:col-span-5 space-y-4">
                <Card variant="ticket" padding="none" className="relative">
                  {/* Top Lavender Ticket Header Band (Deep Ink text strictly enforced) */}
                  <div className="relative overflow-hidden bg-[#B9A5EF]/75 px-5 pt-5 pb-6 text-[#24212D]">
                    <NodeConstellation
                      tone="paper"
                      className="absolute -top-6 -right-4 w-36 h-36 opacity-55"
                    />

                    <div className="relative z-10 flex items-center justify-between gap-2 mb-4">
                      <span className="text-eyebrow text-[#24212D]/85">
                        Lời hẹn 18 phút
                      </span>
                      <Badge variant="ink" size="sm">
                        Sẵn sàng xác nhận
                      </Badge>
                    </div>

                    <div className="relative z-10 flex items-center gap-3.5">
                      <SignalPair
                        leftLabel="Bạn"
                        rightLabel={box.code}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="font-display text-[20px] font-extrabold text-[#24212D] leading-tight">
                          Bạn × {box.anonName}
                        </p>
                        <p className="text-[12px] font-medium text-[#24212D]/80 truncate mt-0.5">
                          {box.layer2?.major}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Perforated Ticket Seam with Circular Side Notches */}
                  <div className="relative h-0">
                    <div
                      aria-hidden="true"
                      className="border-t-2 border-dashed border-[#E8E0D9]"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute -left-2.5 -top-2.5 w-5 h-5 rounded-full bg-[#F7F2EC] border border-[#E8E0D9]"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute -right-2.5 -top-2.5 w-5 h-5 rounded-full bg-[#F7F2EC] border border-[#E8E0D9]"
                    />
                  </div>

                  {/* Crisp White Ticket Details Body */}
                  <div className="p-5 space-y-3.5 bg-white">
                    <motion.div
                      key={`preview-slot-${currentSlot.id}`}
                      initial={prefersReducedMotion ? false : { opacity: 0.65, y: 2 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: DURATION.fast, ease: EASE_STANDARD }}
                    >
                      <span className="text-eyebrow text-[#6E6878]">
                        Thời gian
                      </span>
                      <p className="font-display text-[20px] font-extrabold text-[#24212D] mt-0.5 leading-snug">
                        {currentSlot.day} · {currentSlot.time}
                      </p>
                    </motion.div>

                    <motion.div
                      key={`preview-venue-${currentVenue.id}`}
                      initial={prefersReducedMotion ? false : { opacity: 0.65, y: 2 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: DURATION.fast, ease: EASE_STANDARD }}
                    >
                      <span className="text-eyebrow text-[#6E6878]">
                        Địa điểm trò chuyện
                      </span>
                      <p className="font-display text-[17px] font-extrabold text-[#24212D] mt-0.5 leading-snug">
                        {currentVenue.name}
                      </p>
                      <p className="text-[12.5px] text-[#5C5668] mt-0.5">
                        {currentVenue.distance} · {currentVenue.vibe}
                      </p>
                    </motion.div>

                    <div className="rounded-[12px] bg-[#FBF8F4] border border-[#E8E0D9] px-3.5 py-2.5">
                      <span className="text-eyebrow text-[#921B3D]">
                        Điểm hẹn nhận diện
                      </span>
                      <p className="font-display text-[13.5px] font-bold text-[#24212D] mt-0.5">
                        {currentSlot.campusSpot}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#E8E0D9] flex items-center justify-between gap-2 text-[11.5px] text-[#6E6878]">
                      <span className="font-display font-bold text-[#24212D]">
                        FTU <span className="text-[#921B3D]">Sync</span>
                      </span>
                      <span className="truncate">{BRAND_SLOGAN}</span>
                    </div>
                  </div>
                </Card>

                {/* Primary Burgundy Ticket Confirmation CTA */}
                <Button
                  variant="primary"
                  size="lg"
                  radius="lg"
                  fullWidth
                  onClick={handleConfirmMeetup}
                  className="font-display font-extrabold text-[15.5px]"
                >
                  <CalendarCheck className="w-5 h-5 shrink-0" />
                  <span>Xác nhận lịch hẹn</span>
                </Button>

                {/* Optional Commitment Card & Toggle (Clear, readable voucher terms — non-checkout) */}
                <Card
                  variant="paper"
                  padding="sm"
                  radius="lg"
                  className="space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-[10px] bg-[#FBF0F3] text-[#921B3D] border border-[#EFD2DB] flex items-center justify-center shrink-0 mt-0.5">
                        <Ticket className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-display text-[14px] font-extrabold text-[#24212D] leading-snug">
                          Cam kết giữ lịch · Voucher 25.000đ
                        </p>
                        <p className="text-[12px] font-medium text-[#6E6878] mt-0.5">
                          Tùy chọn giúp hai bên đến đúng hẹn
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={escrowEnabled}
                      aria-label="Bật hoặc tắt cam kết giữ lịch bằng voucher 25.000đ"
                      onClick={() => setEscrowEnabled(!escrowEnabled)}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#921B3D]/40 ${
                        escrowEnabled ? 'bg-[#921B3D]' : 'bg-[#D6CBC0]'
                      }`}
                    >
                      <motion.span
                        initial={false}
                        animate={{ x: escrowEnabled ? 20 : 0 }}
                        transition={SPRING_TOGGLE}
                        className="inline-block h-5 w-5 rounded-full bg-white shadow-sm"
                      />
                    </button>
                  </div>

                  <ul className="space-y-1.5 text-[12.5px] text-[#5C5668] leading-relaxed pt-1">
                    <li>
                      <strong className="text-[#24212D]">Cam kết:</strong> Mỗi
                      bên giữ trước 1 voucher đồ uống{' '}
                      <strong className="text-[#921B3D]">25.000đ</strong> tại{' '}
                      <strong className="text-[#24212D]">
                        {currentVenue.name}
                      </strong>
                      .
                    </li>
                    <li>
                      <strong className="text-[#24212D]">Đến đúng hẹn:</strong>{' '}
                      Quét QR mở khóa — mỗi người tự dùng voucher của mình tại
                      quán.
                    </li>
                    <li>
                      <strong className="text-[#24212D]">
                        Hủy sát giờ / An toàn:
                      </strong>{' '}
                      Hủy sát giờ tự động chuyển voucher cho người chờ; hủy vì
                      không an toàn được hoàn 100%.
                    </li>
                  </ul>

                  <div className="flex items-center justify-between text-[12.5px] font-semibold pt-2.5 border-t border-[#E8E0D9]">
                    <span className="text-[#6E6878]">Trạng thái voucher</span>
                    <span
                      className={
                        escrowEnabled ? 'text-[#921B3D]' : 'text-[#5C5668]'
                      }
                    >
                      {escrowEnabled
                        ? 'Giữ voucher 25.000đ hai bên'
                        : 'Không giữ voucher'}
                    </span>
                  </div>
                </Card>
              </div>
            </div>
          </motion.div>
        ) : (
          /* PHASE 2: CONFIRMED 18-MINUTE CONNECTION TICKET PASS */
          <motion.div
            key="meetup-confirmed"
            initial={
              prefersReducedMotion
                ? false
                : { opacity: 0, y: 14, scale: 0.975 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: DURATION.reveal, ease: EASE_STANDARD }}
            className="space-y-5"
          >
            {/* Confirmed Lavender Connection Ticket + Burgundy Recognition Code Bar */}
            <Card variant="ticket" padding="none">
              <div className="relative overflow-hidden bg-[#B9A5EF]/75 px-5 sm:px-6 pt-5 pb-6 text-[#24212D] space-y-4">
                <NodeConstellation
                  tone="paper"
                  className="absolute -top-6 -right-4 w-44 h-44 opacity-50"
                />

                <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          meetupOutcome === 'cancelled_late'
                            ? 'warning'
                            : meetupOutcome === 'cancelled_unsafe'
                              ? 'danger'
                              : 'verified'
                        }
                        size="md"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {meetupOutcome === 'cancelled_late'
                            ? 'Đã hủy sát giờ · Chuyển voucher 25.000đ'
                            : meetupOutcome === 'cancelled_unsafe'
                              ? 'Đã hủy vì lý do an toàn · Hoàn 100% cọc'
                              : meetupOutcome === 'completed_qr'
                                ? 'Đã xác nhận gặp mặt (+10 điểm đúng hẹn)'
                                : 'Vé kết nối 18 phút đã xác nhận'}
                        </span>
                      </Badge>
                    </div>

                    <div className="flex items-center gap-3.5 pt-1">
                      <SignalPair
                        leftLabel="Bạn"
                        rightLabel={box.code}
                        size="sm"
                      />
                      <div>
                        <h1 className="font-display text-[22px] sm:text-[26px] font-extrabold text-[#24212D] leading-tight">
                          Bạn × {box.anonName}
                        </h1>
                        <p className="text-[13px] font-semibold text-[#24212D]/85 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {currentSlot.day} · {currentSlot.time}
                            </span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>Địa điểm: {currentVenue.name}</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {!isLocked ? (
                    <Button
                      variant="outline"
                      size="xs"
                      radius="pill"
                      onClick={() => setPhase('setup')}
                      className="self-start shrink-0 bg-white/90"
                    >
                      <Edit3 className="w-3.5 h-3.5 shrink-0" />
                      <span>Đổi giờ / địa điểm</span>
                    </Button>
                  ) : null}
                </div>

                {/* Prominent Burgundy Recognition Code & Meeting Point Bar (Clearly distinguishes Landmark vs. Venue) */}
                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: DURATION.base,
                    delay: 0.08,
                    ease: EASE_STANDARD,
                  }}
                  className="relative z-10 rounded-[18px] bg-[#921B3D] text-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[var(--shadow-cta-burgundy)]"
                >
                  <div className="flex items-start sm:items-center gap-3">
                    <div className="w-10 h-10 rounded-[12px] bg-[#F47461] text-[#24212D] flex items-center justify-center shrink-0">
                      <KeyRound className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-eyebrow text-white/80">
                        Điểm hẹn nhận diện &amp; mã gặp mặt
                      </span>
                      <p className="font-display text-[15.5px] sm:text-[17.5px] font-extrabold text-white leading-snug mt-0.5">
                        Điểm hẹn: {currentSlot.campusSpot} · Mã: {box.anonName}
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant="glass"
                    size="sm"
                    className="self-start sm:self-center shrink-0"
                  >
                    Địa điểm: {currentVenue.name}
                  </Badge>
                </motion.div>
              </div>

              {/* Perforated Seam */}
              <div className="relative h-0">
                <div
                  aria-hidden="true"
                  className="border-t-2 border-dashed border-[#E8E0D9]"
                />
                <span
                  aria-hidden="true"
                  className="absolute -left-2.5 -top-2.5 w-5 h-5 rounded-full bg-[#F7F2EC] border border-[#E8E0D9]"
                />
                <span
                  aria-hidden="true"
                  className="absolute -right-2.5 -top-2.5 w-5 h-5 rounded-full bg-[#F7F2EC] border border-[#E8E0D9]"
                />
              </div>

              {/* Confirmed Ticket Body: 18-Min Countdown + QR Voucher / Check-in Pass */}
              <div className="p-5 sm:p-6 bg-white">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                  {/* Left: 18-Minute Countdown Ring */}
                  <div className="lg:col-span-5 rounded-[20px] bg-[#FBF8F4] border border-[#E8E0D9] p-5 flex flex-col items-center justify-center text-center space-y-4">
                    <Badge variant="burgundy" size="sm">
                      <Hourglass className="w-3.5 h-3.5" />
                      <span>Thời gian trò chuyện</span>
                    </Badge>

                    <div className="relative w-40 h-40 flex items-center justify-center">
                      <svg
                        className="w-full h-full -rotate-90"
                        viewBox="0 0 132 132"
                      >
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
                          stroke={meetupOutcome ? '#6E6878' : '#921B3D'}
                          strokeWidth="9"
                          strokeLinecap="round"
                          strokeDasharray={circumference}
                          strokeDashoffset={strokeDashoffset}
                          className="transition-[stroke-dashoffset,stroke] duration-500 ease-linear"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center px-4">
                        <span className="font-display text-[30px] font-extrabold text-[#24212D] tabular-nums tracking-tight leading-none">
                          {formatTime(secondsLeft)}
                        </span>
                        <span className="text-eyebrow text-[#921B3D] mt-1.5">
                          {meetupOutcome === 'completed_qr'
                            ? 'Đã hoàn tất'
                            : meetupOutcome
                              ? 'Đã hủy lịch'
                              : 'Đang diễn ra'}
                        </span>
                      </div>
                    </div>

                    <p className="text-[12.5px] text-[#5C5668] leading-relaxed max-w-xs">
                      {meetupOutcome === 'completed_qr'
                        ? 'Buổi gặp 18 phút đã hoàn tất xác nhận bằng mã QR.'
                        : meetupOutcome
                          ? 'Lịch hẹn đã hủy và đồng hồ 18 phút đã tạm dừng.'
                          : 'Đồng hồ 18 phút đang đếm ngược trực tiếp. Quét mã QR bên dưới khi hoàn tất gặp mặt để mở bước giữ liên lạc.'}
                    </p>
                  </div>

                  {/* Right: Dual Voucher QR Pass (if escrowEnabled) or Check-in QR Pass */}
                  <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="font-display text-[17px] font-extrabold text-[#24212D] flex items-center gap-2">
                          <Ticket className="w-4.5 h-4.5 text-[#921B3D]" />
                          <span>
                            {escrowEnabled
                              ? 'Voucher đồ uống 25.000đ'
                              : 'Mã QR xác nhận gặp mặt'}
                          </span>
                        </h2>
                        <p className="text-[12.5px] text-[#6E6878] mt-0.5">
                          {escrowEnabled
                            ? `Áp dụng tại ${currentVenue.name} · Mở khóa khi xác nhận gặp mặt`
                            : `Áp dụng tại ${currentVenue.name} · Chế độ không đặt cọc voucher`}
                        </p>
                      </div>

                      <Badge
                        variant={escrowEnabled ? 'verified' : 'sample'}
                        size="sm"
                      >
                        <Lock className="w-3 h-3" />
                        <span>
                          {escrowEnabled ? 'Đang giữ voucher' : 'Không đặt cọc'}
                        </span>
                      </Badge>
                    </div>

                    {escrowEnabled ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="rounded-[18px] bg-[#FBF8F4] border border-[#E8E0D9] p-3.5 flex items-center gap-3">
                          <StylizedQrSvg seed={3} accent="#921B3D" />
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="inline-block text-eyebrow text-[#921B3D] bg-[#FBF0F3] px-2 py-0.5 rounded-md">
                                Voucher của bạn
                              </span>
                              <span className="text-[10.5px] font-semibold text-[#6E6878] bg-white border border-[#E8E0D9] px-1.5 py-0.5 rounded-md">
                                Mã mẫu
                              </span>
                            </div>
                            <p className="font-display text-[17px] font-extrabold text-[#24212D]">
                              25.000đ
                            </p>
                            <p className="text-[11px] font-mono text-[#6E6878] truncate">
                              #FTU-V25-U01
                            </p>
                            <p
                              className={`text-[12px] font-semibold ${
                                meetupOutcome === 'cancelled_late'
                                  ? 'text-[#9A4207]'
                                  : 'text-[#15803D]'
                              }`}
                            >
                              {meetupOutcome === 'cancelled_late'
                                ? '● Đã chuyển sang đối phương'
                                : meetupOutcome === 'cancelled_unsafe'
                                  ? '● Đã hoàn 100% về ví bạn'
                                  : meetupOutcome === 'completed_qr'
                                    ? '● Đã mở khóa sử dụng'
                                    : '● Đang giữ cam kết'}
                            </p>
                          </div>
                        </div>

                        <div className="rounded-[18px] bg-[#FBF8F4] border border-[#E8E0D9] p-3.5 flex items-center gap-3">
                          <StylizedQrSvg seed={9} accent="#24212D" />
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="inline-block text-eyebrow text-[#5C5668] bg-white border border-[#E8E0D9] px-2 py-0.5 rounded-md">
                                Voucher {box.anonName}
                              </span>
                              <span className="text-[10.5px] font-semibold text-[#6E6878] bg-white border border-[#E8E0D9] px-1.5 py-0.5 rounded-md">
                                Mã mẫu
                              </span>
                            </div>
                            <p className="font-display text-[17px] font-extrabold text-[#24212D]">
                              25.000đ
                            </p>
                            <p className="text-[11px] font-mono text-[#6E6878] truncate">
                              #FTU-V25-{box.code.replace('#', '')}
                            </p>
                            <p className="text-[12px] font-semibold text-[#15803D]">
                              {meetupOutcome === 'completed_qr'
                                ? '● Đã mở khóa sử dụng'
                                : '● Đã xác nhận đối ứng'}
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-[18px] bg-[#FBF8F4] border border-[#E8E0D9] p-4 flex items-center gap-4">
                        <StylizedQrSvg seed={5} accent="#921B3D" />
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Badge variant="lavender" size="sm">
                              Mã Check-in 18 phút
                            </Badge>
                            <Badge variant="sample" size="sm">
                              Mã mẫu
                            </Badge>
                          </div>
                          <p className="font-display text-[15px] font-extrabold text-[#24212D]">
                            #FTU-SYNC-{box.code.replace('#', '')}
                          </p>
                          <p className="text-[12.5px] text-[#5C5668] leading-relaxed">
                            Bạn chọn không giữ voucher 25.000đ. Dùng mã QR này
                            khi gặp nhau để xác nhận buổi trò chuyện 18 phút.
                          </p>
                        </div>
                      </div>
                    )}

                    {escrowEnabled ? (
                      <div className="rounded-[16px] bg-[#FBF8F4] border border-[#E8E0D9] px-4 py-3 text-[12.5px] text-[#5C5668] leading-relaxed">
                        <strong className="text-[#24212D]">
                          Điều kiện voucher 25.000đ:
                        </strong>{' '}
                        Đến đúng hẹn mở khóa dùng tại{' '}
                        <strong className="text-[#24212D]">
                          {currentVenue.name}
                        </strong>
                        ; hủy sát giờ chuyển sang người chờ; hủy vì không an
                        toàn hoàn 100%.
                      </div>
                    ) : null}

                    {/* Lavender Mutual-Consent Note (Dark Deep Ink text) */}
                    <div className="rounded-[16px] bg-[#EFEAFD] border border-[#DCD2FA] px-4 py-3 text-[12.5px] text-[#24212D] font-medium flex items-center gap-2.5">
                      <Sparkles className="w-4 h-4 text-[#921B3D] shrink-0" />
                      <span>
                        Sau khi quét QR và kết thúc 18 phút, cả hai có thể chọn
                        chia sẻ thông tin liên hệ.
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            {/* DEMO SHOWCASE CONTROL BOX (3 Mutually Exclusive Outcomes) */}
            <Card variant="dashed" padding="md" className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-[12px] bg-[#FBF0F3] text-[#921B3D] border border-[#EFD2DB] flex items-center justify-center shrink-0">
                    <SlidersHorizontal className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="font-display text-[15px] font-extrabold text-[#24212D]">
                      Mô phỏng tình huống sau khi đặt lịch
                    </h3>
                    <p className="text-[12px] text-[#6E6878]">
                      Chọn một tình huống để xem cách hệ thống xử lý.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-center">
                  {isLocked ? (
                    <Button
                      variant="soft"
                      size="xs"
                      radius="pill"
                      onClick={() => setMeetupOutcome(null)}
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      <span>Thử tình huống khác</span>
                    </Button>
                  ) : (
                    <Badge variant="burgundy" size="sm">
                      Chế độ mô phỏng
                    </Badge>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* 1. Late Cancel -> Forfeit 25k Voucher */}
                <button
                  type="button"
                  disabled={isLocked && meetupOutcome !== 'cancelled_late'}
                  onClick={() => setIsCancelModalOpen(true)}
                  className={`w-full min-h-[46px] py-3 px-4 rounded-[14px] font-bold text-[13px] flex items-center justify-center gap-2 transition-all text-center ${
                    isLocked && meetupOutcome !== 'cancelled_late'
                      ? 'bg-[#FEF3C7] text-[#9A4207]/50 cursor-not-allowed opacity-55'
                      : 'bg-[#9A4207] hover:bg-[#7F3606] text-white shadow-sm cursor-pointer active:scale-[0.985]'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    {meetupOutcome === 'cancelled_late'
                      ? 'Đã hủy sát giờ (Chuyển 25k)'
                      : 'Hủy sát giờ (Chuyển voucher 25k)'}
                  </span>
                </button>

                {/* 2. Safety Cancel -> 100% Refund + Report */}
                <button
                  type="button"
                  disabled={isLocked && meetupOutcome !== 'cancelled_unsafe'}
                  onClick={() => setIsUnsafeModalOpen(true)}
                  className={`w-full min-h-[46px] py-3 px-4 rounded-[14px] font-bold text-[13px] flex items-center justify-center gap-2 transition-all text-center ${
                    isLocked && meetupOutcome !== 'cancelled_unsafe'
                      ? 'bg-[#FFF1F2] text-[#BE123C]/50 cursor-not-allowed opacity-55'
                      : 'bg-[#921B3D] hover:bg-[#7A1532] text-white shadow-sm cursor-pointer active:scale-[0.985]'
                  }`}
                >
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>
                    {meetupOutcome === 'cancelled_unsafe'
                      ? 'Đã hủy an toàn (Hoàn 100% cọc)'
                      : 'Hủy vì không an toàn (Hoàn 100% cọc)'}
                  </span>
                </button>

                {/* 3. High-Contrast Green (#15803D): Meet & Scan QR Check-in */}
                <button
                  type="button"
                  disabled={isLocked && meetupOutcome !== 'completed_qr'}
                  onClick={() => setIsQrUnlockOpen(true)}
                  className={`w-full min-h-[46px] py-3 px-4 rounded-[14px] font-bold text-[13px] flex items-center justify-center gap-2 transition-all text-center ${
                    isLocked && meetupOutcome !== 'completed_qr'
                      ? 'bg-[#ECFDF3] text-[#15803D]/50 cursor-not-allowed opacity-55'
                      : 'bg-[#15803D] hover:bg-[#166534] text-white shadow-sm cursor-pointer active:scale-[0.985]'
                  }`}
                >
                  <QrCode className="w-4 h-4 shrink-0" />
                  <span>
                    {meetupOutcome === 'completed_qr'
                      ? 'Đã quét QR (Xem lại danh thiếp)'
                      : 'Quét mã QR xác nhận gặp mặt'}
                  </span>
                </button>
              </div>
            </Card>

            {/* Compact FTU Sync Brand Signature */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1 text-[12px] text-[#6E6878]">
              <BrandLogo
                variant="compact"
                surface="paper"
                showWordmark
                showTagline={false}
                className="scale-[0.82]"
              />
              <span
                aria-hidden="true"
                className="hidden sm:inline-block w-1 h-1 rounded-full bg-[#D6CBC0]"
              />
              <span>{BRAND_SLOGAN}</span>
            </div>
          </motion.div>
        )}

      {/* Preserved Interactive Demo Modals */}
      <CancelVoucherModal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        box={box}
        onConfirmedCancel={() => setMeetupOutcome('cancelled_late')}
      />

      <UnsafeCancelModal
        isOpen={isUnsafeModalOpen}
        onClose={() => setIsUnsafeModalOpen(false)}
        box={box}
        onConfirmedUnsafeCancel={() => setMeetupOutcome('cancelled_unsafe')}
      />

      <QrUnlockLayer3Modal
        isOpen={isQrUnlockOpen}
        onClose={() => setIsQrUnlockOpen(false)}
        box={box}
        onReset={onReset}
        onCompletedCheckIn={() => setMeetupOutcome('completed_qr')}
      />
    </div>
  );
}
