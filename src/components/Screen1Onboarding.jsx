import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Mail,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Shield,
  ChevronDown,
  ArrowRight,
  Check,
  EyeOff,
  Sparkles,
  Lock,
  Radio,
  Layers,
  RefreshCw,
  GraduationCap,
} from 'lucide-react';
import { DEMO_EMAIL, FTU_CLASSES, VOUCHED_FRIENDS } from '../data/demoData';
import { isValidFtuEmail } from '../utils/liveValidation';
import {
  Badge,
  Button,
  Card,
  NodeConstellation,
  SignalPair,
  WavyUnderline,
} from './ui';
import { BRAND_SLOGAN } from './ui/BrandLogo';
import {
  DURATION,
  EASE_STANDARD,
  SPRING_POP,
  SPRING_TOGGLE,
  getStaggerContainer,
  getStaggerItem,
} from '../utils/motion';

const FTU_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@ftu\.edu\.vn$/i;

// High-contrast avatar treatments aligned with the approved palette
// Coral uses Deep Ink text (5.6:1); Deep Ink uses white text (15.7:1)
const FRIEND_AVATAR_STYLES = [
  'bg-[#F47461] text-[#24212D]',
  'bg-[#24212D] text-white',
];

export default function Screen1Onboarding({
  mode = 'demo',
  modeLocked = false,
  onSelectMode,
  liveStatus = null,
  onRefreshLiveStatus,
  liveParticipant = null,
  onClearLiveToken,
  onGoToLiveStep3,
  email,
  setEmail,
  adminClass = '',
  setAdminClass,
  shieldEnabled,
  setShieldEnabled,
  hiddenClass,
  setHiddenClass,
  onContinue,
}) {
  const emailInputRef = useRef(null);
  const dropdownRef = useRef(null);
  const myClassDropdownRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();
  const [nudgeMessage, setNudgeMessage] = useState('');
  const [isClassMenuOpen, setIsClassMenuOpen] = useState(false);
  const [isMyClassMenuOpen, setIsMyClassMenuOpen] = useState(false);

  const isLive = mode === 'live';
  const isLiveLocked = isLive && Boolean(liveParticipant);
  const isLiveUnavailable =
    isLive && !isLiveLocked && !liveStatus?.loading && !liveStatus?.open;
  const isLiveRegistrationClosed =
    isLive &&
    !isLiveLocked &&
    Boolean(liveStatus?.open) &&
    !liveStatus?.registrationOpen;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsClassMenuOpen(false);
      }
      if (
        myClassDropdownRef.current &&
        !myClassDropdownRef.current.contains(event.target)
      ) {
        setIsMyClassMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const trimmedEmail = email.trim();
  const isEmailValid = isLive
    ? isValidFtuEmail(email)
    : FTU_EMAIL_REGEX.test(trimmedEmail);
  const showInvalidHint = !isLiveLocked && trimmedEmail.length > 0 && !isEmailValid;

  const handleQuickFill = () => {
    setEmail(DEMO_EMAIL);
    setNudgeMessage('');
  };

  const handleContinueClick = () => {
    if (isLiveLocked) {
      setNudgeMessage('');
      onContinue();
      return;
    }

    if (isLive && (!liveStatus?.open || !liveStatus?.registrationOpen)) {
      setNudgeMessage(
        liveStatus?.open
          ? 'Hiện không trong thời gian mở đăng ký Live.'
          : 'Live chưa mở. Vui lòng chờ host mở phiên hoặc chuyển sang chế độ Demo.'
      );
      return;
    }

    if (!isEmailValid) {
      setNudgeMessage(
        isLive
          ? 'Vui lòng nhập email sinh viên @ftu.edu.vn hợp lệ.'
          : 'Vui lòng nhập email @ftu.edu.vn hoặc chọn dùng email mẫu.'
      );
      emailInputRef.current?.focus();
      return;
    }

    if (isLive && !adminClass) {
      setNudgeMessage('Vui lòng chọn lớp hành chính của bạn để áp dụng Lá chắn hai chiều.');
      return;
    }

    setNudgeMessage('');
    onContinue();
  };

  const heroContainer = getStaggerContainer(0.055, 0.02);
  const heroItem = getStaggerItem(Boolean(prefersReducedMotion), 10);

  return (
    <div className="space-y-5">
      {/* Editorial Hero Section + Signal & Orbit Connection Illustration */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
        <motion.div
          variants={heroContainer}
          initial="hidden"
          animate="visible"
          className="lg:col-span-7 space-y-2.5"
        >
          <motion.p
            variants={heroItem}
            className="inline-flex items-center gap-2 font-display text-[12px] sm:text-[12.5px] font-bold tracking-[0.02em] text-[#921B3D]"
          >
            <span
              aria-hidden="true"
              className="w-2 h-2 rounded-full bg-[#F47461] shrink-0"
            />
            <span>{BRAND_SLOGAN}</span>
          </motion.p>

          <motion.h1
            variants={heroItem}
            className="text-hero text-[30px] sm:text-[36px] lg:text-[40px] text-[#24212D]"
          >
            Kết nối với những người
            <br className="hidden sm:block" /> bạn{' '}
            <WavyUnderline color="#F47461" className="text-[#921B3D]">
              chưa từng gặp.
            </WavyUnderline>
          </motion.h1>

          <motion.p
            variants={heroItem}
            className="text-[14.5px] sm:text-[15px] text-[#5C5668] leading-relaxed max-w-[530px]"
          >
            Một cuộc trò chuyện 18 phút với một sinh viên FTU ẩn danh, trùng chủ
            đề và trùng lịch với bạn. Không cần biết trước đối phương là ai.
          </motion.p>
        </motion.div>

        {/* Expressive SignalPair + Orbital Rings Hero Graphic */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: DURATION.reveal, delay: 0.08, ease: EASE_STANDARD }}
          className="lg:col-span-5 flex justify-center lg:justify-end"
        >
          <div className="relative w-full max-w-[330px] h-[148px] sm:h-[164px] flex items-center justify-center">
            {/* Concentric connection orbits */}
            <svg
              aria-hidden="true"
              viewBox="0 0 340 190"
              fill="none"
              className="pointer-events-none absolute inset-0 w-full h-full select-none"
            >
              {/* Left student orbit rings */}
              <circle
                cx="116"
                cy="98"
                r="42"
                stroke="#921B3D"
                strokeOpacity="0.22"
                strokeWidth="1.25"
              />
              <circle
                cx="116"
                cy="98"
                r="66"
                stroke="#921B3D"
                strokeOpacity="0.14"
                strokeWidth="1.15"
              />
              <circle
                cx="116"
                cy="98"
                r="88"
                stroke="#B9A5EF"
                strokeOpacity="0.45"
                strokeWidth="1.1"
                strokeDasharray="4 6"
                className={prefersReducedMotion ? '' : 'ftu-orbit-slow'}
              />

              {/* Right anonymous student orbit rings */}
              <circle
                cx="224"
                cy="98"
                r="42"
                stroke="#F47461"
                strokeOpacity="0.32"
                strokeWidth="1.25"
              />
              <circle
                cx="224"
                cy="98"
                r="66"
                stroke="#F47461"
                strokeOpacity="0.18"
                strokeWidth="1.15"
              />
              <circle
                cx="224"
                cy="98"
                r="88"
                stroke="#F47461"
                strokeOpacity="0.12"
                strokeWidth="1.1"
                strokeDasharray="4 6"
                className={prefersReducedMotion ? '' : 'ftu-orbit-slow-reverse'}
              />

              {/* Dotted sync bridge connecting the two nodes */}
              <line
                x1="116"
                y1="98"
                x2="224"
                y2="98"
                stroke="#24212D"
                strokeOpacity="0.32"
                strokeWidth="1.5"
                strokeDasharray="3 5"
              />

              {/* Center lavender resonance halo */}
              <circle
                cx="170"
                cy="98"
                r="18"
                fill="#B9A5EF"
                fillOpacity="0.35"
                className={prefersReducedMotion ? '' : 'ftu-node-twinkle'}
              />
              <circle cx="170" cy="98" r="5" fill="#24212D" />

              {/* Decorative orbital anchor dots */}
              <circle
                cx="62"
                cy="40"
                r="3.5"
                fill="#921B3D"
                className={prefersReducedMotion ? '' : 'ftu-node-twinkle'}
              />
              <circle
                cx="282"
                cy="158"
                r="3.5"
                fill="#F47461"
                className={prefersReducedMotion ? '' : 'ftu-node-twinkle'}
              />
            </svg>

            {/* Floating micro-pill (ambient float paused automatically when reduced motion is preferred) */}
            <motion.div
              animate={prefersReducedMotion ? undefined : { y: [0, -3.5, 0] }}
              transition={
                prefersReducedMotion
                  ? undefined
                  : { duration: 4.6, repeat: Infinity, ease: 'easeInOut' }
              }
              className="absolute top-1.5 right-3 sm:right-2 -rotate-2 z-10"
            >
              <Badge
                variant="ink"
                size="md"
                className="font-display font-bold shadow-[var(--shadow-card)]"
              >
                18 phút, không ngại
              </Badge>
            </motion.div>

            {/* Overlapping SignalPair representing two students connecting */}
            <div className="relative z-10 flex items-center justify-center">
              <SignalPair
                leftLabel="Bạn"
                rightLabel="Ẩn số"
                size="md"
                animated
                className="drop-shadow-sm"
              />
            </div>
          </div>
        </motion.div>
      </section>

      {/* FR-01: Mode Selector (Demo default vs. Live Showcase) */}
      <section aria-label="Chọn chế độ trải nghiệm" className="space-y-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={modeLocked}
            aria-pressed={!isLive}
            onClick={() => {
              if (!modeLocked && onSelectMode) {
                setNudgeMessage('');
                onSelectMode('demo');
              }
            }}
            className={`text-left rounded-[20px] p-4 border transition-[background-color,border-color,box-shadow] duration-150 flex items-start gap-3 ${
              !isLive
                ? 'bg-white border-[#921B3D] ring-2 ring-[#921B3D]/15 shadow-[var(--shadow-card)]'
                : 'bg-[#FBF8F4]/90 border-[#E8E0D9] hover:border-[#921B3D]/40'
            } ${modeLocked ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'}`}
          >
            <span
              className={`w-9 h-9 rounded-[12px] flex items-center justify-center shrink-0 ${
                !isLive
                  ? 'bg-[#921B3D] text-white'
                  : 'bg-white text-[#5C5668] border border-[#E8E0D9]'
              }`}
            >
              <Layers className="w-4.5 h-4.5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-[15px] font-extrabold text-[#24212D]">
                  Demo
                </span>
                <Badge variant={!isLive ? 'burgundy' : 'sample'} size="sm">
                  Mặc định
                </Badge>
              </div>
              <p className="text-[12.5px] text-[#5C5668] leading-snug mt-1">
                Trải nghiệm mẫu, có AI. Dữ liệu minh họa trong trình duyệt.
              </p>
            </div>
          </button>

          <button
            type="button"
            disabled={modeLocked}
            aria-pressed={isLive}
            onClick={() => {
              if (!modeLocked && onSelectMode) {
                setNudgeMessage('');
                onSelectMode('live');
              }
            }}
            className={`text-left rounded-[20px] p-4 border transition-[background-color,border-color,box-shadow] duration-150 flex items-start gap-3 ${
              isLive
                ? 'bg-white border-[#921B3D] ring-2 ring-[#921B3D]/15 shadow-[var(--shadow-card)]'
                : 'bg-[#FBF8F4]/90 border-[#E8E0D9] hover:border-[#921B3D]/40'
            } ${modeLocked ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'}`}
          >
            <span
              className={`w-9 h-9 rounded-[12px] flex items-center justify-center shrink-0 ${
                isLive
                  ? 'bg-[#921B3D] text-white'
                  : 'bg-white text-[#5C5668] border border-[#E8E0D9]'
              }`}
            >
              <Radio className="w-4.5 h-4.5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-[15px] font-extrabold text-[#24212D]">
                  Live Showcase
                </span>
                <Badge variant={isLive ? 'verified' : 'sample'} size="sm">
                  Người thật
                </Badge>
              </div>
              <p className="text-[12.5px] text-[#5C5668] leading-snug mt-1">
                Đăng ký thật, gặp bạn cùng lớp trong buổi showcase.
              </p>
            </div>
          </button>
        </div>

        {modeLocked ? (
          <p className="text-[12px] text-[#6E6878] flex items-center gap-1.5 px-1">
            <Lock className="w-3.5 h-3.5 text-[#921B3D] shrink-0" />
            <span>
              Chế độ đang được khóa cho phiên này. Bấm &ldquo;Đặt lại demo&rdquo;
              ở góc trên phải nếu muốn đổi chế độ.
            </span>
          </p>
        ) : null}
      </section>

      {/* Live Mode Status Notices (Never fall back to fake data if Live is unavailable) */}
      {isLive && liveStatus?.loading ? (
        <Card variant="paper" padding="md" className="text-center py-8 space-y-2">
          <p className="font-display text-[15px] font-bold text-[#24212D]">
            Đang kiểm tra trạng thái Live Showcase...
          </p>
          <p className="text-[12.5px] text-[#6E6878]">
            Kết nối tới hệ thống lớp showcase.
          </p>
        </Card>
      ) : null}

      {isLiveUnavailable ? (
        <Card
          variant="paper"
          padding="md"
          className="border-[#FECDD3] bg-[#FFF1F2]/70 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-[14px] bg-white border border-[#FECDD3] text-[#BE123C] flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </span>
              <div className="space-y-1">
                <h2 className="font-display text-[17px] font-extrabold text-[#24212D]">
                  Live chưa mở
                </h2>
                <p className="text-[13px] text-[#5C5668] leading-relaxed">
                  Phiên Live Showcase hiện chưa mở đăng ký hoặc backend chưa được
                  cấu hình. Hệ thống không dùng dữ liệu giả ở chế độ Live — bạn
                  có thể thử lại sau hoặc chuyển sang chế độ Demo.
                </p>
              </div>
            </div>

            {onRefreshLiveStatus ? (
              <Button
                variant="outline"
                size="sm"
                radius="pill"
                onClick={onRefreshLiveStatus}
                className="self-start sm:self-center shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                <span>Kiểm tra lại</span>
              </Button>
            ) : null}
          </div>
        </Card>
      ) : null}

      {isLiveLocked ? (
        <Card
          variant="paper"
          padding="md"
          className="border-[#BBF7D0] bg-[#ECFDF3]/75 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-[14px] bg-white border border-[#BBF7D0] text-[#15803D] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </span>
              <div className="space-y-0.5">
                <p className="text-eyebrow text-[#15803D]">
                  Đã nhận diện qua mã truy cập trình duyệt
                </p>
                <h2 className="font-display text-[16.5px] font-extrabold text-[#24212D]">
                  Hồ sơ đã được xác nhận và không thể tự thay đổi
                </h2>
                <p className="text-[12.5px] text-[#5C5668]">
                  {liveParticipant.fullName} · {liveParticipant.emailMasked} ·{' '}
                  {liveParticipant.adminClass}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onGoToLiveStep3 ? (
                <Button
                  variant="primary"
                  size="sm"
                  radius="pill"
                  onClick={onGoToLiveStep3}
                >
                  <span>Tới Bước 3 (Chờ ghép cặp)</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </Button>
              ) : null}
              {onClearLiveToken ? (
                <button
                  type="button"
                  onClick={onClearLiveToken}
                  className="text-[12px] font-semibold text-[#5C5668] hover:text-[#921B3D] underline underline-offset-2 px-2 py-1 cursor-pointer"
                >
                  Xóa mã khỏi thiết bị này
                </button>
              ) : null}
            </div>
          </div>
        </Card>
      ) : null}

      {isLive && liveStatus?.open && !isLiveLocked && liveStatus?.cohort ? (
        <div className="rounded-[16px] bg-[#EFEAFD] border border-[#DCD2FA] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
          <div className="flex items-center gap-2 text-[#24212D] font-semibold">
            <GraduationCap className="w-4 h-4 text-[#921B3D] shrink-0" />
            <span>
              Lớp showcase: <strong>{liveStatus.cohort.name}</strong> (
              {liveStatus.cohort.major} · {liveStatus.cohort.cohort})
            </span>
          </div>
          <Badge
            variant={liveStatus.registrationOpen ? 'verified' : 'warning'}
            size="sm"
          >
            {liveStatus.registrationOpen
              ? 'Đang mở đăng ký'
              : 'Đã đóng đăng ký'}
          </Badge>
        </div>
      ) : null}

      {/* Main Two-Column Asymmetric Bento Grid (hidden when Live is unavailable & user not registered) */}
      {!isLiveUnavailable && !(isLive && liveStatus?.loading) ? (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* LEFT COLUMN (7 cols): 01 Identity Verification + 02 Community Verification (Demo) or My Admin Class (Live) */}
        <div className="lg:col-span-7 space-y-5">
          {/* 01 · FTU Email Authentication Card */}
          <Card variant="paper" padding="md" className="space-y-3.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label
                htmlFor="ftu-email-input"
                className="text-eyebrow text-[#921B3D]"
              >
                01 · Xác thực danh tính
              </label>
              {!isEmailValid ? (
                <Badge variant="sample" size="sm">
                  @ftu.edu.vn
                </Badge>
              ) : null}
            </div>

            {/* Single refined input wrapper with inline verified pill (stable min-height prevents layout shifts) */}
            <div
              className={`min-h-[48px] flex flex-col sm:flex-row sm:items-center gap-2 rounded-[16px] px-3.5 py-2 border transition-[border-color,background-color,box-shadow] duration-150 ${
                isLiveLocked
                  ? 'bg-[#FBF8F4] border-[#BBF7D0]'
                  : isEmailValid
                    ? 'bg-white border-[#15803D]/55 ring-4 ring-[#15803D]/10'
                    : showInvalidHint
                      ? 'bg-white border-[#BE123C]/65 ring-4 ring-[#BE123C]/10'
                      : 'bg-[#FBF8F4] border-[#E8E0D9] focus-within:bg-white focus-within:border-[#921B3D] focus-within:ring-4 focus-within:ring-[#921B3D]/12'
              }`}
            >
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <Mail
                  className={`w-4.5 h-4.5 shrink-0 ${
                    isEmailValid || isLiveLocked
                      ? 'text-[#15803D]'
                      : showInvalidHint
                        ? 'text-[#BE123C]'
                        : 'text-[#921B3D]'
                  }`}
                />
                <input
                  ref={emailInputRef}
                  id="ftu-email-input"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  disabled={isLiveLocked || isLiveRegistrationClosed}
                  value={isLiveLocked ? liveParticipant.emailMasked : email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (nudgeMessage) setNudgeMessage('');
                  }}
                  placeholder="ten.sinhvien@ftu.edu.vn"
                  className="w-full min-w-0 bg-transparent text-[15px] font-semibold text-[#24212D] placeholder:text-[#6E6878]/80 placeholder:font-normal outline-none py-0.5 disabled:opacity-75"
                />
              </div>

              {isEmailValid || isLiveLocked ? (
                <motion.div
                  key="email-valid-badge"
                  initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.84 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={prefersReducedMotion ? { duration: 0.1 } : SPRING_POP}
                  className="self-start sm:self-center shrink-0"
                >
                  <Badge variant="verified" size="sm">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {isLive ? 'Định danh @ftu.edu.vn' : 'Đã xác thực @ftu.edu.vn'}
                    </span>
                  </Badge>
                </motion.div>
              ) : showInvalidHint ? (
                <motion.span
                  key="email-invalid-icon"
                  initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: DURATION.fast }}
                  className="shrink-0 hidden sm:inline-flex"
                >
                  <AlertCircle className="w-5 h-5 text-[#BE123C]" />
                </motion.span>
              ) : null}
            </div>

            {showInvalidHint ? (
              <motion.p
                initial={prefersReducedMotion ? false : { opacity: 0, y: -3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: DURATION.fast, ease: EASE_STANDARD }}
                className="text-[12.5px] font-semibold text-[#BE123C] flex items-center gap-1.5"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Vui lòng dùng email có đuôi @ftu.edu.vn.</span>
              </motion.p>
            ) : null}

            {/* Compact helper + Quick-fill sample trigger (Demo ONLY — hidden in Live) */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <p className="text-[12.5px] text-[#6E6878]">
                {isLive
                  ? 'Một email chỉ đăng ký được một hồ sơ duy nhất (không dùng OTP).'
                  : 'Chỉ email trường mới vào được cộng đồng này.'}
              </p>
              {!isLive ? (
                <Button
                  variant="soft"
                  size="xs"
                  radius="pill"
                  onClick={handleQuickFill}
                  title={`Điền nhanh email mẫu: ${DEMO_EMAIL}`}
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>Dùng email mẫu</span>
                </Button>
              ) : null}
            </div>
          </Card>

          {/* 02 · Demo: FTU Community Verification (Mock) | Live: Required Student's Own Admin Class */}
          {!isLive ? (
            <Card variant="lavender" padding="md" className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-eyebrow text-[#24212D]">
                    02 · Cộng đồng FTU xác nhận
                  </h2>
                  <p className="text-[12.5px] text-[#5C5668] mt-1">
                    Xác nhận từ bạn chung giúp tăng độ tin cậy cho hồ sơ.
                  </p>
                </div>
                <Badge variant="lavenderStrong" size="sm">
                  2 xác nhận mẫu
                </Badge>
              </div>

              <div className="divide-y divide-[#DCD2FA]">
                {VOUCHED_FRIENDS.map((friend, index) => (
                  <div
                    key={friend.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 py-3 first:pt-1 last:pb-0.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center font-display text-[13px] font-extrabold shrink-0 ${
                          FRIEND_AVATAR_STYLES[index % FRIEND_AVATAR_STYLES.length]
                        }`}
                      >
                        {friend.initials}
                      </div>
                      <div className="min-w-0">
                        <p className="font-display text-[14.5px] font-bold text-[#24212D] leading-snug">
                          {friend.name}
                        </p>
                        <p className="text-[12px] text-[#5C5668] leading-snug mt-0.5">
                          <span className="font-semibold text-[#24212D]">
                            {friend.cohort}
                          </span>{' '}
                          · {friend.relation}
                        </p>
                      </div>
                    </div>

                    <Badge
                      variant="verified"
                      size="sm"
                      title="Dữ liệu mẫu đã xác nhận"
                      className="self-start sm:self-center ml-[52px] sm:ml-0 shrink-0"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Đã xác nhận · Dữ liệu mẫu</span>
                    </Badge>
                  </div>
                ))}
              </div>
            </Card>
          ) : (
            <Card variant="lavender" padding="md" className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label
                    htmlFor="my-admin-class-trigger"
                    className="text-eyebrow text-[#24212D] block"
                  >
                    02 · Lớp hành chính của bạn (Bắt buộc)
                  </label>
                  <p className="text-[12.5px] text-[#5C5668] mt-1">
                    Dùng để hệ thống áp dụng Lá chắn ẩn hai chiều khi ghép cặp
                    (không hiển thị công khai).
                  </p>
                </div>
                <Badge variant="lavenderStrong" size="sm">
                  Bắt buộc
                </Badge>
              </div>

              <div ref={myClassDropdownRef} className="relative">
                <button
                  id="my-admin-class-trigger"
                  type="button"
                  disabled={isLiveLocked || isLiveRegistrationClosed}
                  aria-haspopup="listbox"
                  aria-expanded={isMyClassMenuOpen}
                  onClick={() => setIsMyClassMenuOpen((prev) => !prev)}
                  className="w-full flex items-center justify-between gap-2 rounded-[14px] bg-white border border-[#DCD2FA] hover:border-[#921B3D]/55 px-4 py-3 text-[14px] font-semibold text-[#24212D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#921B3D]/40 cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed transition-colors duration-150"
                >
                  <span className={adminClass ? 'text-[#24212D]' : 'text-[#6E6878] font-normal'}>
                    {adminClass || 'Chọn lớp hành chính của bạn...'}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#921B3D] shrink-0 transition-transform duration-150 ${
                      isMyClassMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {isMyClassMenuOpen && !isLiveLocked ? (
                    <motion.ul
                      role="listbox"
                      aria-label="Danh sách lớp hành chính của bạn"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: DURATION.fast, ease: 'easeOut' }}
                      className="mt-1.5 rounded-[14px] bg-white border border-[#DCD2FA] shadow-xl p-1.5 space-y-0.5"
                    >
                      {FTU_CLASSES.map((cls) => {
                        const isSelected = cls === adminClass;
                        return (
                          <li key={cls} role="option" aria-selected={isSelected}>
                            <button
                              type="button"
                              onClick={() => {
                                if (setAdminClass) setAdminClass(cls);
                                setIsMyClassMenuOpen(false);
                                if (nudgeMessage) setNudgeMessage('');
                              }}
                              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-[10px] text-[13.5px] font-semibold text-left transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-[#921B3D] text-white'
                                  : 'text-[#24212D] hover:bg-[#FBF0F3]'
                              }`}
                            >
                              <span>{cls}</span>
                              {isSelected ? (
                                <Check className="w-4 h-4 text-white shrink-0 stroke-[2.5]" />
                              ) : null}
                            </button>
                          </li>
                        );
                      })}
                    </motion.ul>
                  ) : null}
                </AnimatePresence>
              </div>
            </Card>
          )}
        </div>

        {/* RIGHT COLUMN (5 cols): Visually Distinct Deep Ink Privacy Panel + Coral Continue CTA */}
        <div className="lg:col-span-5">
          <Card
            variant="ink"
            padding="md"
            className="overflow-hidden flex flex-col justify-between gap-4"
          >
            {/* Subtle orbital lines tucked cleanly in top-right corner */}
            <NodeConstellation
              tone="ink"
              className="absolute -top-4 -right-4 w-36 h-36 opacity-75"
            />

            <div className="relative z-10 space-y-4">
              {/* Eyebrow & Shield icon */}
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-[#921B3D] text-white flex items-center justify-center shrink-0 shadow-sm">
                  {shieldEnabled ? (
                    <ShieldCheck className="w-4 h-4" />
                  ) : (
                    <Shield className="w-4 h-4" />
                  )}
                </span>
                <span className="text-eyebrow text-white/80">
                  Quyền riêng tư của bạn
                </span>
              </div>

              {/* Privacy Switch Row */}
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <h2 className="font-display text-[18.5px] sm:text-[19.5px] font-extrabold text-white leading-snug">
                    Ẩn hồ sơ với người cùng lớp
                  </h2>
                  <p className="text-[12.5px] text-white/75 leading-relaxed">
                    Chủ động giới hạn người có thể xem hồ sơ của bạn.
                  </p>
                </div>

                {/* Tactile Coral Toggle Switch */}
                <button
                  type="button"
                  role="switch"
                  disabled={isLiveLocked || isLiveRegistrationClosed}
                  aria-checked={shieldEnabled}
                  aria-label="Bật hoặc tắt tính năng ẩn hồ sơ với người cùng lớp"
                  onClick={() => setShieldEnabled(!shieldEnabled)}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors duration-200 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47461] focus-visible:ring-offset-2 focus-visible:ring-offset-[#24212D] ${
                    shieldEnabled ? 'bg-[#F47461]' : 'bg-white/20'
                  }`}
                >
                  <motion.span
                    initial={false}
                    animate={{ x: shieldEnabled ? 20 : 0 }}
                    transition={SPRING_TOGGLE}
                    className="inline-block h-5 w-5 rounded-full bg-white shadow-sm"
                  />
                </button>
              </div>

              {/* Expandable Class Selector & Notice */}
              <AnimatePresence initial={false}>
                {shieldEnabled ? (
                  <motion.div
                    key="shield-dropdown"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: DURATION.base, ease: EASE_STANDARD }}
                    className="space-y-3.5 overflow-visible"
                  >
                    <div className="space-y-2">
                      <label
                        htmlFor="hidden-class-trigger"
                        className="block text-[12px] font-semibold text-white/80"
                      >
                        Chọn lớp muốn ẩn hồ sơ với
                      </label>

                      <div ref={dropdownRef} className="relative">
                        <button
                          id="hidden-class-trigger"
                          type="button"
                          disabled={isLiveLocked || isLiveRegistrationClosed}
                          aria-haspopup="listbox"
                          aria-expanded={isClassMenuOpen}
                          onClick={() => setIsClassMenuOpen((prev) => !prev)}
                          className="w-full flex items-center justify-between gap-2 rounded-[14px] bg-[#2F2B3B] border border-white/15 hover:border-[#F47461]/60 px-4 py-3 text-[14px] font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47461] cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed transition-colors duration-150"
                        >
                          <span className="truncate">{hiddenClass}</span>
                          <ChevronDown
                            className={`w-4 h-4 text-[#F47461] shrink-0 transition-transform duration-150 ${
                              isClassMenuOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>

                        <AnimatePresence>
                          {isClassMenuOpen ? (
                            <motion.ul
                              role="listbox"
                              aria-label="Danh sách mã lớp hành chính"
                              initial={{ opacity: 0, y: -4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -4 }}
                              transition={{ duration: DURATION.fast, ease: 'easeOut' }}
                              className="mt-1.5 rounded-[14px] bg-[#2F2B3B] border border-white/18 shadow-2xl p-1.5 space-y-0.5"
                            >
                              {FTU_CLASSES.map((cls) => {
                                const isSelected = cls === hiddenClass;
                                return (
                                  <li
                                    key={cls}
                                    role="option"
                                    aria-selected={isSelected}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setHiddenClass(cls);
                                        setIsClassMenuOpen(false);
                                      }}
                                      className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-[10px] text-[13.5px] font-semibold text-left transition-colors cursor-pointer ${
                                        isSelected
                                          ? 'bg-[#F47461] text-[#24212D]'
                                          : 'text-white/90 hover:bg-white/10'
                                      }`}
                                    >
                                      <span>{cls}</span>
                                      {isSelected ? (
                                        <Check className="w-4 h-4 text-[#24212D] shrink-0 stroke-[2.5]" />
                                      ) : null}
                                    </button>
                                  </li>
                                );
                              })}
                            </motion.ul>
                          ) : null}
                        </AnimatePresence>
                      </div>
                    </div>

                    <div className="rounded-[16px] bg-[#921B3D]/28 border border-[#F47461]/30 p-3.5 flex items-start gap-2.5 text-[12.5px] text-white/90">
                      <EyeOff className="w-4 h-4 text-[#F47461] shrink-0 mt-0.5" />
                      <p className="leading-relaxed">
                        {isLive
                          ? 'Bạn và sinh viên thuộc lớp đã chọn sẽ không bị ghép cặp với nhau (ẩn hai chiều).'
                          : 'Hồ sơ của bạn sẽ không hiển thị với sinh viên thuộc lớp đã chọn.'}
                      </p>
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>

              <p className="text-[12.5px] text-white/75 leading-relaxed">
                Tên thật, ảnh và mạng xã hội chỉ mở khi cả hai cùng đồng ý sau
                buổi gặp.
              </p>
            </div>

            {/* Bottom Auth Status + Prominent Coral Continue CTA (Deep Ink text for WCAG AA) */}
            <div className="relative z-10 pt-4 border-t border-white/12 space-y-3">
              <div className="flex items-center justify-between text-[12.5px]">
                <span className="text-white/75 font-medium">Trạng thái</span>
                <span
                  className={`font-semibold ${
                    isLiveLocked || (isEmailValid && (!isLive || Boolean(adminClass)))
                      ? 'text-[#86EFAC]'
                      : 'text-[#FBD3CC]'
                  }`}
                >
                  {isLiveLocked
                    ? 'Hồ sơ Live đã khóa'
                    : isEmailValid
                      ? isLive && !adminClass
                        ? 'Chờ chọn lớp hành chính'
                        : 'Đã xác thực email'
                      : 'Chưa xác thực email'}
                </span>
              </div>

              <AnimatePresence>
                {nudgeMessage ? (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="text-[12.5px] font-medium text-[#FFF1EE] bg-[#921B3D]/55 border border-[#F47461]/45 rounded-[12px] px-3.5 py-2.5"
                  >
                    {nudgeMessage}
                  </motion.div>
                ) : null}
              </AnimatePresence>

              <Button
                variant="coral"
                size="lg"
                radius="lg"
                fullWidth
                disabled={isLiveRegistrationClosed}
                onClick={handleContinueClick}
                className={`group font-display font-extrabold text-[15.5px] ${
                  isLiveLocked || (isEmailValid && (!isLive || Boolean(adminClass)))
                    ? ''
                    : 'opacity-80 hover:opacity-95'
                }`}
              >
                <span>{isLiveLocked ? 'Xem hồ sơ đã khóa' : 'Tiếp tục'}</span>
                <ArrowRight className="w-4.5 h-4.5 shrink-0 stroke-[2.4] transition-transform duration-150 group-hover:translate-x-0.5" />
              </Button>
            </div>
          </Card>
        </div>
      </div>
      ) : null}
    </div>
  );
}
