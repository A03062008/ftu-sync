import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Check,
  Wand2,
  Trash2,
  Disc,
  Lock,
  CheckCircle2,
  AlertCircle,
  User,
  Users,
  Share2,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import {
  CURIOSITY_TAGS,
  SCHEDULE_DAYS,
  SCHEDULE_SLOTS,
  SAMPLE_SCHEDULE_SLOTS,
} from '../data/demoData';
import PortraitCapture from './PortraitCapture';
import { Badge, Button, Card, WavyUnderline } from './ui';
import {
  NO_CLUB_LABEL,
  validateLiveRegistrationClient,
} from '../utils/liveValidation';
import {
  DURATION,
  EASE_STANDARD,
  SPRING_POP,
} from '../utils/motion';

const MAX_TAGS = 3;

// Expressive editorial styling mapped by existing tag IDs (zero changes to demoData.js)
// Coral (#F47461) and Lavender (#B9A5EF) strictly use Deep Ink (#24212D) text for WCAG AA/AAA.
// Cobalt Blue (#2B4EE6) is strictly reserved for the IELTS interest card only.
const TOPIC_EDITORIAL_THEMES = {
  gym: {
    tone: 'coral',
    kicker: 'Tập cùng nhau',
    watermark: '+1',
    kickerClass: 'text-[#24212D]/80',
    titleClass: 'text-[#24212D]',
    hintClass: 'text-[#24212D]/85',
    watermarkClass: 'text-[#24212D]/14',
    orbitStroke: '#24212D',
    orbitOpacity: 0.16,
    checkSelected: 'bg-[#24212D] text-white border-[#24212D]',
    checkIdle: 'border-[#24212D]/45 bg-transparent',
    selectedRing: 'ring-[2.5px] ring-[#24212D] ring-offset-[3px] ring-offset-[#F7F2EC]',
  },
  excel: {
    tone: 'ink',
    kicker: 'Tài chính · Kỹ năng',
    watermark: 'fx',
    kickerClass: 'text-white/75',
    titleClass: 'text-white',
    hintClass: 'text-white/80',
    watermarkClass: 'text-white/12',
    orbitStroke: '#FFFFFF',
    orbitOpacity: 0.16,
    checkSelected: 'bg-[#F47461] text-[#24212D] border-[#F47461]',
    checkIdle: 'border-white/45 bg-transparent',
    selectedRing: 'ring-[2.5px] ring-[#24212D] ring-offset-[3px] ring-offset-[#F7F2EC]',
  },
  chinese: {
    tone: 'paper',
    kicker: 'Ngoại ngữ',
    watermark: '汉',
    kickerClass: 'text-[#921B3D]',
    titleClass: 'text-[#24212D]',
    hintClass: 'text-[#5C5668]',
    watermarkClass: 'text-[#24212D]/[0.07]',
    orbitStroke: '#921B3D',
    orbitOpacity: 0.16,
    checkSelected: 'bg-[#921B3D] text-white border-[#921B3D]',
    checkIdle: 'border-[#6E6878]/45 bg-white',
    selectedRing: 'ring-[2.5px] ring-[#24212D] ring-offset-[3px] ring-offset-[#F7F2EC]',
  },
  case: {
    tone: 'burgundy',
    kicker: 'Đội nhóm',
    watermark: '&',
    kickerClass: 'text-white/80',
    titleClass: 'text-white',
    hintClass: 'text-white/85',
    watermarkClass: 'text-white/14',
    orbitStroke: '#FFFFFF',
    orbitOpacity: 0.18,
    checkSelected: 'bg-white text-[#921B3D] border-white',
    checkIdle: 'border-white/50 bg-transparent',
    selectedRing: 'ring-[2.5px] ring-[#24212D] ring-offset-[3px] ring-offset-[#F7F2EC]',
  },
  ielts: {
    tone: 'cobalt',
    kicker: 'Giao tiếp · Khám phá',
    watermark: 'Hi!',
    kickerClass: 'text-white/85',
    titleClass: 'text-white',
    hintClass: 'text-white/90',
    watermarkClass: 'text-white/16',
    orbitStroke: '#FFFFFF',
    orbitOpacity: 0.22,
    checkSelected: 'bg-white text-[#2B4EE6] border-white',
    checkIdle: 'border-white/55 bg-transparent',
    selectedRing: 'ring-[2.5px] ring-[#24212D] ring-offset-[3px] ring-offset-[#F7F2EC]',
  },
  philosophy: {
    tone: 'lavender',
    kicker: 'Ôn thi',
    watermark: 'A+',
    kickerClass: 'text-[#24212D]/80',
    titleClass: 'text-[#24212D]',
    hintClass: 'text-[#24212D]/85',
    watermarkClass: 'text-[#24212D]/14',
    orbitStroke: '#24212D',
    orbitOpacity: 0.15,
    checkSelected: 'bg-[#24212D] text-white border-[#24212D]',
    checkIdle: 'border-[#24212D]/45 bg-transparent',
    selectedRing: 'ring-[2.5px] ring-[#24212D] ring-offset-[3px] ring-offset-[#F7F2EC]',
  },
};

export default function Screen2Profile({
  mode = 'demo',
  email = '',
  adminClass = '',
  shieldEnabled = true,
  hiddenClass = '',
  liveForm = null,
  setLiveForm,
  liveParticipant = null,
  livePortraitUrl = '',
  liveSubmitError = '',
  isSubmittingLive = false,
  onSubmitLiveRegistration,
  onProceedLiveStep3,
  selectedTags,
  setSelectedTags,
  selectedSlots,
  setSelectedSlots,
  isMatchingLoading = false,
  onScanBlindBox,
}) {
  const prefersReducedMotion = useReducedMotion();
  const [limitNotice, setLimitNotice] = useState('');
  const [submitNotice, setSubmitNotice] = useState('');
  const [rejectedTagId, setRejectedTagId] = useState(null);
  const [poppedTagId, setPoppedTagId] = useState(null);
  const [limitPulseNonce, setLimitPulseNonce] = useState(0);
  const rejectTimerRef = useRef(null);
  const popTimerRef = useRef(null);

  const isLive = mode === 'live';
  const isLocked = isLive && Boolean(liveParticipant);

  useEffect(() => {
    return () => {
      if (rejectTimerRef.current) clearTimeout(rejectTimerRef.current);
      if (popTimerRef.current) clearTimeout(popTimerRef.current);
    };
  }, []);

  const updateLiveField = (field, value) => {
    if (isLocked || !setLiveForm) return;
    setSubmitNotice('');
    setLiveForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleToggleTag = (tagId) => {
    if (isLocked) return;
    setSubmitNotice('');
    if (selectedTags.includes(tagId)) {
      setSelectedTags(selectedTags.filter((id) => id !== tagId));
      setLimitNotice('');
      setRejectedTagId(null);
      setPoppedTagId(null);
      return;
    }

    if (selectedTags.length >= MAX_TAGS) {
      setLimitNotice(
        'Bạn chỉ có thể chọn tối đa 3 chủ đề. Bỏ chọn một mục nếu muốn đổi.'
      );
      setRejectedTagId(tagId);
      setLimitPulseNonce((n) => n + 1);
      if (rejectTimerRef.current) clearTimeout(rejectTimerRef.current);
      rejectTimerRef.current = setTimeout(() => {
        setRejectedTagId(null);
      }, 320);
      return;
    }

    setSelectedTags([...selectedTags, tagId]);
    setLimitNotice('');
    setRejectedTagId(null);
    setPoppedTagId(tagId);
    if (popTimerRef.current) clearTimeout(popTimerRef.current);
    popTimerRef.current = setTimeout(() => {
      setPoppedTagId(null);
    }, 280);
  };

  const handleToggleSlot = (slotKey) => {
    if (isLocked) return;
    setSubmitNotice('');
    if (selectedSlots.includes(slotKey)) {
      setSelectedSlots(selectedSlots.filter((key) => key !== slotKey));
    } else {
      setSelectedSlots([...selectedSlots, slotKey]);
    }
  };

  const handleQuickFillSchedule = () => {
    if (isLocked || isLive) return;
    setSelectedSlots([...SAMPLE_SCHEDULE_SLOTS]);
    setSubmitNotice('');
  };

  const handleClearSchedule = () => {
    if (isLocked) return;
    setSelectedSlots([]);
  };

  const isReady = isLive
    ? selectedTags.length === MAX_TAGS &&
      selectedSlots.length > 0 &&
      Boolean(liveForm?.fullName?.trim()) &&
      Boolean(liveForm?.facebook?.trim() || liveForm?.instagram?.trim()) &&
      Boolean(liveForm?.portraitPath) &&
      Boolean(liveForm?.consentAccepted)
    : selectedTags.length > 0 && selectedSlots.length > 0;

  const handleScanClick = () => {
    if (isLive) {
      if (isLocked) {
        if (onProceedLiveStep3) onProceedLiveStep3();
        return;
      }
      if (isSubmittingLive) return;
      const check = validateLiveRegistrationClient({
        email,
        fullName: liveForm?.fullName || '',
        facebook: liveForm?.facebook || '',
        instagram: liveForm?.instagram || '',
        club: liveForm?.noClub ? null : liveForm?.club || '',
        adminClass,
        shieldEnabled,
        hiddenClass,
        interestTags: selectedTags,
        availableSlots: selectedSlots,
        portraitPath: liveForm?.portraitPath || '',
        consentAccepted: Boolean(liveForm?.consentAccepted),
      });

      if (!check.valid) {
        const firstError = Object.values(check.errors)[0];
        setSubmitNotice(firstError || 'Vui lòng điền đầy đủ thông tin trước khi hoàn tất.');
        return;
      }

      setSubmitNotice('');
      if (onSubmitLiveRegistration) onSubmitLiveRegistration();
      return;
    }

    if (isMatchingLoading) return;
    if (selectedTags.length === 0 && selectedSlots.length === 0) {
      setSubmitNotice('Chọn ít nhất 1 chủ đề và 1 ca trống để tiếp tục.');
      return;
    }
    if (selectedTags.length === 0) {
      setSubmitNotice('Chọn ít nhất 1 chủ đề bạn quan tâm để tiếp tục.');
      return;
    }
    if (selectedSlots.length === 0) {
      setSubmitNotice(
        'Chọn ít nhất 1 ca trống hoặc chọn lịch mẫu để tiếp tục.'
      );
      return;
    }
    setSubmitNotice('');
    onScanBlindBox();
  };

  return (
    <div className="space-y-6">
      {/* Live Locked Profile Banner (A6 / FR-04 / AT-15) */}
      {isLocked ? (
        <Card
          variant="paper"
          padding="md"
          className="border-[#BBF7D0] bg-[#ECFDF3]/80"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-[14px] bg-white border border-[#BBF7D0] text-[#15803D] flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </span>
              <div className="space-y-0.5">
                <p className="text-eyebrow text-[#15803D]">
                  Live Showcase · Đã khóa hồ sơ
                </p>
                <h2 className="font-display text-[17px] font-extrabold text-[#24212D]">
                  Hồ sơ đã được xác nhận và không thể tự thay đổi.
                </h2>
                <p className="text-[12.5px] text-[#5C5668] leading-relaxed">
                  Nếu có nhầm lẫn cần sửa, vui lòng liên hệ host buổi showcase
                  (mọi chỉnh sửa của host đều ghi nhật ký kiểm toán).
                </p>
              </div>
            </div>

            {onProceedLiveStep3 ? (
              <Button
                variant="primary"
                size="md"
                radius="lg"
                onClick={onProceedLiveStep3}
                className="shrink-0"
              >
                <span>Tới Bước 3 (Chờ ghép cặp)</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Button>
            ) : null}
          </div>
        </Card>
      ) : null}

      {/* Editorial Header Row */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-eyebrow text-[#921B3D]">
            Bước 2 · Hồ sơ &amp; lịch trống{isLive ? ' (Live Showcase)' : ''}
          </p>
          <h1 className="text-hero text-[28px] sm:text-[34px] text-[#24212D]">
            Hôm nay bạn muốn{' '}
            <WavyUnderline color="#F47461" className="text-[#921B3D]">
              tìm hiểu gì?
            </WavyUnderline>
          </h1>
        </div>

        <div className="flex items-center md:justify-end gap-3 shrink-0">
          <p className="text-[12.5px] sm:text-[13px] text-[#5C5668] md:text-right leading-snug max-w-[230px]">
            {isLive
              ? 'Chọn đúng 3 chủ đề làm điểm chung khi ghép cặp.'
              : 'Chọn tối đa 3 chủ đề làm gợi ý cho cuộc trò chuyện.'}
          </p>
          <motion.div
            key={`tag-count-${selectedTags.length}-${limitPulseNonce}`}
            initial={
              prefersReducedMotion
                ? false
                : limitPulseNonce > 0 && selectedTags.length === MAX_TAGS
                  ? { x: 0 }
                  : { scale: 0.9 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : limitPulseNonce > 0 && selectedTags.length === MAX_TAGS
                  ? { x: [0, -4, 4, -2, 0] }
                  : { scale: 1 }
            }
            transition={
              limitPulseNonce > 0 && selectedTags.length === MAX_TAGS
                ? { duration: 0.26, ease: 'easeInOut' }
                : SPRING_POP
            }
            className="shrink-0"
          >
            <Badge
              variant={selectedTags.length === MAX_TAGS ? 'burgundy' : 'ink'}
              size="md"
              className="font-display font-extrabold text-[14px] px-3.5 py-1.5"
            >
              {selectedTags.length}/{MAX_TAGS}
            </Badge>
          </motion.div>
        </div>
      </section>

      {/* Main 2-Column Discovery & Availability Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (7 cols): 3x2 Expressive Editorial Interest Cards */}
        <section
          aria-label="Chọn tối đa 3 chủ đề quan tâm"
          className="lg:col-span-7 space-y-3.5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
            {CURIOSITY_TAGS.map((tag, idx) => {
              const theme =
                TOPIC_EDITORIAL_THEMES[tag.id] || TOPIC_EDITORIAL_THEMES.chinese;
              const isSelected = selectedTags.includes(tag.id);
              const isMaxedOut = !isSelected && selectedTags.length >= MAX_TAGS;
              const isRejected = rejectedTagId === tag.id;
              const isPopping = poppedTagId === tag.id;

              return (
                <motion.div
                  key={tag.id}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                  animate={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : isRejected
                        ? { opacity: 1, y: 0, x: [0, -4, 4, -2, 0], scale: 1 }
                        : isPopping
                          ? { opacity: 1, y: 0, x: 0, scale: [1, 1.035, 1] }
                          : { opacity: 1, y: 0, x: 0, scale: 1 }
                  }
                  whileHover={
                    prefersReducedMotion || isMaxedOut ? undefined : { y: -3 }
                  }
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.975 }}
                  transition={
                    isRejected
                      ? { duration: 0.26, ease: 'easeInOut' }
                      : isPopping
                        ? { duration: 0.24, ease: EASE_STANDARD }
                        : {
                            duration: DURATION.base,
                            delay: idx * 0.035,
                            ease: EASE_STANDARD,
                          }
                  }
                  className="h-full"
                >
                  <Card
                    as="button"
                    type="button"
                    variant="editorial"
                    editorialTone={theme.tone}
                    padding="none"
                    radius="lg"
                    aria-pressed={isSelected}
                    disabled={isLocked}
                    onClick={() => handleToggleTag(tag.id)}
                    className={`w-full h-full min-h-[188px] sm:min-h-[208px] p-4 sm:p-[18px] text-left flex flex-col justify-between overflow-hidden transition-[box-shadow,opacity,border-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#921B3D] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F2EC] ${
                      isLocked ? 'cursor-not-allowed' : 'cursor-pointer'
                    } ${
                      isSelected
                        ? `${theme.selectedRing} shadow-[var(--shadow-card-hover)]`
                        : isMaxedOut || isLocked
                          ? 'opacity-55 hover:opacity-80'
                          : 'hover:shadow-[var(--shadow-card-hover)]'
                    }`}
                  >
                    {/* Top-right concentric quarter-orbit motif */}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 140 140"
                      fill="none"
                      className="pointer-events-none select-none absolute -top-3 -right-3 w-32 h-32"
                    >
                      <circle
                        cx="112"
                        cy="28"
                        r="44"
                        stroke={theme.orbitStroke}
                        strokeOpacity={theme.orbitOpacity}
                        strokeWidth="1.25"
                      />
                      <circle
                        cx="112"
                        cy="28"
                        r="76"
                        stroke={theme.orbitStroke}
                        strokeOpacity={theme.orbitOpacity}
                        strokeWidth="1.25"
                      />
                    </svg>

                    {/* Oversized bottom-right watermark glyph */}
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none select-none absolute -bottom-2 right-2 font-display text-[68px] font-extrabold leading-none tracking-tighter ${theme.watermarkClass}`}
                    >
                      {theme.watermark}
                    </span>

                    {/* Card Top Row: Category Eyebrow + Selection Indicator */}
                    <div className="relative z-10 flex items-start justify-between gap-2">
                      <span
                        className={`text-eyebrow leading-snug pr-1 ${theme.kickerClass}`}
                      >
                        {theme.kicker}
                      </span>

                      <span
                        className={`w-6 h-6 rounded-full border-[1.5px] flex items-center justify-center shrink-0 transition-colors duration-150 ${
                          isSelected ? theme.checkSelected : theme.checkIdle
                        }`}
                      >
                        <AnimatePresence initial={false}>
                          {isSelected ? (
                            <motion.span
                              key="selected-check"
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
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </motion.span>
                          ) : null}
                        </AnimatePresence>
                      </span>
                    </div>

                    {/* Card Bottom Content: Topic Title & Concise Hint */}
                    <div className="relative z-10 mt-7 space-y-1">
                      <p
                        className={`font-display text-[17px] sm:text-[18px] font-extrabold leading-[1.24] tracking-[-0.015em] ${theme.titleClass}`}
                      >
                        {tag.label}
                      </p>
                      <p
                        className={`text-[12.5px] font-medium leading-snug ${theme.hintClass}`}
                      >
                        {tag.shortHint}
                      </p>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </div>

          <AnimatePresence>
            {limitNotice ? (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-[12.5px] font-semibold text-[#921B3D] bg-[#FBF0F3] border border-[#EFD2DB] rounded-[14px] px-4 py-2.5"
              >
                {limitNotice}
              </motion.p>
            ) : null}
          </AnimatePresence>
        </section>

        {/* RIGHT COLUMN (5 cols): Interactive Weekly Availability Card + Matching CTA */}
        <div className="lg:col-span-5">
          <Card variant="paper" padding="md" className="space-y-4">
            {/* Schedule Card Header */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[20px] font-extrabold text-[#24212D] leading-snug">
                  Lịch trống trong tuần
                </h2>
                <p className="text-[12.5px] text-[#6E6878] mt-0.5">
                  Chạm vào những ca bạn rảnh, Thứ 2 đến Thứ 7.
                </p>
              </div>

              <motion.div
                key={`slot-count-${selectedSlots.length}`}
                initial={prefersReducedMotion ? false : { scale: 0.9 }}
                animate={{ scale: 1 }}
                transition={prefersReducedMotion ? { duration: 0.1 } : SPRING_POP}
                className="shrink-0 mt-0.5"
              >
                <Badge
                  variant={selectedSlots.length > 0 ? 'burgundy' : 'sample'}
                  size="sm"
                  className="font-display font-bold"
                >
                  {selectedSlots.length > 0
                    ? `${selectedSlots.length} ca rảnh`
                    : '0 ca rảnh'}
                </Badge>
              </motion.div>
            </div>

            {/* Quick Sample Schedule (Demo ONLY) & Clear Controls */}
            {!isLocked && (!isLive || selectedSlots.length > 0) ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                {!isLive ? (
                  <Button
                    variant="soft"
                    size="xs"
                    radius="pill"
                    onClick={handleQuickFillSchedule}
                  >
                    <Wand2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Chọn lịch mẫu</span>
                  </Button>
                ) : (
                  <span className="text-[12px] text-[#6E6878]">
                    Bắt buộc chọn ít nhất 1 ca trống
                  </span>
                )}

                {selectedSlots.length > 0 ? (
                  <Button
                    variant="ghost"
                    size="xs"
                    radius="pill"
                    onClick={handleClearSchedule}
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Xóa</span>
                  </Button>
                ) : null}
              </div>
            ) : null}

            {/* Interactive Weekly Availability Grid (T2 - T7 x Ca 1 - Ca 4) */}
            <div className="pt-1">
              {/* Day Column Labels */}
              <div className="grid grid-cols-[54px_repeat(6,1fr)] gap-1.5 sm:gap-2 mb-2 items-center">
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#6E6878]">
                  Ca học
                </div>
                {SCHEDULE_DAYS.map((day) => (
                  <div
                    key={day.id}
                    className="text-center font-display text-[12.5px] font-extrabold text-[#24212D]"
                  >
                    {day.label}
                  </div>
                ))}
              </div>

              {/* Slot Rows */}
              <div className="space-y-2">
                {SCHEDULE_SLOTS.map((slot) => (
                  <div
                    key={slot.id}
                    className="grid grid-cols-[54px_repeat(6,1fr)] gap-1.5 sm:gap-2 items-center"
                  >
                    <div className="leading-tight pr-1">
                      <div className="font-display text-[12.5px] font-bold text-[#24212D]">
                        {slot.label}
                      </div>
                      <div className="text-[11px] font-medium text-[#6E6878]">
                        {slot.time}
                      </div>
                    </div>

                    {SCHEDULE_DAYS.map((day) => {
                      const slotKey = `${day.id}-${slot.id}`;
                      const isActive = selectedSlots.includes(slotKey);

                      return (
                        <motion.button
                          key={slotKey}
                          type="button"
                          disabled={isLocked}
                          whileTap={isLocked ? undefined : { scale: 0.94 }}
                          transition={{ duration: DURATION.fast }}
                          onClick={() => handleToggleSlot(slotKey)}
                          aria-pressed={isActive}
                          aria-label={`${day.full} ${slot.label} (${slot.time})`}
                          className={`h-11 rounded-[12px] border flex items-center justify-center transition-[background-color,border-color,color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#921B3D]/50 ${
                            isLocked ? 'cursor-not-allowed opacity-85' : 'cursor-pointer'
                          } ${
                            isActive
                              ? 'bg-[#921B3D] border-[#921B3D] text-white shadow-[0_6px_14px_-4px_rgba(146,27,61,0.45)]'
                              : 'bg-[#FBF8F4] border-[#E8E0D9] text-transparent hover:border-[#921B3D]/45 hover:bg-[#FBF0F3]/70'
                          }`}
                        >
                          <Check
                            className={`w-4 h-4 stroke-[2.8] transition-[transform,opacity] duration-150 ${
                              isActive
                                ? 'scale-100 opacity-100'
                                : 'scale-50 opacity-0'
                            }`}
                          />
                        </motion.button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* Clear Slot Legend */}
            <div className="flex items-center gap-4 pt-1 text-[12px] font-medium text-[#6E6878]">
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="w-3.5 h-3.5 rounded-[4px] bg-[#921B3D] inline-block"
                />
                <span>Ca rảnh</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="w-3.5 h-3.5 rounded-[4px] bg-[#FBF8F4] border border-[#D6CBC0] inline-block"
                />
                <span>Chưa chọn</span>
              </span>
            </div>

            {/* Demo CTA inside right column (in Live Mode CTA moves below PortraitCapture & personal info) */}
            {!isLive ? (
              <div className="pt-1 space-y-2.5">
                <AnimatePresence>
                  {submitNotice ? (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="text-[12.5px] font-semibold text-[#921B3D] bg-[#FBF0F3] border border-[#EFD2DB] rounded-[12px] px-3.5 py-2.5 text-center"
                    >
                      {submitNotice}
                    </motion.div>
                  ) : null}
                </AnimatePresence>

                <Button
                  variant="primary"
                  size="lg"
                  radius="lg"
                  fullWidth
                  disabled={isMatchingLoading}
                  onClick={handleScanClick}
                  className={`group font-display font-extrabold text-[15px] ${
                    isReady ? '' : 'opacity-75 hover:opacity-95'
                  }`}
                >
                  <Disc className="w-4.5 h-4.5 shrink-0 transition-transform duration-300 group-hover:rotate-45" />
                  <span>
                    {isMatchingLoading
                      ? 'Đang tìm người trùng nhịp...'
                      : 'Tìm người trùng nhịp'}
                  </span>
                </Button>
              </div>
            ) : null}
          </Card>
        </div>
      </div>

      {/* LIVE SHOWCASE ONLY: Real Student Profile Fields + Camera Portrait Capture (A3, A4, A6) */}
      {isLive ? (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left (6 cols): Personal Info for Layer 2 & Layer 3 */}
          <Card variant="paper" padding="md" className="lg:col-span-6 space-y-4">
            <div className="space-y-0.5">
              <p className="text-eyebrow text-[#921B3D]">
                Thông tin hiển thị ở Lớp 2 &amp; Lớp 3
              </p>
              <h2 className="font-display text-[19px] font-extrabold text-[#24212D]">
                Hồ sơ cá nhân của bạn
              </h2>
              <p className="text-[12.5px] text-[#5C5668] leading-relaxed">
                Tên thật, Facebook và Instagram chỉ hiển thị ở Lớp 3 khi cả hai
                cùng đồng ý giữ liên lạc sau 18 phút.
              </p>
            </div>

            {/* Họ tên (Required) */}
            <div className="space-y-1.5">
              <label
                htmlFor="live-full-name"
                className="flex items-center justify-between text-[13px] font-bold text-[#24212D]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#921B3D]" />
                  <span>Họ và tên</span>
                </span>
                <span className="text-[11px] font-semibold text-[#921B3D]">
                  Bắt buộc · Lớp 3
                </span>
              </label>
              <input
                id="live-full-name"
                type="text"
                maxLength={100}
                disabled={isLocked || isSubmittingLive}
                value={liveForm?.fullName || ''}
                onChange={(e) => updateLiveField('fullName', e.target.value)}
                placeholder="Ví dụ: Nguyễn Minh Anh"
                className="w-full rounded-[14px] bg-[#FBF8F4] border border-[#E8E0D9] focus:bg-white focus:border-[#921B3D] focus:ring-4 focus:ring-[#921B3D]/12 px-4 py-2.5 text-[14.5px] font-medium text-[#24212D] placeholder:text-[#6E6878]/80 outline-none disabled:opacity-75 disabled:cursor-not-allowed"
              />
            </div>

            {/* Facebook & Instagram (At least 1 required) */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between text-[13px] font-bold text-[#24212D]">
                <span className="inline-flex items-center gap-1.5">
                  <Share2 className="w-3.5 h-3.5 text-[#921B3D]" />
                  <span>Liên hệ mạng xã hội</span>
                </span>
                <span className="text-[11px] font-semibold text-[#921B3D]">
                  Cần ít nhất 1 ô · Lớp 3
                </span>
              </div>

              <div className="space-y-2.5">
                <input
                  id="live-facebook"
                  type="text"
                  maxLength={200}
                  disabled={isLocked || isSubmittingLive}
                  value={liveForm?.facebook || ''}
                  onChange={(e) => updateLiveField('facebook', e.target.value)}
                  placeholder="Facebook (link hoặc tên hiển thị, VD: fb.com/minhanh.ftu)"
                  aria-label="Facebook"
                  className="w-full rounded-[14px] bg-[#FBF8F4] border border-[#E8E0D9] focus:bg-white focus:border-[#921B3D] focus:ring-4 focus:ring-[#921B3D]/12 px-4 py-2.5 text-[14px] font-medium text-[#24212D] placeholder:text-[#6E6878]/80 outline-none disabled:opacity-75 disabled:cursor-not-allowed"
                />
                <input
                  id="live-instagram"
                  type="text"
                  maxLength={200}
                  disabled={isLocked || isSubmittingLive}
                  value={liveForm?.instagram || ''}
                  onChange={(e) => updateLiveField('instagram', e.target.value)}
                  placeholder="Instagram (VD: @minhanh.ftu)"
                  aria-label="Instagram"
                  className="w-full rounded-[14px] bg-[#FBF8F4] border border-[#E8E0D9] focus:bg-white focus:border-[#921B3D] focus:ring-4 focus:ring-[#921B3D]/12 px-4 py-2.5 text-[14px] font-medium text-[#24212D] placeholder:text-[#6E6878]/80 outline-none disabled:opacity-75 disabled:cursor-not-allowed"
                />
              </div>
            </div>

            {/* CLB (Optional, with "Chưa tham gia CLB" option) */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-[13px] font-bold text-[#24212D]">
                <label
                  htmlFor="live-club"
                  className="inline-flex items-center gap-1.5"
                >
                  <Users className="w-3.5 h-3.5 text-[#921B3D]" />
                  <span>Câu lạc bộ tại FTU</span>
                </label>
                <span className="text-[11px] font-semibold text-[#6E6878]">
                  Tùy chọn · Lớp 2
                </span>
              </div>

              <label
                className={`inline-flex items-center gap-2 text-[13px] font-semibold text-[#5C5668] ${
                  isLocked ? 'cursor-default' : 'cursor-pointer'
                }`}
              >
                <input
                  type="checkbox"
                  checked={Boolean(liveForm?.noClub)}
                  disabled={isLocked || isSubmittingLive}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setLiveForm((prev) => ({
                      ...prev,
                      noClub: checked,
                      club: checked ? '' : prev.club,
                    }));
                  }}
                  className="h-4 w-4 rounded accent-[#921B3D] cursor-pointer disabled:cursor-default"
                />
                <span>{NO_CLUB_LABEL}</span>
              </label>

              {!liveForm?.noClub ? (
                <input
                  id="live-club"
                  type="text"
                  maxLength={120}
                  disabled={isLocked || isSubmittingLive}
                  value={liveForm?.club || ''}
                  onChange={(e) => updateLiveField('club', e.target.value)}
                  placeholder="VD: Ban Chuyên môn CLB IBC (hoặc để trống)"
                  className="w-full rounded-[14px] bg-[#FBF8F4] border border-[#E8E0D9] focus:bg-white focus:border-[#921B3D] focus:ring-4 focus:ring-[#921B3D]/12 px-4 py-2.5 text-[14px] font-medium text-[#24212D] placeholder:text-[#6E6878]/80 outline-none disabled:opacity-75 disabled:cursor-not-allowed"
                />
              ) : (
                <p className="text-[12.5px] text-[#6E6878] bg-[#FBF8F4] border border-[#E8E0D9] rounded-[12px] px-3.5 py-2">
                  Lớp 2 sẽ hiển thị: <strong>{NO_CLUB_LABEL}</strong>
                </p>
              )}
            </div>

            {/* Validation / Server Submit Notice + Final Live Registration CTA */}
            <div className="pt-2 space-y-2.5 border-t border-[#E8E0D9]">
              {submitNotice || liveSubmitError ? (
                <div
                  role="alert"
                  className="text-[12.5px] font-semibold text-[#BE123C] bg-[#FFF1F2] border border-[#FECDD3] rounded-[12px] px-3.5 py-2.5 flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{submitNotice || liveSubmitError}</span>
                </div>
              ) : null}

              <Button
                variant="primary"
                size="lg"
                radius="lg"
                fullWidth
                disabled={isSubmittingLive}
                onClick={handleScanClick}
                className={`group font-display font-extrabold text-[15px] ${
                  isLocked || isReady ? '' : 'opacity-80 hover:opacity-95'
                }`}
              >
                {isSubmittingLive ? (
                  <>
                    <Loader2 className="w-4.5 h-4.5 animate-spin shrink-0" />
                    <span>Đang lưu và khóa hồ sơ...</span>
                  </>
                ) : isLocked ? (
                  <>
                    <CheckCircle2 className="w-4.5 h-4.5 shrink-0" />
                    <span>Xem trạng thái ghép cặp (Bước 3)</span>
                    <ArrowRight className="w-4.5 h-4.5 shrink-0" />
                  </>
                ) : (
                  <>
                    <Lock className="w-4.5 h-4.5 shrink-0" />
                    <span>Hoàn tất &amp; khóa hồ sơ</span>
                  </>
                )}
              </Button>
            </div>
          </Card>

          {/* Right (6 cols): Direct Camera Portrait Capture + Consent (FR-03) */}
          <div className="lg:col-span-6">
            <PortraitCapture
              portraitPath={liveForm?.portraitPath || ''}
              portraitPreviewUrl={
                livePortraitUrl || liveForm?.portraitPreviewUrl || ''
              }
              onPortraitConfirmed={({ portraitPath, previewUrl }) => {
                setSubmitNotice('');
                setLiveForm((prev) => ({
                  ...prev,
                  portraitPath,
                  portraitPreviewUrl: previewUrl,
                }));
              }}
              onPortraitCleared={() => {
                setLiveForm((prev) => ({
                  ...prev,
                  portraitPath: '',
                  portraitPreviewUrl: '',
                }));
              }}
              consentAccepted={Boolean(liveForm?.consentAccepted)}
              setConsentAccepted={(val) => updateLiveField('consentAccepted', val)}
              isLocked={isLocked}
              disabled={isSubmittingLive}
            />
          </div>
        </section>
      ) : null}
    </div>
  );
}
