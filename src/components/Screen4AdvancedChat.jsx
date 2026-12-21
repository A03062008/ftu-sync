import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Send,
  CalendarClock,
  ArrowRight,
  CheckCheck,
  CheckCircle2,
  EyeOff,
  Lock,
  Loader2,
  Sparkles,
  BarChart3,
} from 'lucide-react';
import { buildIcebreakersFromDebate } from '../data/demoData';
import {
  confirmLiveMeetupApi,
  fetchLiveMessages,
  sendLiveMessageApi,
} from '../utils/liveApi';
import { NO_CLUB_LABEL } from '../utils/liveValidation';
import { Badge, Button, Card, NodeConstellation, SignalPair } from './ui';
import { DURATION, EASE_STANDARD } from '../utils/motion';

const STARTER_TINTS = [
  'bg-[#EFEAFD] border-[#DCD2FA] hover:border-[#B9A5EF] text-[#24212D]',
  'bg-[#FFF1EE] border-[#FBD3CC] hover:border-[#F47461] text-[#24212D]',
  'bg-[#FBF8F4] border-[#E8E0D9] hover:border-[#921B3D]/45 text-[#24212D]',
];

function formatMessageTime(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return '';
  }
}

/**
 * Step 4 Advanced Mode — Real 2-way Anonymous Chat (FR-06).
 * - Polls /api/live/messages every 2.5s (works reliably across campus Wi-Fi & Zalo/Messenger in-app browsers).
 * - Zero Gemini AI / zero mock personas.
 * - Preserves 3 Icebreaker quick-starter buttons + mutual "Chốt hẹn 18 phút" confirmation.
 */
export default function Screen4AdvancedChat({
  accessToken,
  batch,
  match,
  onSyncSession,
  onProceedToStep5,
}) {
  const prefersReducedMotion = useReducedMotion();
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [isConfirmingMeetup, setIsConfirmingMeetup] = useState(false);
  const [meetupState, setMeetupState] = useState({
    myConfirmedMeetup: Boolean(match?.myConfirmedMeetup),
    partnerConfirmedMeetup: Boolean(match?.partnerConfirmedMeetup),
    bothConfirmedMeetup: Boolean(match?.bothConfirmedMeetup),
  });

  const chatStreamRef = useRef(null);
  const isNearBottomRef = useRef(true);
  const hasAutoAdvancedRef = useRef(false);

  const icebreakers = useMemo(() => buildIcebreakersFromDebate({}), []);
  const partner = match?.partner || {};
  const breakdown = match?.scoreBreakdown || {};

  const pollMessages = useCallback(
    async (signal) => {
      if (!accessToken) return;
      const res = await fetchLiveMessages(accessToken, signal);
      if (signal?.aborted || !res.ok || !res.data) return;

      setMessages(res.data.messages || []);
      if (res.data.meetupState) {
        setMeetupState(res.data.meetupState);
        if (
          res.data.meetupState.bothConfirmedMeetup &&
          !hasAutoAdvancedRef.current
        ) {
          hasAutoAdvancedRef.current = true;
          if (onSyncSession) await onSyncSession(true);
          if (onProceedToStep5) onProceedToStep5();
        }
      }
    },
    [accessToken, onSyncSession, onProceedToStep5]
  );

  useEffect(() => {
    const controller = new AbortController();
    pollMessages(controller.signal);
    const interval = setInterval(() => {
      pollMessages(controller.signal);
    }, 2500);
    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [pollMessages]);

  const handleChatScroll = () => {
    const el = chatStreamRef.current;
    if (!el) return;
    isNearBottomRef.current =
      el.scrollHeight - el.scrollTop - el.clientHeight < 96;
  };

  useEffect(() => {
    const el = chatStreamRef.current;
    if (!el || !isNearBottomRef.current) return;
    const rafId = requestAnimationFrame(() => {
      el.scrollTo({
        top: el.scrollHeight,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    });
    return () => cancelAnimationFrame(rafId);
  }, [messages.length, prefersReducedMotion]);

  const handleSendText = async (rawText) => {
    const trimmed = String(rawText || '').trim();
    if (!trimmed || isSending || !accessToken) return;

    setSendError('');
    setIsSending(true);
    isNearBottomRef.current = true;

    const res = await sendLiveMessageApi(trimmed, accessToken);
    setIsSending(false);

    if (!res.ok) {
      setSendError(res.message);
      return;
    }

    setInputValue('');
    setMessages((prev) => {
      if (prev.some((m) => m.id === res.data.message.id)) return prev;
      return [...prev, res.data.message];
    });
  };

  const handleConfirmMeetup = async () => {
    if (isConfirmingMeetup || !accessToken) return;
    setIsConfirmingMeetup(true);
    const res = await confirmLiveMeetupApi(accessToken);
    setIsConfirmingMeetup(false);

    if (!res.ok) {
      setSendError(res.message);
      return;
    }

    const nextState = {
      myConfirmedMeetup: Boolean(res.data.myConfirmedMeetup),
      partnerConfirmedMeetup: Boolean(res.data.partnerConfirmedMeetup),
      bothConfirmedMeetup: Boolean(res.data.bothConfirmedMeetup),
    };
    setMeetupState(nextState);

    if (onSyncSession) await onSyncSession(true);
    if (nextState.bothConfirmedMeetup && onProceedToStep5) {
      hasAutoAdvancedRef.current = true;
      onProceedToStep5();
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
      {/* LEFT SIDEBAR: Partner Anonymous Card + Match Signals */}
      <aside className="lg:col-span-4 space-y-4">
        <Card variant="paper" padding="md" className="space-y-4">
          <div className="flex items-center gap-3.5">
            <div className="relative w-14 h-14 rounded-full overflow-hidden border-2 border-white shadow-sm shrink-0">
              {partner.portraitSignedUrl ? (
                <img
                  src={partner.portraitSignedUrl}
                  alt="Ảnh đối phương đang làm mờ"
                  className="w-full h-full object-cover blur-md scale-110"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#B9A5EF] via-[#F47461]/75 to-[#921B3D] flex items-center justify-center text-[#24212D]">
                  <EyeOff className="w-4.5 h-4.5" />
                </div>
              )}
            </div>

            <div className="min-w-0">
              <h2 className="font-display text-[19px] font-extrabold text-[#24212D] leading-tight">
                {partner.displayAlias || 'Ẩn số FTU'}
              </h2>
              <p className="text-[12.5px] font-semibold text-[#921B3D] mt-0.5">
                Tương thích {Number(match?.compatibilityScore || 0).toFixed(1)}/10
              </p>
            </div>
          </div>

          <div className="h-px bg-[#E8E0D9]" />

          <dl className="space-y-2 text-[13px]">
            <div className="flex items-start justify-between gap-2">
              <dt className="text-[#6E6878] font-medium">Đợt ghép</dt>
              <dd className="font-bold text-[#24212D]">{batch?.code}</dd>
            </div>
            <div className="flex items-start justify-between gap-2">
              <dt className="text-[#6E6878] font-medium">Câu lạc bộ</dt>
              <dd className="font-semibold text-[#24212D] text-right">
                {partner.club || NO_CLUB_LABEL}
              </dd>
            </div>
          </dl>
        </Card>

        <Card variant="ink" padding="md" className="overflow-hidden space-y-3.5">
          <NodeConstellation
            tone="ink"
            className="absolute -bottom-8 -right-6 w-36 h-36 opacity-70"
          />
          <div className="relative z-10 flex items-center justify-between gap-2">
            <h3 className="font-display text-[15px] font-extrabold text-white">
              Điểm chung của hai bạn
            </h3>
            <BarChart3 className="w-4 h-4 text-[#F47461]" />
          </div>
          <p className="relative z-10 text-[12.5px] text-white/85 leading-relaxed">
            {breakdown.summary || 'Cùng đợt showcase tại FTU.'}
          </p>
          {Array.isArray(breakdown.sharedTagLabels) &&
          breakdown.sharedTagLabels.length > 0 ? (
            <div className="relative z-10 flex flex-wrap gap-1.5">
              {breakdown.sharedTagLabels.map((lbl) => (
                <Badge key={lbl} variant="glass" size="sm">
                  <Sparkles className="w-3 h-3 text-[#F47461]" />
                  <span>{lbl}</span>
                </Badge>
              ))}
            </div>
          ) : null}
        </Card>

        <div className="flex items-start gap-2 px-1 text-[12px] text-[#6E6878] leading-relaxed">
          <Lock className="w-3.5 h-3.5 text-[#921B3D] shrink-0 mt-0.5" />
          <p>
            Chat 2 chiều thật giữa hai bạn. Khi cả hai bấm{' '}
            <strong>Chốt hẹn 18 phút</strong>, ảnh rõ &amp; mã nhận diện sẽ mở
            ở Bước 5.
          </p>
        </div>
      </aside>

      {/* RIGHT PANEL: Real 2-Way Anonymous Chat */}
      <section className="lg:col-span-8">
        <Card
          variant="paper"
          padding="none"
          className="flex flex-col overflow-hidden h-[calc(100dvh-220px)] min-h-[520px] max-h-[660px]"
        >
          <header className="px-4 sm:px-5 py-3.5 border-b border-[#E8E0D9] bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <h1 className="font-display text-[16px] font-extrabold text-[#24212D]">
                {partner.displayAlias || 'Ẩn số FTU'}
              </h1>
              <Badge variant="verified" size="sm" dot dotColor="bg-[#15803D]">
                Chat người thật
              </Badge>
            </div>

            {meetupState.bothConfirmedMeetup ? (
              <Button
                variant="primary"
                size="xs"
                radius="pill"
                onClick={onProceedToStep5}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Xem vé gặp 18 phút (Bước 5)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            ) : (
              <Button
                variant={meetupState.myConfirmedMeetup ? 'soft' : 'coral'}
                size="xs"
                radius="pill"
                disabled={isConfirmingMeetup || meetupState.myConfirmedMeetup}
                onClick={handleConfirmMeetup}
                className="font-display font-bold"
              >
                {isConfirmingMeetup ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CalendarClock className="w-3.5 h-3.5" />
                )}
                <span>
                  {meetupState.myConfirmedMeetup
                    ? 'Đã chốt · Chờ đối phương...'
                    : 'Chốt hẹn 18 phút'}
                </span>
              </Button>
            )}
          </header>

          {/* Mutual Meetup Status Notice */}
          {meetupState.partnerConfirmedMeetup && !meetupState.myConfirmedMeetup ? (
            <div className="px-4 py-2.5 bg-[#ECFDF3] border-b border-[#BBF7D0] text-[12.5px] font-semibold text-[#15803D] flex flex-wrap items-center justify-between gap-2">
              <span>
                {partner.displayAlias} đã bấm Chốt hẹn 18 phút! Bấm xác nhận để
                cùng mở Vé &amp; ảnh rõ ở Bước 5.
              </span>
              <Button
                variant="primary"
                size="xs"
                radius="pill"
                onClick={handleConfirmMeetup}
              >
                <span>Chốt hẹn ngay</span>
              </Button>
            </div>
          ) : null}

          {/* Messages Stream */}
          <div
            ref={chatStreamRef}
            onScroll={handleChatScroll}
            className="flex-1 overflow-y-auto custom-scroll px-4 sm:px-6 py-5 space-y-3.5 bg-[#FBF8F4]/55"
          >
            {messages.length === 0 ? (
              <div className="min-h-full flex flex-col items-center justify-center text-center py-4 space-y-5">
                <div className="space-y-2.5 max-w-md">
                  <div className="flex justify-center">
                    <SignalPair
                      leftLabel="Bạn"
                      rightLabel="Match"
                      size="sm"
                      animated
                    />
                  </div>
                  <h2 className="font-display text-[21px] font-extrabold text-[#24212D]">
                    Hai tín hiệu vừa tìm thấy nhau.
                  </h2>
                  <p className="text-[13.5px] text-[#5C5668] leading-relaxed">
                    Đây là phòng chat thật với bạn cùng đợt. Gửi 1 lời chào hoặc
                    chọn nhanh 1 thẻ mở lời bên dưới!
                  </p>
                </div>

                <div className="w-full max-w-xl space-y-2.5 text-left">
                  {icebreakers.map((ice, idx) => (
                    <button
                      key={ice.id}
                      type="button"
                      disabled={isSending}
                      onClick={() => handleSendText(ice.text)}
                      className={`w-full rounded-[16px] border px-4 py-3 text-left transition-colors duration-150 cursor-pointer disabled:opacity-50 flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3 ${
                        STARTER_TINTS[idx % STARTER_TINTS.length]
                      }`}
                    >
                      <span className="text-eyebrow text-[#921B3D] shrink-0">
                        {ice.tag}
                      </span>
                      <span className="text-[13.5px] font-medium text-[#24212D] leading-snug">
                        {ice.text}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.sender === 'user';
                return (
                  <motion.div
                    key={msg.id}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, x: isUser ? 10 : -10, y: 4 }
                    }
                    animate={{ opacity: 1, x: 0, y: 0 }}
                    transition={{ duration: DURATION.fast, ease: EASE_STANDARD }}
                    className={`flex items-end gap-2 ${
                      isUser ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <div
                      className={`flex flex-col max-w-[82%] sm:max-w-[74%] ${
                        isUser ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`rounded-[18px] px-4 py-2.5 text-[14px] leading-relaxed whitespace-pre-wrap break-words ${
                          isUser
                            ? 'bg-[#921B3D] text-white rounded-br-[6px] shadow-[0_6px_16px_-6px_rgba(146,27,61,0.45)]'
                            : 'bg-white text-[#24212D] border border-[#E8E0D9] rounded-bl-[6px] shadow-[0_2px_8px_rgba(36,33,45,0.04)]'
                        }`}
                      >
                        {msg.text}
                      </div>
                      <div className="mt-1 flex items-center gap-1 text-[11px] font-medium text-[#6E6878] px-1">
                        {isUser ? (
                          <CheckCheck className="w-3.5 h-3.5 text-[#15803D]" />
                        ) : null}
                        <span>
                          {isUser ? 'Bạn' : partner.displayAlias} ·{' '}
                          {formatMessageTime(msg.createdAt)}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>

          {/* Composer + Quick Starters */}
          <div className="px-3.5 sm:px-5 py-3.5 border-t border-[#E8E0D9] bg-white space-y-2.5 shrink-0">
            {messages.length > 0 ? (
              <div className="flex items-center gap-1.5 overflow-x-auto custom-scroll pb-0.5">
                <span className="text-[11px] font-semibold text-[#6E6878] shrink-0">
                  Mở lời nhanh:
                </span>
                {icebreakers.map((ice) => (
                  <button
                    key={ice.id}
                    type="button"
                    disabled={isSending}
                    onClick={() => handleSendText(ice.text)}
                    className="text-[12px] font-medium px-3 py-1 rounded-full bg-[#FBF8F4] hover:bg-[#EFEAFD] border border-[#E8E0D9] text-[#24212D] shrink-0 max-w-[240px] truncate cursor-pointer"
                  >
                    {ice.text}
                  </button>
                ))}
              </div>
            ) : null}

            {sendError ? (
              <p className="text-[12px] font-semibold text-[#BE123C]">
                {sendError}
              </p>
            ) : null}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendText(inputValue);
              }}
              className="flex items-end gap-2"
            >
              <textarea
                rows={1}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent?.isComposing) {
                    e.preventDefault();
                    handleSendText(inputValue);
                  }
                }}
                placeholder="Nhắn cho đối phương (Enter để gửi)..."
                className="flex-1 min-w-0 resize-none rounded-[14px] bg-[#FBF8F4] border border-[#E8E0D9] focus:bg-white focus:border-[#921B3D] focus:ring-4 focus:ring-[#921B3D]/12 px-4 py-2.5 text-[14px] text-[#24212D] outline-none"
              />
              <Button
                type="submit"
                variant="primary"
                size="md"
                radius="md"
                disabled={!inputValue.trim() || isSending}
                className="shrink-0 px-4"
              >
                {isSending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>Gửi</span>
              </Button>
            </form>
          </div>
        </Card>
      </section>
    </div>
  );
}
