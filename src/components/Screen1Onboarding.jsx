import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Mail,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  BadgeCheck,
  ShieldCheck,
  Shield,
  ChevronDown,
  ArrowRight,
  Lock,
  Users,
  Check,
  EyeOff,
} from 'lucide-react';
import { DEMO_EMAIL, FTU_CLASSES, VOUCHED_FRIENDS } from '../data/demoData';

const FTU_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@ftu\.edu\.vn$/i;

export default function Screen1Onboarding({
  email,
  setEmail,
  shieldEnabled,
  setShieldEnabled,
  hiddenClass,
  setHiddenClass,
  onContinue,
}) {
  const emailInputRef = useRef(null);
  const dropdownRef = useRef(null);
  const [nudgeMessage, setNudgeMessage] = useState('');
  const [isClassMenuOpen, setIsClassMenuOpen] = useState(false);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsClassMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const trimmedEmail = email.trim();
  const isEmailValid = FTU_EMAIL_REGEX.test(trimmedEmail);
  const showInvalidHint = trimmedEmail.length > 0 && !isEmailValid;

  const handleQuickFill = () => {
    setEmail(DEMO_EMAIL);
    setNudgeMessage('');
  };

  const handleContinueClick = () => {
    if (!isEmailValid) {
      setNudgeMessage(
        'Vui lòng nhập email @ftu.edu.vn hoặc chọn dùng email mẫu.'
      );
      emailInputRef.current?.focus();
      return;
    }
    setNudgeMessage('');
    onContinue();
  };

  return (
    <motion.div
      key="screen-1"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="space-y-6"
    >
      {/* Hero Banner */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-1">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FDF2F4] border border-[#F5CFD6] text-[#9B1C2E] text-[11.5px] font-semibold mb-2.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Bước 1 · Xác thực tài khoản</span>
          </div>
          <h1 className="text-[28px] sm:text-[34px] leading-tight font-extrabold tracking-tight text-[#1F2937]">
            FTU <span className="text-[#9B1C2E]">Blind-Sync</span>
          </h1>
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-[12.5px] sm:text-[13px] font-bold text-[#9B1C2E] bg-[#FDF2F4] border border-[#F5CFD6] px-3 py-1 rounded-full">
            <span>Chọn thời gian → Ghép cặp ẩn danh → Trò chuyện 18 phút</span>
          </p>
          <p className="mt-2 text-[14.5px] font-medium text-[#6B7280]">
            Bắt đầu bằng một cuộc trò chuyện ngắn, không cần biết trước đối phương là ai.
          </p>
        </div>
      </section>

      {/* 2-Column Desktop Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Email Verification + Social Vouching */}
        <div className="md:col-span-6 space-y-5">
          {/* Card 1: FTU Email Verification */}
          <section className="bg-white rounded-3xl p-5 border border-[#1F2937]/[0.07] shadow-[0_2px_14px_rgba(31,41,55,0.04)] space-y-3.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label
                htmlFor="ftu-email-input"
                className="text-[14px] font-bold text-[#1F2937] flex items-center gap-2"
              >
                <span className="w-8 h-8 rounded-xl bg-[#FDF2F4] text-[#9B1C2E] flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </span>
                <span>Xác thực email sinh viên FTU</span>
              </label>
              {isEmailValid ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803D] bg-[#15803D]/10 border border-[#15803D]/25 px-2.5 py-0.5 rounded-full">
                  <CheckCircle2 className="w-3 h-3" />
                  Đã xác thực
                </span>
              ) : (
                <span className="text-[11.5px] font-semibold text-[#6B7280] bg-[#FAF8F6] px-2.5 py-0.5 rounded-full border border-[#1F2937]/[0.06]">
                  @ftu.edu.vn
                </span>
              )}
            </div>

            <div className="relative">
              <input
                ref={emailInputRef}
                id="ftu-email-input"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (nudgeMessage) setNudgeMessage('');
                }}
                placeholder="ten.sinhvien@ftu.edu.vn"
                className={`w-full rounded-2xl px-4 py-3 pr-10 text-[14px] font-medium bg-[#FAF8F6] border transition-all outline-none placeholder:text-[#9CA3AF] ${
                  isEmailValid
                    ? 'border-[#15803D]/50 focus:border-[#15803D] focus:ring-3 focus:ring-[#15803D]/15 bg-[#15803D]/[0.04]'
                    : showInvalidHint
                      ? 'border-rose-400 focus:border-[#9B1C2E] focus:ring-3 focus:ring-[#9B1C2E]/15'
                      : 'border-[#1F2937]/12 focus:border-[#9B1C2E] focus:ring-3 focus:ring-[#9B1C2E]/12'
                }`}
              />
              <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                {isEmailValid ? (
                  <CheckCircle2 className="w-5 h-5 text-[#15803D]" />
                ) : showInvalidHint ? (
                  <AlertCircle className="w-5 h-5 text-rose-500" />
                ) : null}
              </div>
            </div>

            <AnimatePresence mode="wait">
              {showInvalidHint ? (
                <motion.p
                  key="invalid"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="text-[12px] font-medium text-[#9B1C2E] flex items-center gap-1.5"
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Vui lòng dùng email có đuôi @ftu.edu.vn.</span>
                </motion.p>
              ) : null}
            </AnimatePresence>

            <button
              type="button"
              onClick={handleQuickFill}
              className="w-full flex items-center justify-center gap-1.5 py-2.5 px-3.5 rounded-xl bg-[#FDF2F4] hover:bg-[#FCE4E8] border border-dashed border-[#9B1C2E]/35 text-[#9B1C2E] text-[12.5px] font-semibold transition-all active:scale-[0.99] cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Dùng email mẫu: {DEMO_EMAIL}</span>
            </button>
          </section>

          {/* Card 2: Social Vouching */}
          <section className="bg-white rounded-3xl p-5 border border-[#1F2937]/[0.07] shadow-[0_2px_14px_rgba(31,41,55,0.04)] space-y-3.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-[#FDF2F4] text-[#9B1C2E] flex items-center justify-center shrink-0 mt-0.5">
                  <Users className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h2 className="text-[14px] font-bold text-[#1F2937]">
                      Xác nhận từ bạn chung
                    </h2>
                    <span className="text-[10px] font-bold text-[#6B7280] bg-[#FAF8F6] border border-[#1F2937]/12 px-2 py-0.5 rounded-full whitespace-nowrap">
                      Dữ liệu mẫu
                    </span>
                  </div>
                  <p className="text-[11.5px] text-[#6B7280] mt-0.5">
                    Xác nhận từ bạn bè giúp tăng độ tin cậy cho hồ sơ.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#15803D] bg-[#15803D]/10 border border-[#15803D]/25 px-2.5 py-1 rounded-full shrink-0 whitespace-nowrap">
                <BadgeCheck className="w-3.5 h-3.5" />
                2 xác nhận mẫu
              </span>
            </div>

            <div className="space-y-2.5">
              {VOUCHED_FRIENDS.map((friend) => (
                <div
                  key={friend.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-2xl bg-[#FAF8F6] border border-[#1F2937]/[0.05]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-[12.5px] font-bold shrink-0 ${friend.avatarBg}`}
                    >
                      {friend.initials}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-bold text-[#1F2937] leading-snug">
                        {friend.name}
                      </p>
                      <p className="text-[11.5px] text-[#6B7280] leading-snug mt-0.5">
                        <span className="font-semibold text-[#4B5563]">
                          {friend.cohort}
                        </span>{' '}
                        · {friend.relation}
                      </p>
                    </div>
                  </div>

                  <span
                    title="Dữ liệu mẫu đã xác nhận"
                    className="inline-flex items-center gap-1 self-start sm:self-center ml-[52px] sm:ml-0 text-[10.5px] font-semibold text-[#15803D] bg-[#15803D]/10 border border-[#15803D]/25 px-2.5 py-1 rounded-full shrink-0 whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                    <span>Đã xác nhận · Dữ liệu mẫu</span>
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Highlighted Blind-Spot Shield + Continue Action */}
        <div className="md:col-span-6 space-y-5">
          {/* Card 3 (Highlight): Acquaintance Blind-Spot Shield */}
          <section
            className={`rounded-3xl p-5 sm:p-6 border transition-all duration-300 ${
              shieldEnabled
                ? 'bg-gradient-to-br from-white via-[#FFFDFD] to-[#FDF2F4] border-[#9B1C2E]/35 shadow-[0_8px_28px_rgba(155,28,46,0.10)]'
                : 'bg-white border-[#1F2937]/[0.08] shadow-[0_2px_14px_rgba(31,41,55,0.04)]'
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
                    shieldEnabled
                      ? 'bg-[#9B1C2E] text-white shadow-sm shadow-[#9B1C2E]/30'
                      : 'bg-[#FAF8F6] text-[#6B7280] border border-[#1F2937]/10'
                  }`}
                >
                  {shieldEnabled ? (
                    <ShieldCheck className="w-5 h-5" />
                  ) : (
                    <Shield className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-[16px] font-extrabold text-[#1F2937]">
                      Ẩn hồ sơ với người cùng lớp
                    </h2>
                    {shieldEnabled ? (
                      <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#9B1C2E] bg-[#FDF2F4] border border-[#F5CFD6] px-2 py-0.5 rounded-md">
                        Đang bật
                      </span>
                    ) : null}
                  </div>
                  <p className="text-[13px] text-[#6B7280] mt-1 leading-relaxed">
                    Chủ động giới hạn những người có thể nhìn thấy hồ sơ của bạn.
                  </p>
                </div>
              </div>

              {/* Toggle Switch */}
              <button
                type="button"
                role="switch"
                aria-checked={shieldEnabled}
                aria-label="Bật hoặc tắt tính năng ẩn hồ sơ với người cùng lớp"
                onClick={() => setShieldEnabled(!shieldEnabled)}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors duration-200 cursor-pointer focus:outline-none focus:ring-3 focus:ring-[#9B1C2E]/25 ${
                  shieldEnabled ? 'bg-[#9B1C2E]' : 'bg-[#D1D5DB]'
                }`}
              >
                <motion.span
                  layout
                  transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm ${
                    shieldEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Expandable Custom Class Dropdown */}
            <AnimatePresence initial={false}>
              {shieldEnabled ? (
                <motion.div
                  key="shield-dropdown"
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginTop: 18 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                  className="overflow-visible"
                >
                  <div className="pt-4 border-t border-[#9B1C2E]/12 space-y-3">
                    <label
                      htmlFor="hidden-class-trigger"
                      className="text-[12.5px] font-semibold text-[#1F2937] flex items-center gap-1.5"
                    >
                      <Lock className="w-3.5 h-3.5 text-[#9B1C2E]" />
                      <span>Chọn lớp muốn ẩn hồ sơ với</span>
                    </label>

                    <div ref={dropdownRef} className="relative">
                      <button
                        id="hidden-class-trigger"
                        type="button"
                        aria-haspopup="listbox"
                        aria-expanded={isClassMenuOpen}
                        onClick={() => setIsClassMenuOpen((prev) => !prev)}
                        className="w-full flex items-center justify-between gap-2 rounded-2xl bg-white border border-[#9B1C2E]/25 hover:border-[#9B1C2E]/50 px-4 py-3 text-[14px] font-semibold text-[#1F2937] focus:border-[#9B1C2E] focus:ring-3 focus:ring-[#9B1C2E]/12 outline-none cursor-pointer transition-all"
                      >
                        <span className="truncate">{hiddenClass}</span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#9B1C2E] shrink-0 transition-transform duration-200 ${
                            isClassMenuOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      <AnimatePresence>
                        {isClassMenuOpen ? (
                          <motion.ul
                            role="listbox"
                            aria-label="Danh sách mã lớp hành chính"
                            initial={{ opacity: 0, y: -4, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -4, scale: 0.98 }}
                            transition={{ duration: 0.15 }}
                            className="mt-1.5 rounded-2xl bg-white border border-[#9B1C2E]/20 shadow-[0_12px_28px_-6px_rgba(31,41,55,0.16)] p-1.5 space-y-0.5"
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
                                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-[13.5px] font-semibold text-left transition-colors cursor-pointer ${
                                      isSelected
                                        ? 'bg-[#FDF2F4] text-[#9B1C2E]'
                                        : 'text-[#1F2937] hover:bg-[#FAF8F6]'
                                    }`}
                                  >
                                    <span>{cls}</span>
                                    {isSelected ? (
                                      <Check className="w-4 h-4 text-[#9B1C2E] shrink-0" />
                                    ) : null}
                                  </button>
                                </li>
                              );
                            })}
                          </motion.ul>
                        ) : null}
                      </AnimatePresence>
                    </div>

                    <div className="rounded-2xl bg-white/85 border border-[#F5CFD6] p-3.5 flex items-start gap-2.5 text-[12px] text-[#9B1C2E]">
                      <EyeOff className="w-4 h-4 shrink-0 mt-0.5" />
                      <p className="leading-relaxed font-medium">
                        Hồ sơ của bạn sẽ không hiển thị với sinh viên thuộc lớp đã chọn.
                      </p>
                    </div>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </section>

          {/* Action Bento Card */}
          <section className="bg-white rounded-3xl p-5 border border-[#1F2937]/[0.07] shadow-[0_2px_14px_rgba(31,41,55,0.04)] space-y-3">
            <div className="flex items-center justify-between text-[12.5px]">
              <span className="font-semibold text-[#6B7280]">Trạng thái</span>
              <span
                className={`font-bold ${
                  isEmailValid ? 'text-[#15803D]' : 'text-[#9B1C2E]'
                }`}
              >
                {isEmailValid ? 'Đã xác thực email' : 'Chưa xác thực email'}
              </span>
            </div>

            <AnimatePresence>
              {nudgeMessage ? (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="text-[12px] font-semibold text-[#9B1C2E] bg-[#FDF2F4] border border-[#F5CFD6] rounded-xl px-3.5 py-2.5"
                >
                  {nudgeMessage}
                </motion.div>
              ) : null}
            </AnimatePresence>

            <motion.button
              type="button"
              whileTap={{ scale: 0.99 }}
              onClick={handleContinueClick}
              className={`w-full py-3.5 px-5 rounded-2xl font-bold text-[15px] flex items-center justify-center gap-2 transition-all cursor-pointer ${
                isEmailValid
                  ? 'bg-[#9B1C2E] hover:bg-[#7E1423] text-white shadow-[0_10px_24px_-6px_rgba(155,28,46,0.45)]'
                  : 'bg-[#9B1C2E]/45 text-white hover:bg-[#9B1C2E]/60'
              }`}
            >
              <span>Tiếp tục</span>
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          </section>
        </div>
      </div>
    </motion.div>
  );
}
