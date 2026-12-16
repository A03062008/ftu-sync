import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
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

const CONFETTI_PIECES = Array.from({ length: 28 }, (_, i) => {
  const angle = (i / 28) * Math.PI * 2;
  const distance = 90 + (i % 5) * 28;
  const colors = [
    '#9B1C2E',
    '#F59E0B',
    '#15803D',
    '#EC4899',
    '#3B82F6',
    '#F97316',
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
    bg: '#FDF2F4',
    accent: '#9B1C2E',
    hair: '#2B211E',
    shirt: '#9B1C2E',
    skin: '#F6D1B8',
  };

  return (
    <div
      className="w-24 h-24 rounded-3xl overflow-hidden border-3 border-white shadow-lg shrink-0"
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
        <circle cx="47" cy="58" r="3.5" fill="#F472B6" fillOpacity="0.28" />
        <circle cx="73" cy="58" r="3.5" fill="#F472B6" fillOpacity="0.28" />
        <circle cx="52" cy="51" r="2.6" fill="#1F2937" />
        <circle cx="68" cy="51" r="2.6" fill="#1F2937" />
        <circle cx="53" cy="50" r="0.9" fill="#FFFFFF" />
        <circle cx="69" cy="50" r="0.9" fill="#FFFFFF" />
        <path
          d="M52 61 Q60 68 68 61"
          fill="none"
          stroke="#7E1423"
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

  useEffect(() => {
    if (isOpen) {
      setSelectedReason(CANCEL_REASONS[0]);
      setStep('reason');
      setVoucherSlid(false);
      setSelectedMakeupSlot(null);
    }
  }, [isOpen]);

  const handleConfirmCancel = () => {
    setStep('transferred');
    if (onConfirmedCancel) onConfirmedCancel();
    setTimeout(() => {
      setVoucherSlid(true);
    }, 180);
  };

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          key="cancel-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-[#1F2937]/55 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white rounded-3xl p-5 sm:p-6 border border-[#1F2937]/[0.08] shadow-2xl space-y-5 my-auto"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-amber-800">
                    Demo xử lý sự cố · Ký quỹ 25k
                  </span>
                  <h3 className="text-[16.5px] font-extrabold text-[#1F2937] leading-snug">
                    {step === 'reason'
                      ? 'Xác nhận lý do bận đột xuất'
                      : 'Đã chuyển Voucher 25.000đ xin lỗi!'}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng hộp thoại"
                className="w-8 h-8 rounded-full bg-[#FAF8F6] hover:bg-[#FDF2F4] text-[#6B7280] hover:text-[#9B1C2E] flex items-center justify-center cursor-pointer transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {step === 'reason' ? (
              <div className="space-y-4">
                <p className="text-[13px] text-[#6B7280] leading-relaxed">
                  Chọn lý do bận sát giờ để hệ thống kích hoạt cơ chế{' '}
                  <strong className="text-[#1F2937]">
                    tự động chuyển voucher 25.000đ
                  </strong>{' '}
                  sang ví của {box.anonName} một cách lịch sự, không gây khó xử:
                </p>

                <div className="space-y-2">
                  {CANCEL_REASONS.map((reason) => {
                    const isPicked = selectedReason === reason;
                    return (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => setSelectedReason(reason)}
                        className={`w-full text-left p-3.5 rounded-2xl border text-[13px] font-semibold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                          isPicked
                            ? 'bg-amber-50 border-amber-400 text-amber-950 shadow-xs'
                            : 'bg-[#FAF8F6] border-[#1F2937]/[0.08] text-[#1F2937] hover:border-amber-300'
                        }`}
                      >
                        <span>{reason}</span>
                        <span
                          className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                            isPicked
                              ? 'bg-amber-500 border-amber-500 text-white'
                              : 'border-[#1F2937]/20 bg-white'
                          }`}
                        >
                          {isPicked ? <Check className="w-3 h-3 stroke-[3]" /> : null}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleConfirmCancel}
                  className="w-full py-3.5 px-5 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-[14px] flex items-center justify-center gap-2 shadow-md shadow-amber-600/25 transition-all active:scale-99 cursor-pointer"
                >
                  <Ticket className="w-4 h-4" />
                  <span>Xác nhận hủy kèo & Gửi tặng Voucher 25k</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-2xl bg-[#FAF8F6] border border-[#1F2937]/[0.07] p-4 space-y-3">
                  <div className="flex items-center justify-between text-[11.5px] font-bold text-[#6B7280]">
                    <span className="inline-flex items-center gap-1.5">
                      <Wallet className="w-3.5 h-3.5 text-[#1F2937]" />
                      Ví của bạn
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[#15803D]">
                      Ví {box.anonName}
                      <Wallet className="w-3.5 h-3.5" />
                    </span>
                  </div>

                  <div className="relative h-14 rounded-2xl bg-white border border-dashed border-[#9B1C2E]/25 px-2 flex items-center overflow-hidden">
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-10 top-1/2 -translate-y-1/2 border-t-2 border-dashed border-amber-300"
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
                      className="absolute top-1/2 -translate-y-1/2 z-10 w-[140px] rounded-xl bg-gradient-to-r from-[#9B1C2E] to-amber-500 text-white px-3 py-2 shadow-md flex items-center justify-center gap-1.5"
                    >
                      <Ticket className="w-4 h-4 shrink-0" />
                      <span className="text-[12px] font-extrabold whitespace-nowrap">
                        Voucher 25.000đ
                      </span>
                    </motion.div>
                  </div>

                  <p className="text-[11.5px] text-center font-semibold text-[#15803D] flex items-center justify-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Đã chuyển tự động do: &ldquo;{selectedReason}&rdquo;
                    </span>
                  </p>
                </div>

                <div className="rounded-2xl bg-[#FDF2F4] border border-[#F5CFD6] p-4 space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#9B1C2E]">
                    <HeartHandshake className="w-3.5 h-3.5" />
                    <span>Tấm thiệp xin lỗi đã gửi tới {box.anonName}</span>
                  </div>
                  <p className="text-[13px] font-semibold text-[#1F2937] leading-relaxed">
                    &ldquo;Xin lỗi vì deadline ập đến bất ngờ! Mời bạn ly nước 25k uống cho đỡ cay nhé, chọn lại 1 trong 2 khung giờ bù dưới đây nha!&rdquo;
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="text-[12px] font-bold text-[#1F2937] flex items-center gap-1.5">
                    <CalendarClock className="w-3.5 h-3.5 text-[#9B1C2E]" />
                    <span>Chọn sẵn 1 trong 2 khung giờ trống tuần sau để hẹn bù:</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {MAKEUP_SLOTS_NEXT_WEEK.map((slot) => {
                      const isPicked = selectedMakeupSlot === slot.id;
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => setSelectedMakeupSlot(slot.id)}
                          className={`text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                            isPicked
                              ? 'bg-[#9B1C2E] text-white border-[#9B1C2E] shadow-sm'
                              : 'bg-[#FAF8F6] hover:bg-[#FDF2F4] border-[#1F2937]/[0.08] text-[#1F2937]'
                          }`}
                        >
                          <p className="text-[12.5px] font-extrabold leading-snug">
                            {slot.label}
                          </p>
                          <p
                            className={`text-[11px] mt-0.5 ${
                              isPicked ? 'text-white/85' : 'text-[#6B7280]'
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
                        className="text-[12px] font-bold text-[#15803D] bg-[#15803D]/10 border border-[#15803D]/25 rounded-xl px-3 py-2 flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>
                          Đã gửi đề xuất lịch bù tuần sau — giữ trọn thiện cảm, không hề áy náy!
                        </span>
                      </motion.p>
                    ) : null}
                  </AnimatePresence>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-3 px-4 rounded-2xl bg-[#FAF8F6] hover:bg-[#FDF2F4] border border-[#1F2937]/12 text-[#1F2937] hover:text-[#9B1C2E] font-bold text-[13.5px] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <span>Đóng & Quay lại màn hình Kèo</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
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
  const [selectedReason, setSelectedReason] = useState(SAFETY_CANCEL_REASONS[0]);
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
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-[#1F2937]/55 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white rounded-3xl p-5 sm:p-6 border border-[#1F2937]/[0.08] shadow-2xl space-y-5 my-auto"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#FDF2F4] text-[#9B1C2E] flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#9B1C2E]">
                    Bảo vệ an toàn · Hoàn 100% cọc
                  </span>
                  <h3 className="text-[16.5px] font-extrabold text-[#1F2937] leading-snug">
                    {confirmed
                      ? 'Đã hủy kèo an toàn & hoàn 100% cọc 25k'
                      : 'Hủy vì thấy không an toàn'}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng hộp thoại"
                className="w-8 h-8 rounded-full bg-[#FAF8F6] hover:bg-[#FDF2F4] text-[#6B7280] hover:text-[#9B1C2E] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!confirmed ? (
              <div className="space-y-4">
                <p className="text-[13px] text-[#6B7280] leading-relaxed">
                  An toàn của sinh viên luôn là ưu tiên hàng đầu. Nếu bạn thấy chưa an tâm, kèo sẽ được hủy ngay và{' '}
                  <strong className="text-[#15803D]">
                    hoàn 100% voucher 25.000đ về ví của bạn
                  </strong>{' '}
                  không trừ điểm uy tín.
                </p>

                <div className="space-y-2">
                  {SAFETY_CANCEL_REASONS.map((reason) => {
                    const isPicked = selectedReason === reason;
                    return (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => setSelectedReason(reason)}
                        className={`w-full text-left p-3.5 rounded-2xl border text-[13px] font-semibold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                          isPicked
                            ? 'bg-[#FDF2F4] border-[#9B1C2E] text-[#9B1C2E]'
                            : 'bg-[#FAF8F6] border-[#1F2937]/[0.08] text-[#1F2937]'
                        }`}
                      >
                        <span>{reason}</span>
                        <span
                          className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                            isPicked
                              ? 'bg-[#9B1C2E] border-[#9B1C2E] text-white'
                              : 'border-[#1F2937]/20 bg-white'
                          }`}
                        >
                          {isPicked ? <Check className="w-3 h-3 stroke-[3]" /> : null}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleConfirmSafetyCancel}
                  className="w-full py-3.5 px-5 rounded-2xl bg-[#9B1C2E] hover:bg-[#7E1423] text-white font-bold text-[14px] flex items-center justify-center gap-2 shadow-md shadow-[#9B1C2E]/25 cursor-pointer transition-colors"
                >
                  <ShieldAlert className="w-4 h-4" />
                  <span>Xác nhận hủy an toàn (Hoàn 100% cọc 25k)</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-2xl bg-[#15803D]/10 border border-[#15803D]/25 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-[13px] font-extrabold text-[#15803D]">
                    <CheckCircle2 className="w-4.5 h-4.5 shrink-0" />
                    <span>Đã hoàn 25.000đ về ví của bạn</span>
                  </div>
                  <p className="text-[12.5px] text-[#1F2937] leading-relaxed">
                    Kèo gặp mặt với {box.anonName} đã bị hủy ngay lập tức và ẩn thông tin của bạn khỏi đối phương. Lý do ghi nhận: &ldquo;{selectedReason}&rdquo;.
                  </p>
                </div>

                {/* Dedicated Report Action */}
                <div className="rounded-2xl bg-[#FAF8F6] border border-[#1F2937]/[0.08] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-[12.5px]">
                    <p className="font-bold text-[#1F2937]">
                      Cần gửi báo cáo tới đội ngũ an toàn FTU?
                    </p>
                    <p className="text-[#6B7280] text-[11.5px] mt-0.5">
                      Tài khoản vi phạm sẽ bị cảnh báo cùng bạn chung bảo lãnh.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={reported}
                    onClick={() => setReported(true)}
                    className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl font-bold text-[12.5px] shrink-0 transition-all cursor-pointer ${
                      reported
                        ? 'bg-[#15803D]/10 text-[#15803D] border border-[#15803D]/25 cursor-default'
                        : 'bg-[#9B1C2E] hover:bg-[#7E1423] text-white'
                    }`}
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
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-3 px-4 rounded-2xl bg-[#FAF8F6] hover:bg-[#FDF2F4] border border-[#1F2937]/12 text-[#1F2937] hover:text-[#9B1C2E] font-bold text-[13.5px] cursor-pointer transition-colors"
                >
                  Đóng & Quay lại màn hình Kèo
                </button>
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
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-[#1F2937]/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.22 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md bg-white rounded-3xl p-6 border border-[#1F2937]/[0.08] shadow-2xl overflow-hidden my-auto"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng hộp thoại"
              className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-[#FAF8F6] hover:bg-[#FDF2F4] text-[#6B7280] hover:text-[#9B1C2E] flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <AnimatePresence mode="wait">
              {phase === 'scanning' ? (
                <motion.div
                  key="qr-scanning"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="py-8 flex flex-col items-center text-center space-y-5"
                >
                  <div className="relative w-44 h-44 rounded-3xl bg-[#1F2937] p-5 flex items-center justify-center overflow-hidden shadow-lg">
                    <span className="absolute top-3 left-3 w-5 h-5 border-t-3 border-l-3 border-[#4ADE80] rounded-tl-lg" />
                    <span className="absolute top-3 right-3 w-5 h-5 border-t-3 border-r-3 border-[#4ADE80] rounded-tr-lg" />
                    <span className="absolute bottom-3 left-3 w-5 h-5 border-b-3 border-l-3 border-[#4ADE80] rounded-bl-lg" />
                    <span className="absolute bottom-3 right-3 w-5 h-5 border-b-3 border-r-3 border-[#4ADE80] rounded-br-lg" />

                    <QrCode className="w-24 h-24 text-white/85" />

                    <motion.div
                      animate={{ top: ['14%', '82%', '14%'] }}
                      transition={{
                        duration: 0.95,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                      className="absolute inset-x-4 h-0.5 bg-[#4ADE80] shadow-[0_0_12px_2px_rgba(74,222,128,0.85)]"
                    />
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-[18px] font-extrabold text-[#1F2937]">
                      Đang quét mã QR Check-in gặp mặt...
                    </h3>
                    <p className="text-[13px] text-[#6B7280]">
                      Xác nhận đúng hẹn & mở khóa voucher 25.000đ cho cả hai
                    </p>
                  </div>
                </motion.div>
              ) : phase === 'consent' ? (
                <motion.div
                  key="post-18m-consent"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="text-center space-y-4 pt-2"
                >
                  <div className="w-16 h-16 rounded-2xl bg-[#15803D]/10 border border-[#15803D]/25 text-[#15803D] flex items-center justify-center mx-auto">
                    <Clock className="w-8 h-8" />
                  </div>

                  <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#15803D]/10 border border-[#15803D]/25 text-[#15803D] text-[11.5px] font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Check-in thành công · Kết thúc kèo 18 phút</span>
                    </span>
                    <h3 className="text-[20px] font-extrabold text-[#1F2937] leading-snug pt-1">
                      Hai bạn có muốn giữ liên lạc và hẹn lần sau?
                    </h3>
                    <p className="text-[12.5px] text-[#6B7280] leading-relaxed">
                      Chuông Hard-Stop 18 phút đã reo. Chỉ khi <strong>cả hai bên cùng bấm đồng ý</strong>, hệ thống mới mở khóa <strong>Danh thiếp thật Lớp 3</strong> (Tên thật, Facebook & Instagram).
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#15803D] text-white text-[12px] font-bold">
                      <Award className="w-3.5 h-3.5" />
                      +10 Điểm uy tín Đúng hẹn
                    </span>
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FAF8F6] border border-[#1F2937]/10 text-[#1F2937] text-[11.5px] font-semibold">
                      Voucher 25k đã mở khóa tự do
                    </span>
                  </div>

                  <div className="space-y-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setPhase('unlocked')}
                      className="w-full py-3.5 px-4 rounded-2xl bg-[#15803D] hover:bg-[#166534] text-white font-extrabold text-[14px] flex items-center justify-center gap-2 shadow-md shadow-[#15803D]/25 cursor-pointer transition-colors"
                    >
                      <UserCheck className="w-4.5 h-4.5 shrink-0" />
                      <span>Đồng ý giữ liên lạc & Mở Danh thiếp Lớp 3</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPhase('polite_end')}
                      className="w-full py-2.5 px-4 rounded-2xl bg-[#FAF8F6] hover:bg-[#FDF2F4] border border-[#1F2937]/10 text-[#4B5563] hover:text-[#9B1C2E] font-bold text-[13px] cursor-pointer transition-colors"
                    >
                      Kết thúc văn minh tại đây (Giữ kín danh thiếp)
                    </button>
                  </div>
                </motion.div>
              ) : phase === 'polite_end' ? (
                <motion.div
                  key="polite-end"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center space-y-4 py-4"
                >
                  <div className="w-14 h-14 rounded-2xl bg-[#FDF2F4] text-[#9B1C2E] flex items-center justify-center mx-auto">
                    <HeartHandshake className="w-7 h-7" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-[19px] font-extrabold text-[#1F2937]">
                      Kết thúc kèo 18 phút văn minh
                    </h3>
                    <p className="text-[13px] text-[#6B7280] leading-relaxed">
                      Cả hai đều nhận <strong>+10 Điểm uy tín Đúng hẹn</strong> và tự do dùng voucher 25k. Thông tin cá nhân Lớp 3 vẫn được giữ kín để đôi bên thoải mái tuyệt đối.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-3 px-4 rounded-2xl bg-[#9B1C2E] hover:bg-[#7E1423] text-white font-bold text-[13.5px] cursor-pointer transition-colors"
                  >
                    Đóng
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  key="layer3-unlocked"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                  className="relative text-center space-y-4 pt-2"
                >
                  {/* Lightweight Confetti Burst */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-10"
                  >
                    {CONFETTI_PIECES.map((piece) => (
                      <motion.span
                        key={piece.id}
                        initial={{ x: 0, y: 0, opacity: 1, scale: 0.4, rotate: 0 }}
                        animate={{
                          x: piece.x,
                          y: piece.y,
                          opacity: [1, 1, 0],
                          scale: [0.4, 1.1, 0.9],
                          rotate: piece.rotate,
                        }}
                        transition={{ duration: 1.25, ease: 'easeOut' }}
                        style={{
                          backgroundColor: piece.color,
                          width: piece.size,
                          height: piece.size * 0.55,
                        }}
                        className="absolute block rounded-xs"
                      />
                    ))}
                  </div>

                  {/* Mutual Consent Unlocked Badge */}
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#15803D]/10 border border-[#15803D]/25 text-[#15803D] text-[11.5px] font-bold">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Cả 2 bên cùng đồng ý · Danh thiếp thật Lớp 3</span>
                  </div>

                  <div className="flex justify-center">
                    <ClearPortraitAvatar
                      palette={layer3.portraitPalette}
                      name={layer3.realName}
                    />
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-[22px] font-extrabold text-[#1F2937] tracking-tight">
                      {layer3.realName}
                    </h3>
                    <p className="text-[12.5px] font-semibold text-[#9B1C2E]">
                      {box.layer2.club}
                    </p>
                    <p className="text-[12.5px] text-[#6B7280] leading-relaxed max-w-xs mx-auto pt-0.5">
                      {layer3.bio}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#15803D] text-white text-[12.5px] font-extrabold shadow-sm">
                      <Award className="w-4 h-4" />
                      <span>+10 Điểm uy tín Đúng hẹn</span>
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
                      className={`py-2.5 px-3 rounded-2xl font-bold text-[12.5px] flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                        connectedSocials.facebook
                          ? 'bg-blue-100 border-blue-400 text-blue-900'
                          : 'bg-[#1877F2] hover:bg-[#166FE5] border-[#1877F2] text-white shadow-xs'
                      }`}
                    >
                      {connectedSocials.facebook ? (
                        <>
                          <Check className="w-4 h-4" />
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
                      className={`py-2.5 px-3 rounded-2xl font-bold text-[12.5px] flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                        connectedSocials.instagram
                          ? 'bg-pink-100 border-pink-400 text-pink-900'
                          : 'bg-gradient-to-r from-[#E1306C] to-[#F77737] hover:opacity-95 border-transparent text-white shadow-xs'
                      }`}
                    >
                      {connectedSocials.instagram ? (
                        <>
                          <Check className="w-4 h-4" />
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

                  <p className="text-[11px] text-[#6B7280] font-medium">
                    {layer3.facebookHandle} · {layer3.instagramHandle}
                  </p>

                  <div className="pt-2 flex items-center gap-2 border-t border-[#1F2937]/[0.07]">
                    <button
                      type="button"
                      onClick={onClose}
                      className="flex-1 py-2.5 px-3 rounded-xl bg-[#FAF8F6] hover:bg-[#FDF2F4] text-[#1F2937] font-bold text-[12.5px] cursor-pointer transition-colors"
                    >
                      Đóng
                    </button>
                    {onReset ? (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onReset();
                        }}
                        className="flex-1 py-2.5 px-3 rounded-xl bg-[#9B1C2E] hover:bg-[#7E1423] text-white font-bold text-[12.5px] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset Demo</span>
                      </button>
                    ) : null}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
