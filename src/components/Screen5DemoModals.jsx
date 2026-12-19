import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  X,
  AlertTriangle,
  Ticket,
  Wallet,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  QrCode,
  Sparkles,
  Award,
  ExternalLink,
  Check,
  RotateCcw,
  HeartHandshake,
  ShieldAlert,
  Flag,
  Clock,
  UserCheck,
} from 'lucide-react';
import {
  CANCEL_REASONS,
  MAKEUP_SLOTS_NEXT_WEEK,
  SAFETY_CANCEL_REASONS,
} from '../data/demoData';
import { Badge, Button } from './ui';
import {
  DURATION,
  EASE_STANDARD,
  MODAL_BACKDROP_MOTION,
  MODAL_PANEL_MOTION,
} from '../utils/motion';

const CONFETTI_PIECES = Array.from({ length: 28 }, (_, i) => {
  const angle = (i / 28) * Math.PI * 2;
  const distance = 90 + (i % 5) * 28;
  const colors = [
    '#921B3D',
    '#F47461',
    '#B9A5EF',
    '#15803D',
    '#24212D',
    '#F59E0B',
  ];
  return {
    id: i,
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance - 24,
    rotate: (i % 2 === 0 ? 1 : -1) * (120 + (i % 4) * 65),
    color: colors[i % colors.length],
    size: i % 3 === 0 ? 10 : 7,
  };
});

function ClearPortraitAvatar({ palette, name }) {
  const p = palette || {
    bg: '#FBF0F3',
    accent: '#921B3D',
    hair: '#24212D',
    shirt: '#921B3D',
    skin: '#F6D1B8',
  };

  return (
    <div
      className="w-24 h-24 rounded-full overflow-hidden border-[3px] border-white shadow-lg shrink-0 ring-4 ring-[#B9A5EF]/35"
      style={{ backgroundColor: p.bg }}
      aria-label={`Ảnh đại diện rõ nét của ${name}`}
    >
      <svg viewBox="0 0 120 120" className="w-full h-full">
        <circle cx="60" cy="52" r="44" fill={p.accent} fillOpacity="0.1" />
        <ellipse cx="60" cy="48" rx="28" ry="30" fill={p.hair} />
        <path
          d="M20 122 C22 92, 40 84, 60 84 C80 84, 98 92, 100 122 Z"
          fill={p.shirt}
        />
        <path d="M48 84 L60 98 L72 84 Z" fill="#FFFFFF" fillOpacity="0.92" />
        <rect x="52" y="70" width="16" height="17" rx="8" fill={p.skin} />
        <ellipse cx="60" cy="53" rx="20" ry="23" fill={p.skin} />
        <circle cx="47" cy="58" r="3.5" fill="#F47461" fillOpacity="0.28" />
        <circle cx="73" cy="58" r="3.5" fill="#F47461" fillOpacity="0.28" />
        <circle cx="52" cy="51" r="2.6" fill="#24212D" />
        <circle cx="68" cy="51" r="2.6" fill="#24212D" />
        <circle cx="53" cy="50" r="0.9" fill="#FFFFFF" />
        <circle cx="69" cy="50" r="0.9" fill="#FFFFFF" />
        <path
          d="M52 61 Q60 68 68 61"
          fill="none"
          stroke="#7A1532"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M39 47 C41 30, 56 26, 72 31 C80 34, 82 42, 81 48 C74 39, 64 37, 54 39 C47 40, 42 44, 39 47 Z"
          fill={p.hair}
        />
      </svg>
    </div>
  );
}

export function CancelVoucherModal({ isOpen, onClose, box, onConfirmedCancel }) {
  const [selectedReason, setSelectedReason] = useState(CANCEL_REASONS[0]);
  const [step, setStep] = useState('reason'); // 'reason' | 'transferred'
  const [voucherSlid, setVoucherSlid] = useState(false);
  const [selectedMakeupSlot, setSelectedMakeupSlot] = useState(null);
  const voucherTimerRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedReason(CANCEL_REASONS[0]);
      setStep('reason');
      setVoucherSlid(false);
      setSelectedMakeupSlot(null);
    }
    return () => {
      if (voucherTimerRef.current) {
        clearTimeout(voucherTimerRef.current);
        voucherTimerRef.current = null;
      }
    };
  }, [isOpen]);

  const handleConfirmCancel = () => {
    setStep('transferred');
    if (onConfirmedCancel) onConfirmedCancel();
    if (voucherTimerRef.current) {
      clearTimeout(voucherTimerRef.current);
    }
    voucherTimerRef.current = setTimeout(() => {
      setVoucherSlid(true);
    }, 180);
  };

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          key="cancel-modal-backdrop"
          {...MODAL_BACKDROP_MOTION}
          className="fixed inset-0 z-50 bg-[#24212D]/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Mô phỏng hủy sát giờ và chuyển voucher"
            {...MODAL_PANEL_MOTION}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white rounded-[28px] p-5 sm:p-6 border border-[#E8E0D9] shadow-2xl space-y-5 my-auto text-[#24212D]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[14px] bg-[#FEF3C7] text-[#9A4207] border border-[#FDE68A] flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-eyebrow text-[#9A4207]">
                    Mô phỏng hủy sát giờ · Voucher 25.000đ
                  </span>
                  <h3 className="font-display text-[17px] font-extrabold text-[#24212D] leading-snug mt-0.5">
                    {step === 'reason'
                      ? 'Xác nhận lý do hủy lịch'
                      : 'Đã chuyển voucher 25.000đ cho đối phương'}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng hộp thoại"
                className="w-8 h-8 rounded-full bg-[#FBF8F4] hover:bg-[#FBF0F3] text-[#5C5668] hover:text-[#921B3D] border border-[#E8E0D9] flex items-center justify-center cursor-pointer transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {step === 'reason' ? (
              <div className="space-y-4">
                <p className="text-[13.5px] text-[#5C5668] leading-relaxed">
                  Chọn lý do bận đột xuất. Hệ thống sẽ{' '}
                  <strong className="text-[#24212D]">
                    chuyển voucher 25.000đ
                  </strong>{' '}
                  sang ví của {box.anonName} kèm lời nhắn xin lỗi.
                </p>

                <div className="space-y-2">
                  {CANCEL_REASONS.map((reason) => {
                    const isPicked = selectedReason === reason;
                    return (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => setSelectedReason(reason)}
                        className={`w-full text-left p-3.5 rounded-[16px] border text-[13px] font-semibold flex items-center justify-between gap-2 transition-[background-color,border-color,color,box-shadow] duration-150 cursor-pointer ${
                          isPicked
                            ? 'bg-[#FEF3C7]/75 border-[#9A4207] text-[#24212D] shadow-xs'
                            : 'bg-[#FBF8F4] border-[#E8E0D9] text-[#24212D] hover:border-[#9A4207]/50'
                        }`}
                      >
                        <span>{reason}</span>
                        <span
                          className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                            isPicked
                              ? 'bg-[#9A4207] border-[#9A4207] text-white'
                              : 'border-[#D6CBC0] bg-white'
                          }`}
                        >
                          {isPicked ? (
                            <Check className="w-3 h-3 stroke-[3]" />
                          ) : null}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleConfirmCancel}
                  className="w-full min-h-[48px] py-3 px-5 rounded-[16px] bg-[#9A4207] hover:bg-[#7F3606] text-white font-display font-extrabold text-[14.5px] flex items-center justify-center gap-2 shadow-md transition-all active:scale-[0.985] cursor-pointer"
                >
                  <Ticket className="w-4 h-4" />
                  <span>Xác nhận hủy &amp; chuyển voucher 25.000đ</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-[18px] bg-[#FBF8F4] border border-[#E8E0D9] p-4 space-y-3">
                  <div className="flex items-center justify-between text-[12px] font-bold text-[#5C5668]">
                    <span className="inline-flex items-center gap-1.5">
                      <Wallet className="w-3.5 h-3.5 text-[#24212D]" />
                      Ví của bạn
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[#15803D]">
                      Ví {box.anonName}
                      <Wallet className="w-3.5 h-3.5" />
                    </span>
                  </div>

                  <div className="relative h-14 rounded-[14px] bg-white border border-dashed border-[#921B3D]/30 px-2 flex items-center overflow-hidden">
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-10 top-1/2 -translate-y-1/2 border-t-2 border-dashed border-[#F47461]/60"
                    />
                    <motion.div
                      initial={{ left: '8px' }}
                      animate={{
                        left: voucherSlid ? 'calc(100% - 148px)' : '8px',
                      }}
                      transition={{
                        type: 'spring',
                        stiffness: 110,
                        damping: 16,
                      }}
                      className="absolute top-1/2 -translate-y-1/2 z-10 w-[140px] rounded-[12px] bg-[#921B3D] text-white px-3 py-2 shadow-md flex items-center justify-center gap-1.5"
                    >
                      <Ticket className="w-4 h-4 text-[#F47461] shrink-0" />
                      <span className="font-display text-[12px] font-extrabold whitespace-nowrap">
                        Voucher 25.000đ
                      </span>
                    </motion.div>
                  </div>

                  <p className="text-[12px] text-center font-semibold text-[#15803D] flex items-center justify-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Đã chuyển tự động do: &ldquo;{selectedReason}&rdquo;
                    </span>
                  </p>
                </div>

                <div className="rounded-[18px] bg-[#EFEAFD] border border-[#DCD2FA] p-4 space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#921B3D]">
                    <HeartHandshake className="w-3.5 h-3.5" />
                    <span>Lời nhắn gửi tới {box.anonName}</span>
                  </div>
                  <p className="text-[13px] font-medium text-[#24212D] leading-relaxed">
                    &ldquo;Xin lỗi vì mình có việc đột xuất nên không kịp đến.
                    Mình gửi tặng bạn voucher 25.000đ, bạn xem giúp mình hai
                    khung giờ tuần sau bên dưới nhé.&rdquo;
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="text-[12.5px] font-bold text-[#24212D] flex items-center gap-1.5">
                    <CalendarClock className="w-3.5 h-3.5 text-[#921B3D]" />
                    <span>Gợi ý khung giờ trống tuần sau để hẹn lại</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {MAKEUP_SLOTS_NEXT_WEEK.map((slot) => {
                      const isPicked = selectedMakeupSlot === slot.id;
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => setSelectedMakeupSlot(slot.id)}
                          className={`text-left p-3 rounded-[16px] border transition-[background-color,border-color,color,box-shadow] duration-150 cursor-pointer ${
                            isPicked
                              ? 'bg-[#921B3D] text-white border-[#921B3D] shadow-sm'
                              : 'bg-[#FBF8F4] hover:bg-[#FBF0F3] border-[#E8E0D9] text-[#24212D]'
                          }`}
                        >
                          <p className="font-display text-[13px] font-extrabold leading-snug">
                            {slot.label}
                          </p>
                          <p
                            className={`text-[11.5px] mt-0.5 ${
                              isPicked ? 'text-white/85' : 'text-[#6E6878]'
                            }`}
                          >
                            {slot.spot}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  <AnimatePresence>
                    {selectedMakeupSlot ? (
                      <motion.p
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-[12px] font-bold text-[#15803D] bg-[#ECFDF3] border border-[#BBF7D0] rounded-[12px] px-3 py-2 flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>Đã gửi đề xuất lịch hẹn mới cho tuần sau.</span>
                      </motion.p>
                    ) : null}
                  </AnimatePresence>
                </div>

                <Button
                  variant="outline"
                  size="md"
                  radius="lg"
                  fullWidth
                  onClick={onClose}
                >
                  <span>Đóng và quay lại</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            )}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export function UnsafeCancelModal({
  isOpen,
  onClose,
  box,
  onConfirmedUnsafeCancel,
}) {
  const [selectedReason, setSelectedReason] = useState(
    SAFETY_CANCEL_REASONS[0]
  );
  const [confirmed, setConfirmed] = useState(false);
  const [reported, setReported] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSelectedReason(SAFETY_CANCEL_REASONS[0]);
      setConfirmed(false);
      setReported(false);
    }
  }, [isOpen]);

  const handleConfirmSafetyCancel = () => {
    setConfirmed(true);
    if (onConfirmedUnsafeCancel) onConfirmedUnsafeCancel();
  };

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          key="unsafe-modal-backdrop"
          {...MODAL_BACKDROP_MOTION}
          className="fixed inset-0 z-50 bg-[#24212D]/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Hủy vì thấy không an toàn"
            {...MODAL_PANEL_MOTION}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white rounded-[28px] p-5 sm:p-6 border border-[#E8E0D9] shadow-2xl space-y-5 my-auto text-[#24212D]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[14px] bg-[#FFF1F2] text-[#BE123C] border border-[#FECDD3] flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-eyebrow text-[#BE123C]">
                    An toàn · Hoàn 100% cọc
                  </span>
                  <h3 className="font-display text-[17px] font-extrabold text-[#24212D] leading-snug mt-0.5">
                    {confirmed
                      ? 'Đã hủy lịch hẹn và hoàn 100% cọc'
                      : 'Hủy vì thấy không an toàn'}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng hộp thoại"
                className="w-8 h-8 rounded-full bg-[#FBF8F4] hover:bg-[#FBF0F3] text-[#5C5668] hover:text-[#921B3D] border border-[#E8E0D9] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!confirmed ? (
              <div className="space-y-4">
                <p className="text-[13.5px] text-[#5C5668] leading-relaxed">
                  Nếu bạn cảm thấy chưa an tâm, lịch hẹn sẽ được hủy ngay và{' '}
                  <strong className="text-[#15803D]">
                    hoàn 100% voucher 25.000đ về ví của bạn
                  </strong>{' '}
                  mà không ảnh hưởng đến điểm tin cậy.
                </p>

                <div className="space-y-2">
                  {SAFETY_CANCEL_REASONS.map((reason) => {
                    const isPicked = selectedReason === reason;
                    return (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => setSelectedReason(reason)}
                        className={`w-full text-left p-3.5 rounded-[16px] border text-[13px] font-semibold flex items-center justify-between gap-2 transition-[background-color,border-color,color] duration-150 cursor-pointer ${
                          isPicked
                            ? 'bg-[#FBF0F3] border-[#921B3D] text-[#921B3D]'
                            : 'bg-[#FBF8F4] border-[#E8E0D9] text-[#24212D] hover:border-[#921B3D]/40'
                        }`}
                      >
                        <span>{reason}</span>
                        <span
                          className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                            isPicked
                              ? 'bg-[#921B3D] border-[#921B3D] text-white'
                              : 'border-[#D6CBC0] bg-white'
                          }`}
                        >
                          {isPicked ? (
                            <Check className="w-3 h-3 stroke-[3]" />
                          ) : null}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <Button
                  variant="primary"
                  size="lg"
                  radius="lg"
                  fullWidth
                  onClick={handleConfirmSafetyCancel}
                >
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>Xác nhận hủy (Hoàn 100% cọc 25.000đ)</span>
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-[18px] bg-[#ECFDF3] border border-[#BBF7D0] p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-[13.5px] font-extrabold text-[#15803D]">
                    <CheckCircle2 className="w-4.5 h-4.5 shrink-0" />
                    <span>Đã hoàn 25.000đ về ví của bạn</span>
                  </div>
                  <p className="text-[12.5px] text-[#24212D] leading-relaxed">
                    Buổi gặp với {box.anonName} đã được hủy và hồ sơ của bạn đã
                    ẩn khỏi đối phương. Lý do ghi nhận: &ldquo;{selectedReason}
                    &rdquo;.
                  </p>
                </div>

                {/* Dedicated Report Action */}
                <div className="rounded-[18px] bg-[#FBF8F4] border border-[#E8E0D9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-[12.5px]">
                    <p className="font-bold text-[#24212D]">
                      Gửi báo cáo vi phạm?
                    </p>
                    <p className="text-[#6E6878] text-[12px] mt-0.5">
                      Hồ sơ bị báo cáo sẽ được rà soát độ tin cậy.
                    </p>
                  </div>
                  <Button
                    variant={reported ? 'soft' : 'primary'}
                    size="sm"
                    radius="md"
                    disabled={reported}
                    onClick={() => setReported(true)}
                    className={
                      reported
                        ? 'bg-[#ECFDF3] text-[#15803D] border-[#BBF7D0] opacity-100'
                        : ''
                    }
                  >
                    {reported ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Đã gửi Báo cáo</span>
                      </>
                    ) : (
                      <>
                        <Flag className="w-3.5 h-3.5" />
                        <span>Báo cáo</span>
                      </>
                    )}
                  </Button>
                </div>

                <Button
                  variant="outline"
                  size="md"
                  radius="lg"
                  fullWidth
                  onClick={onClose}
                >
                  Đóng và quay lại
                </Button>
              </div>
            )}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export function QrUnlockLayer3Modal({
  isOpen,
  onClose,
  box,
  onReset,
  onCompletedCheckIn,
}) {
  // 'scanning' -> 'consent' (post-18m check) -> 'unlocked' (mutual Layer 3 card) | 'polite_end'
  const [phase, setPhase] = useState('scanning');
  const [connectedSocials, setConnectedSocials] = useState({
    facebook: false,
    instagram: false,
  });
  const prefersReducedMotion = useReducedMotion();
  const onCompletedCheckInRef = useRef(onCompletedCheckIn);
  onCompletedCheckInRef.current = onCompletedCheckIn;

  useEffect(() => {
    if (!isOpen) return;
    setPhase('scanning');
    setConnectedSocials({ facebook: false, instagram: false });

    const timer = setTimeout(() => {
      setPhase('consent');
      if (onCompletedCheckInRef.current) onCompletedCheckInRef.current();
    }, 1000);
    return () => clearTimeout(timer);
  }, [isOpen]);

  const layer3 = box.layer3;

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          key="qr-unlock-backdrop"
          {...MODAL_BACKDROP_MOTION}
          className="fixed inset-0 z-50 bg-[#24212D]/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Quét mã QR xác nhận gặp mặt"
            {...MODAL_PANEL_MOTION}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md bg-white rounded-[28px] p-6 border border-[#E8E0D9] shadow-2xl overflow-hidden my-auto text-[#24212D]"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng hộp thoại"
              className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-[#FBF8F4] hover:bg-[#FBF0F3] text-[#5C5668] hover:text-[#921B3D] border border-[#E8E0D9] flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            {phase === 'scanning' ? (
              <motion.div
                key="qr-scanning"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: DURATION.fast }}
                className="py-8 flex flex-col items-center text-center space-y-5"
              >
                <div className="relative w-44 h-44 rounded-[24px] bg-[#24212D] p-5 flex items-center justify-center overflow-hidden shadow-lg">
                  <span className="absolute top-3 left-3 w-5 h-5 border-t-[3px] border-l-[3px] border-[#F47461] rounded-tl-lg" />
                  <span className="absolute top-3 right-3 w-5 h-5 border-t-[3px] border-r-[3px] border-[#F47461] rounded-tr-lg" />
                  <span className="absolute bottom-3 left-3 w-5 h-5 border-b-[3px] border-l-[3px] border-[#F47461] rounded-bl-lg" />
                  <span className="absolute bottom-3 right-3 w-5 h-5 border-b-[3px] border-r-[3px] border-[#F47461] rounded-br-lg" />

                  <QrCode className="w-24 h-24 text-white/85" />

                  <motion.div
                    animate={
                      prefersReducedMotion ? undefined : { y: [0, 122, 0] }
                    }
                    transition={
                      prefersReducedMotion
                        ? undefined
                        : {
                            duration: 0.95,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }
                    }
                    className="absolute top-6 inset-x-4 h-0.5 bg-[#F47461] shadow-[0_0_12px_2px_rgba(244,116,97,0.85)]"
                  />
                </div>

                <div className="space-y-1">
                  <h3 className="font-display text-[19px] font-extrabold text-[#24212D]">
                    Đang quét mã QR xác nhận gặp mặt...
                  </h3>
                  <p className="text-[13px] text-[#5C5668]">
                    Xác nhận đúng hẹn và mở khóa voucher 25.000đ cho cả hai.
                  </p>
                </div>
              </motion.div>
            ) : phase === 'consent' ? (
              <motion.div
                key="post-18m-consent"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: DURATION.base, ease: EASE_STANDARD }}
                className="text-center space-y-4 pt-2"
              >
                  <div className="w-16 h-16 rounded-full bg-[#ECFDF3] border border-[#BBF7D0] text-[#15803D] flex items-center justify-center mx-auto">
                    <Clock className="w-7 h-7" />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-center">
                      <Badge variant="verified" size="md">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Kết thúc 18 phút trò chuyện</span>
                      </Badge>
                    </div>
                    <h3 className="font-display text-[21px] font-extrabold text-[#24212D] leading-snug pt-1">
                      Hai bạn có muốn giữ liên lạc và hẹn lần sau?
                    </h3>
                    <p className="text-[13px] text-[#5C5668] leading-relaxed">
                      Chỉ khi <strong>cả hai cùng đồng ý</strong>, thông tin liên
                      hệ cá nhân (tên thật, Facebook và Instagram) mới được hiển
                      thị.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#15803D] text-white text-[12px] font-bold">
                      <Award className="w-3.5 h-3.5" />
                      +10 điểm đúng hẹn
                    </span>
                    <Badge variant="lavender" size="sm">
                      Voucher 25.000đ đã mở khóa
                    </Badge>
                  </div>

                  <div className="space-y-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setPhase('unlocked')}
                      className="w-full min-h-[48px] py-3 px-4 rounded-[16px] bg-[#15803D] hover:bg-[#166534] text-white font-display font-extrabold text-[14.5px] flex items-center justify-center gap-2 shadow-md cursor-pointer transition-colors"
                    >
                      <UserCheck className="w-4.5 h-4.5 shrink-0" />
                      <span>Đồng ý giữ liên lạc &amp; xem danh thiếp</span>
                    </button>

                    <Button
                      variant="outline"
                      size="md"
                      radius="lg"
                      fullWidth
                      onClick={() => setPhase('polite_end')}
                    >
                      Kết thúc tại đây (Giữ kín thông tin)
                    </Button>
                  </div>
                </motion.div>
              ) : phase === 'polite_end' ? (
                <motion.div
                  key="polite-end"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center space-y-4 py-4"
                >
                  <div className="w-14 h-14 rounded-full bg-[#EFEAFD] text-[#921B3D] border border-[#DCD2FA] flex items-center justify-center mx-auto">
                    <HeartHandshake className="w-7 h-7" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="font-display text-[20px] font-extrabold text-[#24212D]">
                      Đã kết thúc buổi trò chuyện
                    </h3>
                    <p className="text-[13px] text-[#5C5668] leading-relaxed">
                      Cả hai đều nhận <strong>+10 điểm đúng hẹn</strong> và sử
                      dụng voucher 25.000đ bình thường. Thông tin cá nhân của
                      hai bạn vẫn được giữ kín.
                    </p>
                  </div>
                  <Button
                    variant="primary"
                    size="md"
                    radius="lg"
                    fullWidth
                    onClick={onClose}
                  >
                    Đóng
                  </Button>
                </motion.div>
              ) : (
                <motion.div
                  key="layer3-unlocked"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                  className="relative text-center space-y-4 pt-2"
                >
                  {/* Lightweight Confetti Burst (automatically skipped under prefers-reduced-motion) */}
                  {!prefersReducedMotion ? (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-10"
                    >
                      {CONFETTI_PIECES.map((piece) => (
                        <motion.span
                          key={piece.id}
                          initial={{
                            x: 0,
                            y: 0,
                            opacity: 1,
                            scale: 0.4,
                            rotate: 0,
                          }}
                          animate={{
                            x: piece.x,
                            y: piece.y,
                            opacity: [1, 1, 0],
                            scale: [0.4, 1.1, 0.9],
                            rotate: piece.rotate,
                          }}
                          transition={{ duration: 1.15, ease: 'easeOut' }}
                          style={{
                            backgroundColor: piece.color,
                            width: piece.size,
                            height: piece.size * 0.55,
                          }}
                          className="absolute block rounded-xs"
                        />
                      ))}
                    </div>
                  ) : null}

                  {/* Mutual Consent Unlocked Badge */}
                  <div className="flex justify-center">
                    <Badge variant="verified" size="md">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Cả hai đồng ý giữ liên lạc · Danh thiếp thật</span>
                    </Badge>
                  </div>

                  <div className="flex justify-center">
                    <ClearPortraitAvatar
                      palette={layer3.portraitPalette}
                      name={layer3.realName}
                    />
                  </div>

                  <div className="space-y-1">
                    <h3 className="font-display text-[23px] font-extrabold text-[#24212D] tracking-tight">
                      {layer3.realName}
                    </h3>
                    <p className="text-[12.5px] font-semibold text-[#921B3D]">
                      {box.layer2.club}
                    </p>
                    <p className="text-[12.5px] text-[#5C5668] leading-relaxed max-w-xs mx-auto pt-0.5">
                      {layer3.bio}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#15803D] text-white text-[12.5px] font-extrabold shadow-sm">
                      <Award className="w-4 h-4" />
                      <span>+10 điểm đúng hẹn</span>
                    </span>
                  </div>

                  {/* Real Social Handles + Connect Buttons */}
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setConnectedSocials((prev) => ({
                          ...prev,
                          facebook: !prev.facebook,
                        }))
                      }
                      className={`py-2.5 px-3 rounded-[14px] font-bold text-[12.5px] flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                        connectedSocials.facebook
                          ? 'bg-[#EFEAFD] border-[#B9A5EF] text-[#24212D]'
                          : 'bg-[#1877F2] hover:bg-[#166FE5] border-[#1877F2] text-white shadow-xs'
                      }`}
                    >
                      {connectedSocials.facebook ? (
                        <>
                          <Check className="w-4 h-4 text-[#15803D]" />
                          <span>Đã kết bạn FB</span>
                        </>
                      ) : (
                        <>
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Facebook</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setConnectedSocials((prev) => ({
                          ...prev,
                          instagram: !prev.instagram,
                        }))
                      }
                      className={`py-2.5 px-3 rounded-[14px] font-bold text-[12.5px] flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                        connectedSocials.instagram
                          ? 'bg-[#FFF1EE] border-[#F47461] text-[#24212D]'
                          : 'bg-gradient-to-r from-[#E1306C] to-[#F77737] hover:opacity-95 border-transparent text-white shadow-xs'
                      }`}
                    >
                      {connectedSocials.instagram ? (
                        <>
                          <Check className="w-4 h-4 text-[#15803D]" />
                          <span>Đã follow IG</span>
                        </>
                      ) : (
                        <>
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Instagram</span>
                        </>
                      )}
                    </button>
                  </div>

                  <p className="text-[11.5px] text-[#6E6878] font-medium">
                    {layer3.facebookHandle} · {layer3.instagramHandle}
                  </p>

                  <div className="pt-2.5 flex items-center gap-2.5 border-t border-[#E8E0D9]">
                    <Button
                      variant="outline"
                      size="sm"
                      radius="md"
                      fullWidth
                      onClick={onClose}
                    >
                      Đóng
                    </Button>
                    {onReset ? (
                      <Button
                        variant="primary"
                        size="sm"
                        radius="md"
                        fullWidth
                        onClick={() => {
                          onClose();
                          onReset();
                        }}
                      >
                        <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                        <span>Đặt lại demo</span>
                      </Button>
                    ) : null}
                  </div>
                </motion.div>
              )}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
