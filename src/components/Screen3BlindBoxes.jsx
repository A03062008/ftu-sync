import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Radar,
  ShieldCheck,
  BadgeCheck,
  CalendarClock,
  Sparkles,
  Zap,
  X,
  Unlock,
  ArrowRight,
  Lock,
  CalendarX2,
  Wand2,
  ArrowLeft,
} from 'lucide-react';
import {
  BLIND_BOXES,
  DEBATE_QUESTIONS,
  calculateDynamicMatchScore,
  getOverlappingSlots,
  getSharedGoalLabels,
} from '../data/demoData';
import BlurredAvatar from './BlurredAvatar';

export default function Screen3BlindBoxes({
  shieldEnabled,
  hiddenClass,
  selectedTags = [],
  selectedSlots = [],
  onBackToSchedule,
  onApplySampleSchedule,
  onUnlockLayer2,
}) {
  const [isScanning, setIsScanning] = useState(true);
  const [scanNonce, setScanNonce] = useState(0);
  const [activeMatch, setActiveMatch] = useState(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [isFlipped, setIsFlipped] = useState(false);

  // Filter & enrich Blind Boxes strictly by user's actual selectedSlots from Screen 2
  const matchedBoxes = useMemo(() => {
    return BLIND_BOXES.map((box) => {
      const overlappingSlots = getOverlappingSlots(selectedSlots, box);
      const sharedGoals = getSharedGoalLabels(selectedTags, box);
      return {
        ...box,
        overlappingSlots,
        sharedGoals,
      };
    }).filter((item) => item.overlappingSlots.length > 0);
  }, [selectedSlots, selectedTags]);

  // 1-second scan transition whenever entering Screen 3 or refreshing schedule
  useEffect(() => {
    setIsScanning(true);
    const timer = setTimeout(() => {
      setIsScanning(false);
    }, 900);
    return () => clearTimeout(timer);
  }, [scanNonce]);

  const handleUseSampleSchedule = () => {
    onApplySampleSchedule();
    setScanNonce((n) => n + 1);
  };

  const handleOpenBox = (matchItem) => {
    setActiveMatch(matchItem);
    setQuestionIndex(0);
    setAnswers({});
    setIsFlipped(false);
  };

  const handleCloseModal = () => {
    setActiveMatch(null);
    setQuestionIndex(0);
    setAnswers({});
    setIsFlipped(false);
  };

  const safeQuestionIndex = Math.max(
    0,
    Math.min(questionIndex, DEBATE_QUESTIONS.length - 1)
  );
  const currentQuestion = DEBATE_QUESTIONS[safeQuestionIndex];

  const handleSelectOption = (questionId, optionObj) => {
    // Prevent double-clicks or clicks on exiting question cards from overflowing questionIndex
    if (!activeMatch || isFlipped) return;
    if (questionId !== currentQuestion.id) return;
    if (answers[questionId]) return;

    const nextAnswers = { ...answers, [questionId]: optionObj };
    setAnswers(nextAnswers);

    const nextIndex = safeQuestionIndex + 1;
    if (nextIndex < DEBATE_QUESTIONS.length) {
      setQuestionIndex(nextIndex);
    } else {
      setIsFlipped(true);
    }
  };

  // Dynamic match score computed from real slot overlap + shared goals + 3 debate answers
  const computedResult = useMemo(() => {
    if (!activeMatch) return { score: 0, debateMatches: 0 };
    const debateMatches = DEBATE_QUESTIONS.reduce((count, q) => {
      const userChoiceId = answers[q.id]?.id;
      const boxChoiceId = activeMatch.debateProfile?.[q.id];
      return count + (userChoiceId && userChoiceId === boxChoiceId ? 1 : 0);
    }, 0);

    const score = calculateDynamicMatchScore({
      overlapCount: activeMatch.overlappingSlots.length,
      sharedGoalCount: activeMatch.sharedGoals.length,
      debateMatches,
    });

    return { score, debateMatches };
  }, [activeMatch, answers]);

  const handleUnlockClick = () => {
    if (!activeMatch) return;
    const enrichedBox = {
      ...activeMatch,
      matchScore: computedResult.score,
      debateMatches: computedResult.debateMatches,
    };
    const chosenAnswers = answers;
    handleCloseModal();
    onUnlockLayer2(enrichedBox, chosenAnswers);
  };

  return (
    <motion.div
      key="screen-3"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      <AnimatePresence mode="wait">
        {isScanning ? (
          <motion.section
            key="scanning"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="bg-white rounded-3xl p-10 sm:p-14 border border-[#1F2937]/[0.07] shadow-[0_6px_28px_rgba(31,41,55,0.05)] flex flex-col items-center justify-center text-center min-h-[360px] space-y-5"
          >
            <div className="relative w-24 h-24 flex items-center justify-center">
              <motion.div
                animate={{ scale: [1, 1.65], opacity: [0.42, 0] }}
                transition={{ duration: 1, repeat: Infinity, ease: 'easeOut' }}
                className="absolute inset-0 rounded-full bg-[#9B1C2E]/25"
              />
              <motion.div
                animate={{ scale: [1, 1.35], opacity: [0.5, 0] }}
                transition={{
                  duration: 1,
                  repeat: Infinity,
                  ease: 'easeOut',
                  delay: 0.35,
                }}
                className="absolute inset-2 rounded-full bg-[#9B1C2E]/25"
              />
              <div className="relative z-10 w-16 h-16 rounded-2xl bg-[#9B1C2E] text-white flex items-center justify-center shadow-lg shadow-[#9B1C2E]/35">
                <Radar
                  className="w-8 h-8 animate-spin"
                  style={{ animationDuration: '2.2s' }}
                />
              </div>
            </div>

            <div className="space-y-1.5 max-w-md">
              <h2 className="text-[20px] font-extrabold text-[#1F2937]">
                Đang đối chiếu lịch trống & quét Hộp mù...
              </h2>
              <p className="text-[13.5px] text-[#6B7280]">
                Hệ thống đang tìm sinh viên FTU trùng ca rảnh với lịch bạn chọn
                {shieldEnabled ? ` (đã ẩn lớp ${hiddenClass})` : ''}.
              </p>
            </div>

            <div className="w-60 h-1.5 rounded-full bg-[#1F2937]/[0.08] overflow-hidden">
              <motion.div
                initial={{ width: '0%' }}
                animate={{ width: '100%' }}
                transition={{ duration: 0.85, ease: 'easeInOut' }}
                className="h-full rounded-full bg-[#9B1C2E]"
              />
            </div>
          </motion.section>
        ) : matchedBoxes.length === 0 ? (
          /* Empty State when user's selected schedule overlaps 0 boxes (e.g. only Saturday) */
          <motion.section
            key="empty-matches"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="bg-white rounded-3xl p-8 sm:p-12 border border-[#1F2937]/[0.08] shadow-[0_6px_28px_rgba(31,41,55,0.05)] max-w-xl mx-auto text-center space-y-5"
          >
            <div className="w-16 h-16 rounded-2xl bg-[#FDF2F4] border border-[#F5CFD6] text-[#9B1C2E] flex items-center justify-center mx-auto">
              <CalendarX2 className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h1 className="text-[22px] font-extrabold text-[#1F2937]">
                Chưa có sinh viên nào trùng ca này
              </h1>
              <p className="text-[13.5px] text-[#6B7280] leading-relaxed">
                Khung giờ bạn vừa chọn chưa trùng với các sinh viên FTU đang mở Hộp mù trong tuần (các bạn chủ yếu rảnh từ Thứ 2 đến Thứ 6). Bạn có thể quay lại chọn thêm ca hoặc áp dụng lịch mẫu ngay!
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={onBackToSchedule}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#FAF8F6] hover:bg-[#FDF2F4] border border-[#1F2937]/12 text-[#1F2937] hover:text-[#9B1C2E] font-bold text-[13.5px] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Quay lại sửa lịch</span>
              </button>

              <button
                type="button"
                onClick={handleUseSampleSchedule}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#9B1C2E] hover:bg-[#7E1423] text-white font-bold text-[13.5px] shadow-[0_8px_20px_-6px_rgba(155,28,46,0.45)] transition-colors cursor-pointer"
              >
                <Wand2 className="w-4 h-4" />
                <span>Chọn lịch mẫu & quét lại</span>
              </button>
            </div>
          </motion.section>
        ) : (
          <motion.div
            key="results"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            {/* Scan Success Banner */}
            <section className="bg-white rounded-3xl p-5 border border-[#9B1C2E]/20 shadow-[0_4px_20px_rgba(155,28,46,0.06)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#FDF2F4] border border-[#F5CFD6] text-[#9B1C2E] flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#9B1C2E] mb-0.5">
                    <span>Hộp mù Lớp 1 · Chưa lộ mặt & chưa chấm % khớp</span>
                  </div>
                  <h1 className="text-[17px] sm:text-[19px] font-extrabold text-[#1F2937] leading-snug">
                    Tìm thấy {matchedBoxes.length} sinh viên FTU đang trống cùng ca với bạn{' '}
                    <span className="text-[#9B1C2E]">
                      (Đã ẩn người quen lớp hành chính)
                    </span>
                  </h1>
                </div>
              </div>

              {shieldEnabled ? (
                <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#15803D] bg-[#15803D]/10 border border-[#15803D]/25 px-3 py-1.5 rounded-full shrink-0 self-start sm:self-center">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Đã ẩn {hiddenClass}</span>
                </div>
              ) : null}
            </section>

            {/* Matched Blind-Box Cards — NO % match shown at Layer 1 */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {matchedBoxes.map((box, index) => (
                <motion.div
                  key={box.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.08 }}
                  whileHover={{ y: -4 }}
                  onClick={() => handleOpenBox(box)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleOpenBox(box);
                    }
                  }}
                  className="group bg-white rounded-3xl p-5 border border-[#1F2937]/[0.08] hover:border-[#9B1C2E]/45 shadow-[0_3px_16px_rgba(31,41,55,0.04)] hover:shadow-[0_14px_30px_-10px_rgba(155,28,46,0.18)] transition-all cursor-pointer flex flex-col justify-between gap-4"
                >
                  <div className="space-y-4">
                    {/* Top Row: Blurred Avatar + Real Overlapping Slot Count (NO % score) */}
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <BlurredAvatar
                          gradient={box.avatarGradient}
                          code={box.code}
                          size="md"
                        />

                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-extrabold bg-[#FDF2F4] text-[#9B1C2E] border border-[#F5CFD6] whitespace-nowrap shrink-0">
                          <CalendarClock className="w-3.5 h-3.5" />
                          Trùng {box.overlappingSlots.length} ca trống
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803D] bg-[#15803D]/10 border border-[#15803D]/25 px-2.5 py-0.5 rounded-full whitespace-nowrap">
                          <BadgeCheck className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                          <span>Đã xác thực @ftu.edu.vn</span>
                        </span>
                        <span className="text-[10px] font-semibold text-[#6B7280] bg-[#FAF8F6] border border-[#1F2937]/10 px-2 py-0.5 rounded-full">
                          Mô phỏng
                        </span>
                      </div>
                    </div>

                    {/* Codename & Privacy Label */}
                    <div>
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#6B7280] uppercase tracking-wider">
                        <Lock className="w-3 h-3 text-[#9B1C2E]" />
                        <span>Hộp {box.code} · Danh tính đang ẩn</span>
                      </div>
                      <h2 className="mt-1 text-[18px] font-extrabold text-[#1F2937] leading-snug group-hover:text-[#9B1C2E] transition-colors">
                        {box.codename}
                      </h2>
                    </div>

                    {/* Real Overlapping Free Slots */}
                    <div className="rounded-2xl bg-[#FAF8F6] border border-[#1F2937]/[0.06] p-3 space-y-1.5">
                      <div className="text-[11px] font-bold text-[#6B7280] flex items-center gap-1.5">
                        <CalendarClock className="w-3.5 h-3.5 text-[#9B1C2E]" />
                        <span>Khung giờ trùng với lịch của bạn</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {box.overlappingSlots.map((slot) => (
                          <span
                            key={slot.id}
                            className="text-[11.5px] font-bold text-[#9B1C2E] bg-white border border-[#F5CFD6] px-2 py-0.5 rounded-lg"
                          >
                            {slot.compactLabel}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Shared & Target Learning Goals */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-bold text-[#6B7280]">
                        <span>Mục tiêu đang muốn học:</span>
                        {box.sharedGoals.length > 0 ? (
                          <span className="text-[#15803D]">
                            Trùng {box.sharedGoals.length} mục tiêu
                          </span>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {box.learningGoals.map((goal) => {
                          const isShared = box.sharedGoals.includes(goal);
                          return (
                            <span
                              key={goal}
                              className={`inline-flex items-center text-[11.5px] font-semibold px-2.5 py-1 rounded-xl border ${
                                isShared
                                  ? 'bg-[#15803D]/10 text-[#15803D] border-[#15803D]/25'
                                  : 'bg-[#FAF8F6] text-[#1F2937] border-[#1F2937]/[0.08]'
                              }`}
                            >
                              {goal}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Action */}
                  <div className="pt-2 border-t border-[#1F2937]/[0.06]">
                    <div className="w-full py-2.5 px-4 rounded-2xl bg-[#FDF2F4] group-hover:bg-[#9B1C2E] text-[#9B1C2E] group-hover:text-white font-bold text-[13px] flex items-center justify-center gap-1.5 transition-colors">
                      <span>Chơi 3 câu đo độ hợp tần số</span>
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </div>
                </motion.div>
              ))}
            </section>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Mini-game: Khớp tần số nhanh + Dynamic 3D Flip Reveal */}
      <AnimatePresence>
        {activeMatch ? (
          <motion.div
            key="minigame-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#1F2937]/50 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={handleCloseModal}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg perspective-1200"
            >
              <motion.div
                animate={{ rotateY: isFlipped ? 180 : 0 }}
                transition={{
                  type: 'spring',
                  stiffness: 180,
                  damping: 22,
                }}
                className="relative w-full preserve-3d"
              >
                {/* FRONT FACE: 3-Question Debate Mini-Game */}
                <div
                  className={`w-full min-h-[390px] backface-hidden bg-white rounded-3xl p-6 border border-[#1F2937]/[0.08] shadow-2xl space-y-5 ${
                    isFlipped ? 'pointer-events-none' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <BlurredAvatar
                        gradient={activeMatch.avatarGradient}
                        code={activeMatch.code}
                        size="sm"
                      />
                      <div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#9B1C2E] bg-[#FDF2F4] px-2 py-0.5 rounded-full">
                          <Zap className="w-3 h-3" />
                          Mini-game Khớp tần số nhanh
                        </span>
                        <h3 className="text-[15px] font-extrabold text-[#1F2937] mt-0.5">
                          Hộp {activeMatch.code} · {activeMatch.codename}
                        </h3>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleCloseModal}
                      aria-label="Đóng hộp thoại"
                      className="w-8 h-8 rounded-full bg-[#FAF8F6] hover:bg-[#FDF2F4] text-[#6B7280] hover:text-[#9B1C2E] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* 3-Step Question Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11.5px] font-bold">
                      <span className="text-[#9B1C2E]">
                        Câu {safeQuestionIndex + 1}/{DEBATE_QUESTIONS.length} ·{' '}
                        {currentQuestion.topic}
                      </span>
                      <span className="text-[#6B7280]">
                        Chọn 1 phe để chấm độ hợp
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {DEBATE_QUESTIONS.map((q, idx) => (
                        <div
                          key={q.id}
                          className="h-1.5 rounded-full bg-[#1F2937]/[0.08] overflow-hidden"
                        >
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              idx <= safeQuestionIndex
                                ? 'w-full bg-[#9B1C2E]'
                                : 'w-0'
                            }`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Active Debate Question */}
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={currentQuestion.id}
                      initial={{ opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -14 }}
                      transition={{ duration: 0.18 }}
                      className="space-y-3"
                    >
                      <h4 className="text-[18px] font-extrabold text-[#1F2937] leading-snug py-1">
                        {currentQuestion.question}
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {[currentQuestion.optionA, currentQuestion.optionB].map(
                          (opt, idx) => (
                            <motion.button
                              key={opt.id}
                              type="button"
                              disabled={isFlipped || Boolean(answers[currentQuestion.id])}
                              whileHover={{ scale: 1.015 }}
                              whileTap={{ scale: 0.97 }}
                              onClick={() =>
                                handleSelectOption(currentQuestion.id, opt)
                              }
                              className="text-left p-4 rounded-2xl bg-[#FAF8F6] hover:bg-[#FDF2F4] border border-[#1F2937]/[0.09] hover:border-[#9B1C2E] disabled:opacity-60 disabled:cursor-default transition-all cursor-pointer space-y-1.5 group"
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#9B1C2E] bg-white px-2 py-0.5 rounded-md border border-[#F5CFD6]">
                                  Phe {idx === 0 ? 'A' : 'B'}
                                </span>
                                <ArrowRight className="w-4 h-4 text-[#9B1C2E] opacity-0 group-hover:opacity-100 transition-opacity" />
                              </div>
                              <p className="text-[14.5px] font-extrabold text-[#1F2937] group-hover:text-[#9B1C2E]">
                                {opt.label}
                              </p>
                              <p className="text-[12px] text-[#6B7280] leading-relaxed">
                                {opt.sub}
                              </p>
                            </motion.button>
                          )
                        )}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* BACK FACE: Dynamic Flipped Match Result Card */}
                <div
                  style={{ transform: 'rotateY(180deg)' }}
                  className={`absolute inset-0 backface-hidden bg-gradient-to-br from-white via-[#FFFDFD] to-[#FDF2F4] rounded-3xl p-6 border-2 border-[#9B1C2E]/30 shadow-2xl flex flex-col justify-between text-center ${
                    !isFlipped ? 'pointer-events-none' : ''
                  }`}
                >
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleCloseModal}
                      aria-label="Đóng hộp thoại"
                      className="w-8 h-8 rounded-full bg-white hover:bg-[#FDF2F4] text-[#6B7280] hover:text-[#9B1C2E] border border-[#1F2937]/10 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-3 my-auto py-1">
                    <div className="flex justify-center">
                      <div className="relative">
                        <BlurredAvatar
                          gradient={activeMatch.avatarGradient}
                          code={activeMatch.code}
                          size="lg"
                        />
                        <span className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#15803D] text-white flex items-center justify-center border-2 border-white shadow-sm">
                          <Unlock className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>

                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FDF2F4] border border-[#F5CFD6] text-[#9B1C2E] text-[12px] font-bold">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>
                        {computedResult.score >= 70
                          ? 'Cùng tần số Ngoại thương!'
                          : 'Khá khác gu — nhưng vẫn có điểm chung!'}
                      </span>
                    </div>

                    <h3 className="text-[26px] font-extrabold text-[#1F2937] tracking-tight">
                      Độ hợp tần số{' '}
                      <span className="text-[#9B1C2E]">
                        {computedResult.score}%
                      </span>
                    </h3>

                    <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11.5px] font-semibold text-[#4B5563]">
                      <span className="bg-white border border-[#1F2937]/10 px-2.5 py-0.5 rounded-full">
                        Trùng {activeMatch.overlappingSlots.length} ca
                      </span>
                      <span className="bg-white border border-[#1F2937]/10 px-2.5 py-0.5 rounded-full">
                        Chung {activeMatch.sharedGoals.length} mục tiêu
                      </span>
                      <span className="bg-white border border-[#1F2937]/10 px-2.5 py-0.5 rounded-full">
                        Hợp {computedResult.debateMatches}/3 câu tranh luận
                      </span>
                    </div>

                    <p className="text-[12.5px] text-[#6B7280] max-w-sm mx-auto leading-relaxed">
                      Trùng lịch{' '}
                      <strong className="text-[#9B1C2E]">
                        {activeMatch.overlappingSlots
                          .map((s) => s.compactLabel)
                          .join(' & ')}
                      </strong>{' '}
                      cùng <strong className="text-[#1F2937]">{activeMatch.anonName}</strong>.
                    </p>
                  </div>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={handleUnlockClick}
                    className="w-full py-3.5 px-5 rounded-2xl bg-[#9B1C2E] hover:bg-[#7E1423] text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-[0_10px_24px_-6px_rgba(155,28,46,0.5)] cursor-pointer transition-colors"
                  >
                    <Unlock className="w-4 h-4" />
                    <span>Mở khóa Lớp 2</span>
                    <ArrowRight className="w-4 h-4" />
                  </motion.button>
                </div>
              </motion.div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.div>
  );
}
