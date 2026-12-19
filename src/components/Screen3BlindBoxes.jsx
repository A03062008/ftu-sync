import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Radar,
  ShieldCheck,
  Check,
  Clock,
  Sparkles,
  Zap,
  X,
  Unlock,
  ArrowRight,
  CalendarX2,
  Wand2,
  ArrowLeft,
  Users,
  EyeOff,
  BarChart3,
  BookOpen,
} from 'lucide-react';
import {
  BLIND_BOXES,
  DEBATE_QUESTIONS,
  calculateDynamicMatchScore,
  getOverlappingSlots,
  getSharedGoalLabels,
} from '../data/demoData';
import BlurredAvatar from './BlurredAvatar';
import { Badge, Button, Card, WavyUnderline } from './ui';

function formatMutualSummary(layer2) {
  if (!layer2 || !layer2.mutualCount) return '';
  const initials = Array.isArray(layer2.mutualInitials)
    ? layer2.mutualInitials
    : [];
  const joined = initials.join(' · ');
  const remaining = Math.max(0, layer2.mutualCount - initials.length);
  if (remaining > 0 && joined) {
    return `${joined} và ${remaining} người nữa`;
  }
  return joined || `${layer2.mutualCount} sinh viên FTU quen chung`;
}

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
  const [selectedMatchIndex, setSelectedMatchIndex] = useState(0);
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

  // Keep selected spotlight index safely within bounds whenever matches change
  const safeMatchIndex =
    matchedBoxes.length > 0
      ? Math.min(selectedMatchIndex, matchedBoxes.length - 1)
      : 0;
  const currentSpotlight = matchedBoxes[safeMatchIndex] || null;

  useEffect(() => {
    if (selectedMatchIndex >= matchedBoxes.length && matchedBoxes.length > 0) {
      setSelectedMatchIndex(0);
    }
  }, [matchedBoxes.length, selectedMatchIndex]);

  // 900ms deliberate signal scan transition whenever entering Screen 3 or refreshing schedule
  useEffect(() => {
    setIsScanning(true);
    const timer = setTimeout(() => {
      setIsScanning(false);
    }, 900);
    return () => clearTimeout(timer);
  }, [scanNonce]);

  const handleUseSampleSchedule = () => {
    setSelectedMatchIndex(0);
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

  // Real signal count for the currently focused spotlight profile
  const spotlightSignalCount = currentSpotlight
    ? (currentSpotlight.sharedGoals.length > 0 ? 1 : 0) +
      (currentSpotlight.overlappingSlots.length > 0 ? 1 : 0) +
      (currentSpotlight.layer2?.mutualCount > 0 ? 1 : 0)
    : 0;

  return (
    <motion.div
      key="screen-3"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="relative pb-6"
    >
      {/* Subtle luminous radial glow behind the centerpiece stage */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-[560px] h-[560px] rounded-full bg-[#F47461]/14 blur-3xl -z-10"
      />

      <AnimatePresence mode="wait">
        {isScanning ? (
          /* STAGE 1: Subtle Atmospheric Signal Scanning State (900ms) */
          <motion.section
            key="scanning"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col items-center justify-center text-center min-h-[430px] sm:min-h-[480px] px-4 space-y-6"
          >
            <div className="relative w-32 h-32 flex items-center justify-center">
              <motion.div
                animate={{ scale: [1, 1.85], opacity: [0.45, 0] }}
                transition={{ duration: 1.15, repeat: Infinity, ease: 'easeOut' }}
                className="absolute inset-0 rounded-full border border-[#F47461]/70 bg-[#F47461]/12"
              />
              <motion.div
                animate={{ scale: [1, 1.5], opacity: [0.55, 0] }}
                transition={{
                  duration: 1.15,
                  repeat: Infinity,
                  ease: 'easeOut',
                  delay: 0.35,
                }}
                className="absolute inset-3 rounded-full border border-[#B9A5EF]/70 bg-[#B9A5EF]/12"
              />
              <div className="relative z-10 w-20 h-20 rounded-full bg-white/14 backdrop-blur-md border border-white/30 text-white flex items-center justify-center shadow-[0_12px_32px_rgba(45,8,20,0.45)]">
                <Radar
                  className="w-9 h-9 text-[#F47461] animate-spin"
                  style={{ animationDuration: '2.2s' }}
                />
              </div>
            </div>

            <div className="space-y-2 max-w-md">
              <p className="text-eyebrow text-[#F47461]">
                Đang dò tín hiệu quanh FTU
              </p>
              <h1 className="font-display text-[24px] sm:text-[28px] font-extrabold text-white tracking-tight">
                Đang tìm người trùng nhịp với bạn...
              </h1>
              <p className="text-[13.5px] text-white/80 leading-relaxed">
                Đối chiếu các ca rảnh trong tuần
                {shieldEnabled ? ` và áp dụng ẩn lớp ${hiddenClass}` : ''}.
              </p>
            </div>

            <div className="w-60 h-1.5 rounded-full bg-white/18 overflow-hidden">
              <motion.div
                initial={{ width: '0%' }}
                animate={{ width: '100%' }}
                transition={{ duration: 0.85, ease: 'easeInOut' }}
                className="h-full rounded-full bg-[#F47461]"
              />
            </div>
          </motion.section>
        ) : matchedBoxes.length === 0 ? (
          /* STATE A: ZERO MATCHES — Friendly Empty State (Zero fabricated matches) */
          <motion.section
            key="empty-matches"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28 }}
            className="pt-6 sm:pt-10"
          >
            <Card
              variant="spotlight"
              padding="lg"
              className="max-w-lg mx-auto text-center space-y-5"
            >
              <div className="w-16 h-16 rounded-full bg-[#FBF0F3] border border-[#EFD2DB] text-[#921B3D] flex items-center justify-center mx-auto">
                <CalendarX2 className="w-7 h-7" />
              </div>

              <div className="space-y-2">
                <p className="text-eyebrow text-[#921B3D]">
                  Chưa bắt được tín hiệu trùng lịch
                </p>
                <h1 className="font-display text-[23px] sm:text-[25px] font-extrabold text-[#24212D] leading-snug">
                  Chưa có sinh viên nào trùng ca này
                </h1>
                <p className="text-[14px] text-[#5C5668] leading-relaxed">
                  Các khung giờ bạn chọn hiện chưa trùng với hồ sơ nào trong tuần.
                  Bạn có thể quay lại chọn thêm ca trống hoặc thử nhanh với lịch mẫu.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
                <Button
                  variant="outline"
                  size="md"
                  radius="lg"
                  onClick={onBackToSchedule}
                  className="w-full sm:w-auto"
                >
                  <ArrowLeft className="w-4 h-4 shrink-0" />
                  <span>Sửa lịch trống</span>
                </Button>

                <Button
                  variant="primary"
                  size="md"
                  radius="lg"
                  onClick={handleUseSampleSchedule}
                  className="w-full sm:w-auto"
                >
                  <Wand2 className="w-4 h-4 shrink-0" />
                  <span>Dùng lịch mẫu</span>
                </Button>
              </div>
            </Card>
          </motion.section>
        ) : (
          /* STATES B / C / D: ONE CENTERED SPOTLIGHT CARD + CONDITIONAL SWITCHER PILLS */
          <motion.div
            key="results"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-5"
          >
            {/* Editorial Headline on Burgundy Stage */}
            <header className="text-center space-y-3">
              <motion.h1
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="text-hero text-[26px] sm:text-[34px] lg:text-[38px] text-white"
              >
                {matchedBoxes.length === 1 ? (
                  <>
                    Có một người đang{' '}
                    <WavyUnderline color="#F47461" className="text-white">
                      trùng nhịp
                    </WavyUnderline>{' '}
                    với bạn!
                  </>
                ) : (
                  <>
                    Có {matchedBoxes.length} người đang{' '}
                    <WavyUnderline color="#F47461" className="text-white">
                      trùng nhịp
                    </WavyUnderline>{' '}
                    với bạn!
                  </>
                )}
              </motion.h1>

              {/* Match Switcher Pills — Strictly hidden for 1 match, shown ONLY for 2 or 3 matches */}
              {matchedBoxes.length > 1 ? (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: 0.1 }}
                  className="flex justify-center"
                >
                  <div
                    role="tablist"
                    aria-label="Chọn hồ sơ phù hợp"
                    className="inline-flex flex-wrap items-center justify-center gap-1.5 p-1.5 rounded-full bg-white/12 backdrop-blur-md border border-white/22"
                  >
                    {matchedBoxes.map((box, idx) => {
                      const isActive = idx === safeMatchIndex;
                      return (
                        <button
                          key={box.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => setSelectedMatchIndex(idx)}
                          className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full font-display text-[13px] font-extrabold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                            isActive
                              ? 'bg-white text-[#921B3D] shadow-sm'
                              : 'text-white/90 hover:bg-white/14'
                          }`}
                        >
                          <span>{box.code}</span>
                          <span
                            className={`text-[11px] font-semibold ${
                              isActive ? 'text-[#5C5668]' : 'text-white/75'
                            }`}
                          >
                            · {box.overlappingSlots.length} ca
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              ) : null}
            </header>

            {/* Centerpiece Stage: Floating Desktop Glass Badges + Centered White Spotlight Card */}
            <div className="relative max-w-[960px] mx-auto pt-10 sm:pt-11">
              {/* Floating Desktop Trust Badges (hidden below lg to guarantee zero overlap) */}
              <motion.div
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.32, delay: 0.22 }}
                className="hidden lg:flex items-center absolute top-28 left-0 z-10 -rotate-2"
              >
                <Badge variant="glass" size="md" className="px-4 py-2 text-[12.5px]">
                  <Check className="w-3.5 h-3.5 text-[#F47461] stroke-[3]" />
                  <span>Đã xác thực @ftu.edu.vn</span>
                </Badge>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.32, delay: 0.3 }}
                className="hidden lg:flex items-center absolute bottom-12 left-3 z-10 rotate-2"
              >
                {/* Lavender badge strictly uses Deep Ink (#24212D) text */}
                <Badge
                  variant="lavenderStrong"
                  size="md"
                  className="px-4 py-2 text-[12.5px] font-bold shadow-[var(--shadow-glass)]"
                >
                  18 phút · 1 người lạ · 0 áp lực
                </Badge>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.32, delay: 0.26 }}
                className="hidden lg:flex items-center absolute top-24 right-0 z-10 rotate-2"
              >
                <span className="inline-flex items-center px-4 py-2 rounded-full text-[12.5px] font-semibold bg-[#24212D]/78 backdrop-blur-md text-white border border-white/18 shadow-[var(--shadow-glass)]">
                  Ẩn danh đến khi cả hai đồng ý
                </span>
              </motion.div>

              {shieldEnabled ? (
                <motion.div
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.32, delay: 0.34 }}
                  className="hidden lg:flex items-center absolute bottom-16 right-0 z-10 -rotate-2"
                >
                  <Badge variant="glass" size="md" className="px-4 py-2 text-[12.5px]">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#86EFAC]" />
                    <span>Đã ẩn lớp {hiddenClass}</span>
                  </Badge>
                </motion.div>
              ) : null}

              {/* Centered Spotlight Card */}
              <AnimatePresence mode="wait">
                {currentSpotlight ? (
                  <motion.div
                    key={currentSpotlight.id}
                    initial={{ opacity: 0, y: 14, scale: 0.985 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.985 }}
                    transition={{ duration: 0.24, ease: 'easeOut' }}
                    className="relative z-20 max-w-[500px] w-full mx-auto"
                  >
                    <Card
                      variant="spotlight"
                      padding="none"
                      className="pt-12 pb-6 px-5 sm:px-7 text-left"
                    >
                      {/* Overlapping Circular Anonymous Emblem Seal */}
                      <div className="absolute -top-11 left-1/2 -translate-x-1/2">
                        <div className="relative w-[84px] h-[84px] rounded-full p-1 bg-white/30 backdrop-blur-sm shadow-[0_12px_28px_rgba(45,8,20,0.35)]">
                          <div className="relative w-full h-full rounded-full overflow-hidden flex flex-col items-center justify-center border-2 border-white">
                            <div
                              aria-hidden="true"
                              className="absolute inset-0 bg-gradient-to-br from-[#B9A5EF] via-[#F47461]/75 to-[#921B3D]"
                            />
                            <div
                              aria-hidden="true"
                              className="absolute inset-0 bg-white/25 backdrop-blur-[2px]"
                            />
                            <div className="relative z-10 flex flex-col items-center justify-center text-[#24212D]">
                              <EyeOff className="w-4 h-4 mb-0.5 stroke-[2.3]" />
                              <span className="font-display text-[17px] font-extrabold leading-none tracking-tight">
                                {currentSpotlight.code}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Profile Anonymous Identity Header */}
                      <div className="text-center space-y-1.5">
                        <div className="inline-flex items-center justify-center gap-2 flex-wrap">
                          <span className="text-eyebrow text-[#921B3D]">
                            {currentSpotlight.anonName} · Sinh viên FTU
                          </span>
                          <Badge variant="sample" size="sm">
                            Dữ liệu mẫu
                          </Badge>
                        </div>
                        <h2 className="font-display text-[23px] sm:text-[26px] font-extrabold text-[#24212D] leading-snug tracking-[-0.02em]">
                          {currentSpotlight.codename}
                        </h2>
                      </div>

                      {/* Signal Summary Bar (Strict data-driven — NO fake %) */}
                      <div className="mt-5 pt-4 border-t border-[#E8E0D9] flex items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-2 font-display text-[14.5px] font-extrabold text-[#24212D]">
                          <BarChart3 className="w-4 h-4 text-[#921B3D] shrink-0" />
                          <span>
                            {spotlightSignalCount} điểm chung được tìm thấy
                          </span>
                        </div>

                        {currentSpotlight.sharedGoals.length > 0 ? (
                          <Badge variant="verified" size="sm">
                            Tín hiệu mạnh
                          </Badge>
                        ) : (
                          <Badge variant="burgundy" size="sm">
                            Trùng {currentSpotlight.overlappingSlots.length} ca
                          </Badge>
                        )}
                      </div>

                      {/* Staggered Signal Rows (Strictly Lavender / Coral-Soft / Warm Paper — Zero Cobalt Blue) */}
                      <div className="mt-3.5 space-y-2.5">
                        {/* Row 1: Shared Interests or Target Learning Goals (Lavender surface + dark ink text) */}
                        <motion.div
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.22, delay: 0.08 }}
                          className="rounded-[16px] bg-[#EFEAFD] border border-[#DCD2FA] px-3.5 py-3 flex items-center gap-3"
                        >
                          <div className="w-9 h-9 rounded-full bg-[#B9A5EF] text-[#24212D] flex items-center justify-center shrink-0">
                            {currentSpotlight.sharedGoals.length > 0 ? (
                              <Sparkles className="w-4 h-4 stroke-[2.2]" />
                            ) : (
                              <BookOpen className="w-4 h-4 stroke-[2.2]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-display text-[13.5px] font-extrabold text-[#24212D] leading-snug">
                              {currentSpotlight.sharedGoals.length === 1
                                ? `Cùng quan tâm: ${currentSpotlight.sharedGoals[0]}`
                                : currentSpotlight.sharedGoals.length > 1
                                  ? `Chung ${currentSpotlight.sharedGoals.length} chủ đề quan tâm`
                                  : `Chủ đề quan tâm: ${currentSpotlight.learningGoals.join(' · ')}`}
                            </p>
                            <p className="text-[12px] text-[#5C5668] leading-snug mt-0.5">
                              {currentSpotlight.sharedGoals.length > 0
                                ? `Cả hai đều chọn: ${currentSpotlight.sharedGoals.join(' · ')}`
                                : 'Gợi ý sẵn chủ đề để mở lời tự nhiên'}
                            </p>
                          </div>
                        </motion.div>

                        {/* Row 2: Shared Availability Slots (Soft Coral surface + Deep Ink icon on Coral) */}
                        <motion.div
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.22, delay: 0.14 }}
                          className="rounded-[16px] bg-[#FFF1EE] border border-[#FBD3CC] px-3.5 py-3 flex items-center gap-3"
                        >
                          <div className="w-9 h-9 rounded-full bg-[#F47461] text-[#24212D] flex items-center justify-center shrink-0">
                            <Clock className="w-4 h-4 stroke-[2.2]" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-display text-[13.5px] font-extrabold text-[#24212D] leading-snug">
                              {currentSpotlight.overlappingSlots.length} khung giờ
                              trùng nhau
                            </p>
                            <p className="text-[12px] text-[#5C5668] leading-snug mt-0.5">
                              {currentSpotlight.overlappingSlots
                                .map((s) => s.shortLabel)
                                .join(' · ')}
                            </p>
                          </div>
                        </motion.div>

                        {/* Row 3: Mutual FTU Connections (Only shown if actually present on matched profile) */}
                        {currentSpotlight.layer2?.mutualCount > 0 ? (
                          <motion.div
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.22, delay: 0.2 }}
                            className="rounded-[16px] bg-[#FBF8F4] border border-[#E8E0D9] px-3.5 py-3 flex items-center gap-3"
                          >
                            <div className="w-9 h-9 rounded-full bg-[#24212D] text-white flex items-center justify-center shrink-0">
                              <Users className="w-4 h-4 stroke-[2.2]" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-display text-[13.5px] font-extrabold text-[#24212D] leading-snug">
                                {currentSpotlight.layer2.mutualCount} bạn chung tại
                                FTU
                              </p>
                              <p className="text-[12px] text-[#6E6878] leading-snug mt-0.5">
                                {formatMutualSummary(currentSpotlight.layer2)}
                              </p>
                            </div>
                          </motion.div>
                        ) : null}
                      </div>

                      {/* Prominent Primary CTA -> Opens preserved 3-question Mini-game + 3D Flip Modal */}
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.24, delay: 0.24 }}
                        className="mt-5"
                      >
                        <Button
                          variant="primary"
                          size="lg"
                          radius="lg"
                          fullWidth
                          onClick={() => handleOpenBox(currentSpotlight)}
                          className="font-display font-extrabold text-[15.5px]"
                        >
                          <span>Khám phá người này</span>
                          <ArrowRight className="w-4.5 h-4.5 shrink-0 stroke-[2.4]" />
                        </Button>
                      </motion.div>
                    </Card>
                  </motion.div>
                ) : null}
              </AnimatePresence>

              {/* Mobile & Tablet Stacked Trust Badges (< lg — Zero overlap) */}
              <div className="flex lg:hidden flex-wrap items-center justify-center gap-2 mt-5">
                <Badge variant="glass" size="sm">
                  <Check className="w-3 h-3 text-[#F47461] stroke-[3]" />
                  <span>Đã xác thực @ftu.edu.vn</span>
                </Badge>
                <Badge variant="lavenderStrong" size="sm">
                  18 phút · 1 người lạ · 0 áp lực
                </Badge>
                {shieldEnabled ? (
                  <Badge variant="glass" size="sm">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#86EFAC]" />
                    <span>Đã ẩn lớp {hiddenClass}</span>
                  </Badge>
                ) : null}
              </div>

              {/* Privacy Reassurance Footer Copy */}
              <p className="text-center text-[12.5px] text-white/80 mt-5 px-4">
                Tên thật, ảnh và mạng xã hội chỉ mở khi cả hai cùng đồng ý sau
                buổi gặp.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Preserved Modal Mini-game: 3 Quick Questions + Dynamic 3D Flip Reveal */}
      <AnimatePresence>
        {activeMatch ? (
          <motion.div
            key="minigame-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#24212D]/65 backdrop-blur-sm flex items-center justify-center p-4"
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
                  className={`w-full min-h-[395px] backface-hidden bg-white rounded-[28px] p-6 border border-[#E8E0D9] shadow-2xl space-y-5 text-[#24212D] ${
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
                        <Badge variant="burgundy" size="sm">
                          <Zap className="w-3 h-3" />
                          <span>Câu hỏi nhanh</span>
                        </Badge>
                        <h3 className="font-display text-[15.5px] font-extrabold text-[#24212D] mt-1">
                          {activeMatch.anonName} · {activeMatch.codename}
                        </h3>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleCloseModal}
                      aria-label="Đóng hộp thoại"
                      className="w-8 h-8 rounded-full bg-[#FBF8F4] hover:bg-[#FBF0F3] text-[#5C5668] hover:text-[#921B3D] border border-[#E8E0D9] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* 3-Step Question Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[12px] font-bold">
                      <span className="text-[#921B3D]">
                        Câu {safeQuestionIndex + 1}/{DEBATE_QUESTIONS.length} ·{' '}
                        {currentQuestion.topic}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {DEBATE_QUESTIONS.map((q, idx) => (
                        <div
                          key={q.id}
                          className="h-1.5 rounded-full bg-[#E8E0D9] overflow-hidden"
                        >
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              idx <= safeQuestionIndex
                                ? 'w-full bg-[#921B3D]'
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
                      <h4 className="font-display text-[18.5px] font-extrabold text-[#24212D] leading-snug py-1">
                        {currentQuestion.question}
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {[currentQuestion.optionA, currentQuestion.optionB].map(
                          (opt, idx) => (
                            <motion.button
                              key={opt.id}
                              type="button"
                              disabled={
                                isFlipped || Boolean(answers[currentQuestion.id])
                              }
                              whileHover={{ scale: 1.015 }}
                              whileTap={{ scale: 0.97 }}
                              onClick={() =>
                                handleSelectOption(currentQuestion.id, opt)
                              }
                              className="text-left p-4 rounded-[18px] bg-[#FBF8F4] hover:bg-[#FBF0F3] border border-[#E8E0D9] hover:border-[#921B3D] disabled:opacity-60 disabled:cursor-default transition-all cursor-pointer space-y-1.5 group"
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#921B3D] bg-white px-2 py-0.5 rounded-md border border-[#EFD2DB]">
                                  Lựa chọn {idx === 0 ? 'A' : 'B'}
                                </span>
                                <ArrowRight className="w-4 h-4 text-[#921B3D] opacity-0 group-hover:opacity-100 transition-opacity" />
                              </div>
                              <p className="font-display text-[15px] font-extrabold text-[#24212D] group-hover:text-[#921B3D]">
                                {opt.label}
                              </p>
                              <p className="text-[12px] text-[#5C5668] leading-relaxed">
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
                  className={`absolute inset-0 backface-hidden bg-gradient-to-br from-white via-[#FBF8F4] to-[#EFEAFD]/60 rounded-[28px] p-6 border border-[#E8E0D9] shadow-2xl flex flex-col justify-between text-center text-[#24212D] ${
                    !isFlipped ? 'pointer-events-none' : ''
                  }`}
                >
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleCloseModal}
                      aria-label="Đóng hộp thoại"
                      className="w-8 h-8 rounded-full bg-white hover:bg-[#FBF0F3] text-[#5C5668] hover:text-[#921B3D] border border-[#E8E0D9] flex items-center justify-center transition-colors cursor-pointer"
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

                    <div className="flex justify-center">
                      <Badge variant="burgundy" size="md">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Kết quả tương thích</span>
                      </Badge>
                    </div>

                    <h3 className="font-display text-[28px] font-extrabold text-[#24212D] tracking-tight">
                      Độ phù hợp{' '}
                      <span className="text-[#921B3D]">
                        {computedResult.score}%
                      </span>
                    </h3>

                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                      <Badge variant="sample" size="sm">
                        Trùng {activeMatch.overlappingSlots.length} ca
                      </Badge>
                      <Badge variant="sample" size="sm">
                        Chung {activeMatch.sharedGoals.length} chủ đề
                      </Badge>
                      <Badge variant="lavender" size="sm">
                        Đồng quan điểm {computedResult.debateMatches}/3 câu
                      </Badge>
                    </div>

                    <p className="text-[13px] text-[#5C5668] max-w-sm mx-auto leading-relaxed">
                      Trùng lịch{' '}
                      <strong className="text-[#921B3D]">
                        {activeMatch.overlappingSlots
                          .map((s) => s.compactLabel)
                          .join(' & ')}
                      </strong>{' '}
                      với{' '}
                      <strong className="text-[#24212D]">
                        {activeMatch.anonName}
                      </strong>
                      .
                    </p>
                  </div>

                  <Button
                    variant="primary"
                    size="lg"
                    radius="lg"
                    fullWidth
                    onClick={handleUnlockClick}
                    className="font-display font-extrabold text-[15px]"
                  >
                    <Unlock className="w-4 h-4 shrink-0" />
                    <span>Mở danh tính cơ bản</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.div>
  );
}
