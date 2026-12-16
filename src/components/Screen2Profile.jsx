import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Dumbbell,
  FileSpreadsheet,
  Languages,
  Briefcase,
  Mic,
  BookOpenCheck,
  Check,
  Sparkles,
  CalendarClock,
  Wand2,
  Radar,
  Trash2,
} from 'lucide-react';
import {
  CURIOSITY_TAGS,
  SCHEDULE_DAYS,
  SCHEDULE_SLOTS,
  SAMPLE_SCHEDULE_SLOTS,
} from '../data/demoData';

const ICON_MAP = {
  Dumbbell,
  FileSpreadsheet,
  Languages,
  Briefcase,
  Mic,
  BookOpenCheck,
};

const MAX_TAGS = 3;

export default function Screen2Profile({
  selectedTags,
  setSelectedTags,
  selectedSlots,
  setSelectedSlots,
  onScanBlindBox,
}) {
  const [limitNotice, setLimitNotice] = useState('');
  const [submitNotice, setSubmitNotice] = useState('');

  const handleToggleTag = (tagId) => {
    setSubmitNotice('');
    if (selectedTags.includes(tagId)) {
      setSelectedTags(selectedTags.filter((id) => id !== tagId));
      setLimitNotice('');
      return;
    }

    if (selectedTags.length >= MAX_TAGS) {
      setLimitNotice(
        'Chỉ chọn tối đa 3 chủ đề thôi nhé — bỏ 1 thẻ nếu muốn đổi!'
      );
      return;
    }

    setSelectedTags([...selectedTags, tagId]);
    setLimitNotice('');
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
    if (selectedTags.length === 0 && selectedSlots.length === 0) {
      setSubmitNotice(
        'Chọn ít nhất 1 chủ đề muốn học và 1 ca trống để hệ thống ghép kèo nhé!'
      );
      return;
    }
    if (selectedTags.length === 0) {
      setSubmitNotice(
        'Chọn ít nhất 1 thẻ trong mục "3 thứ bạn ĐANG MUỐN HỌC" nhé!'
      );
      return;
    }
    if (selectedSlots.length === 0) {
      setSubmitNotice(
        'Chọn ít nhất 1 ca trống hoặc bấm "Chọn nhanh lịch mẫu" nhé!'
      );
      return;
    }
    setSubmitNotice('');
    onScanBlindBox();
  };

  return (
    <motion.div
      key="screen-2"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="space-y-5"
    >
      {/* Page Title Strip */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1 text-[11.5px] font-bold text-[#9B1C2E] bg-[#FDF2F4] border border-[#F5CFD6] px-3 py-1 rounded-full mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            Bước 2 · Hồ sơ Tò mò & Lịch trống tín chỉ
          </span>
          <h1 className="text-[24px] sm:text-[28px] font-extrabold text-[#1F2937] tracking-tight">
            Cho hệ thống biết tần số của bạn
          </h1>
        </div>
        <p className="text-[13px] text-[#6B7280] max-w-sm">
          Không CV, không điểm GPA — chỉ chia sẻ điều bạn đang tò mò và những ca rảnh ở Chùa Láng.
        </p>
      </div>

      {/* 2-Column Desktop Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
        {/* LEFT COLUMN: Part A - Curiosity Profile */}
        <section className="md:col-span-6 bg-white rounded-3xl p-5 border border-[#1F2937]/[0.07] shadow-[0_2px_14px_rgba(31,41,55,0.04)] flex flex-col justify-between space-y-4">
          <div className="space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-[16.5px] font-extrabold text-[#1F2937] leading-snug">
                  3 thứ bạn ĐANG MUỐN HỌC{' '}
                  <span className="text-[#6B7280] font-semibold">
                    (không khoe GPA)
                  </span>
                </h2>
                <p className="text-[12.5px] text-[#6B7280] mt-1">
                  Chọn tối đa 3 chủ đề để buổi gặp đầu tiên luôn có câu chuyện thật.
                </p>
              </div>

              <span
                className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11.5px] font-bold shrink-0 border transition-colors ${
                  selectedTags.length === MAX_TAGS
                    ? 'bg-[#15803D]/10 text-[#15803D] border-[#15803D]/25'
                    : selectedTags.length > 0
                      ? 'bg-[#FDF2F4] text-[#9B1C2E] border-[#F5CFD6]'
                      : 'bg-[#FAF8F6] text-[#6B7280] border-[#1F2937]/10'
                }`}
              >
                {selectedTags.length}/{MAX_TAGS}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {CURIOSITY_TAGS.map((tag) => {
                const IconComponent = ICON_MAP[tag.icon];
                const isSelected = selectedTags.includes(tag.id);
                const isMaxedOut =
                  !isSelected && selectedTags.length >= MAX_TAGS;

                return (
                  <motion.button
                    key={tag.id}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => handleToggleTag(tag.id)}
                    className={`relative text-left rounded-2xl p-3.5 border transition-all cursor-pointer flex flex-col justify-between min-h-[100px] ${
                      isSelected
                        ? 'bg-[#9B1C2E] text-white border-[#9B1C2E] shadow-[0_8px_18px_-5px_rgba(155,28,46,0.42)]'
                        : isMaxedOut
                          ? 'bg-[#FAF8F6]/70 text-[#6B7280] border-[#1F2937]/[0.06] opacity-60 hover:opacity-80'
                          : 'bg-[#FAF8F6] text-[#1F2937] border-[#1F2937]/[0.08] hover:border-[#9B1C2E]/40 hover:bg-[#FDF2F4]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                          isSelected
                            ? 'bg-white/18 text-white'
                            : 'bg-white text-[#9B1C2E] border border-[#1F2937]/[0.06]'
                        }`}
                      >
                        <IconComponent className="w-4 h-4" />
                      </div>

                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all ${
                          isSelected
                            ? 'bg-white text-[#9B1C2E] border-white'
                            : 'border-[#1F2937]/15 bg-white/70'
                        }`}
                      >
                        {isSelected ? (
                          <Check className="w-3 h-3 stroke-[3]" />
                        ) : null}
                      </div>
                    </div>

                    <div>
                      <p
                        className={`text-[13px] font-bold leading-snug ${
                          isSelected ? 'text-white' : 'text-[#1F2937]'
                        }`}
                      >
                        {tag.label}
                      </p>
                      <p
                        className={`text-[11px] mt-0.5 leading-tight ${
                          isSelected ? 'text-white/80' : 'text-[#6B7280]'
                        }`}
                      >
                        {tag.shortHint}
                      </p>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>

          <AnimatePresence>
            {limitNotice ? (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-[12px] font-semibold text-[#9B1C2E] bg-[#FDF2F4] border border-[#F5CFD6] rounded-xl px-3.5 py-2.5"
              >
                {limitNotice}
              </motion.p>
            ) : null}
          </AnimatePresence>
        </section>

        {/* RIGHT COLUMN: Part B - Weekly Schedule Grid + CTA */}
        <div className="md:col-span-6 flex flex-col justify-between gap-5">
          <section className="bg-white rounded-3xl p-5 border border-[#1F2937]/[0.07] shadow-[0_2px_14px_rgba(31,41,55,0.04)] space-y-4 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-[16.5px] font-extrabold text-[#1F2937] flex items-center gap-2">
                  <CalendarClock className="w-4.5 h-4.5 text-[#9B1C2E]" />
                  <span>Lịch trống trong tuần</span>
                </h2>
                <p className="text-[12.5px] text-[#6B7280] mt-0.5">
                  Chạm nhanh các ca rảnh tín chỉ (Thứ 2 – Thứ 7)
                </p>
              </div>

              <button
                type="button"
                onClick={handleQuickFillSchedule}
                className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#9B1C2E] bg-[#FDF2F4] hover:bg-[#FCE4E8] border border-[#F5CFD6] px-3 py-1.5 rounded-xl transition-all active:scale-95 cursor-pointer shrink-0"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Chọn nhanh lịch mẫu</span>
              </button>
            </div>

            <div className="rounded-2xl bg-[#FAF8F6] border border-[#1F2937]/[0.06] p-2 sm:p-3">
              {/* Header Row */}
              <div className="grid grid-cols-[44px_repeat(6,1fr)] sm:grid-cols-[58px_repeat(6,1fr)] gap-1 sm:gap-1.5 mb-2 items-center">
                <div className="text-[9.5px] sm:text-[10.5px] font-semibold text-[#9CA3AF] uppercase text-center">
                  Ca học
                </div>
                {SCHEDULE_DAYS.map((day) => (
                  <div
                    key={day.id}
                    className="text-center text-[11.5px] sm:text-[12.5px] font-extrabold text-[#1F2937] py-1"
                  >
                    {day.label}
                  </div>
                ))}
              </div>

              {/* Rows: Ca 1 -> Ca 4 */}
              <div className="space-y-1.5 sm:space-y-2">
                {SCHEDULE_SLOTS.map((slot) => (
                  <div
                    key={slot.id}
                    className="grid grid-cols-[44px_repeat(6,1fr)] sm:grid-cols-[58px_repeat(6,1fr)] gap-1 sm:gap-1.5 items-center"
                  >
                    <div className="text-center leading-tight pr-1">
                      <div className="text-[12px] font-bold text-[#1F2937]">
                        {slot.label}
                      </div>
                      <div className="text-[10px] font-medium text-[#6B7280]">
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
                          whileTap={{ scale: 0.92 }}
                          onClick={() => handleToggleSlot(slotKey)}
                          aria-pressed={isActive}
                          aria-label={`${day.full} ${slot.label} (${slot.time})`}
                          className={`h-11 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                            isActive
                              ? 'bg-[#9B1C2E] border-[#9B1C2E] text-white shadow-sm shadow-[#9B1C2E]/30'
                              : 'bg-white border-[#1F2937]/[0.08] text-transparent hover:border-[#9B1C2E]/35 hover:bg-[#FDF2F4]/60'
                          }`}
                        >
                          <Check
                            className={`w-4 h-4 stroke-[2.8] transition-transform ${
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

            <div className="flex items-center justify-between gap-2 text-[12px]">
              <span className="text-[#6B7280] font-medium">
                {selectedSlots.length > 0 ? (
                  <>
                    Đã chọn{' '}
                    <strong className="text-[#9B1C2E] font-bold">
                      {selectedSlots.length} ca trống
                    </strong>{' '}
                    tại khu vực Chùa Láng
                  </>
                ) : (
                  'Chưa chọn ca trống nào'
                )}
              </span>

              {selectedSlots.length > 0 ? (
                <button
                  type="button"
                  onClick={handleClearSchedule}
                  className="inline-flex items-center gap-1 text-[#6B7280] hover:text-[#9B1C2E] font-semibold cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa</span>
                </button>
              ) : null}
            </div>
          </section>

          {/* Validation + Primary CTA */}
          <div className="space-y-2.5">
            <AnimatePresence>
              {submitNotice ? (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="text-[12.5px] font-semibold text-[#9B1C2E] bg-[#FDF2F4] border border-[#F5CFD6] rounded-2xl px-4 py-2.5 text-center"
                >
                  {submitNotice}
                </motion.div>
              ) : null}
            </AnimatePresence>

            <motion.button
              type="button"
              whileTap={{ scale: 0.99 }}
              onClick={handleScanClick}
              className={`w-full py-4 px-6 rounded-2xl font-bold text-[15px] flex items-center justify-center gap-2 transition-all cursor-pointer ${
                isReady
                  ? 'bg-[#9B1C2E] hover:bg-[#7E1423] text-white shadow-[0_10px_24px_-6px_rgba(155,28,46,0.45)]'
                  : 'bg-[#9B1C2E]/45 text-white hover:bg-[#9B1C2E]/60'
              }`}
            >
              <Radar className="w-4.5 h-4.5 shrink-0" />
              <span>Quét Hộp mù cùng khung giờ trống</span>
            </motion.button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
