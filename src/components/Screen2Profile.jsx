import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Wand2, Trash2, Disc } from 'lucide-react';
import {
  CURIOSITY_TAGS,
  SCHEDULE_DAYS,
  SCHEDULE_SLOTS,
  SAMPLE_SCHEDULE_SLOTS,
} from '../data/demoData';
import { Badge, Button, Card, WavyUnderline } from './ui';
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

  useEffect(() => {
    return () => {
      if (rejectTimerRef.current) clearTimeout(rejectTimerRef.current);
      if (popTimerRef.current) clearTimeout(popTimerRef.current);
    };
  }, []);

  const handleToggleTag = (tagId) => {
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
    setSubmitNotice('');
    if (selectedSlots.includes(slotKey)) {
      setSelectedSlots(selectedSlots.filter((key) => key !== slotKey));
    } else {
      setSelectedSlots([...selectedSlots, slotKey]);
    }
  };

  const handleQuickFillSchedule = () => {
    setSelectedSlots([...SAMPLE_SCHEDULE_SLOTS]);
    setSubmitNotice('');
  };

  const handleClearSchedule = () => {
    setSelectedSlots([]);
  };

  const isReady = selectedTags.length > 0 && selectedSlots.length > 0;

  const handleScanClick = () => {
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
      {/* Editorial Header Row */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-eyebrow text-[#921B3D]">
            Bước 2 · Hồ sơ &amp; lịch trống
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
            Chọn tối đa 3 chủ đề làm gợi ý cho cuộc trò chuyện.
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
                    onClick={() => handleToggleTag(tag.id)}
                    className={`w-full h-full min-h-[188px] sm:min-h-[208px] p-4 sm:p-[18px] text-left flex flex-col justify-between overflow-hidden cursor-pointer transition-[box-shadow,opacity,border-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#921B3D] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F2EC] ${
                      isSelected
                        ? `${theme.selectedRing} shadow-[var(--shadow-card-hover)]`
                        : isMaxedOut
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

            {/* Quick Sample Schedule & Clear Controls (preserved interactive shortcuts) */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button
                variant="soft"
                size="xs"
                radius="pill"
                onClick={handleQuickFillSchedule}
              >
                <Wand2 className="w-3.5 h-3.5 shrink-0" />
                <span>Chọn lịch mẫu</span>
              </Button>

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
                          whileTap={{ scale: 0.94 }}
                          transition={{ duration: DURATION.fast }}
                          onClick={() => handleToggleSlot(slotKey)}
                          aria-pressed={isActive}
                          aria-label={`${day.full} ${slot.label} (${slot.time})`}
                          className={`h-11 rounded-[12px] border flex items-center justify-center transition-[background-color,border-color,color,box-shadow] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#921B3D]/50 ${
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

            {/* Validation Notice + Prominent Matching CTA */}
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
          </Card>
        </div>
      </div>
    </div>
  );
}
