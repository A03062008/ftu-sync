import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Lock,
  ShieldAlert,
  Send,
  Coffee,
  ArrowRight,
  Check,
  CheckCheck,
  Flag,
  X,
  CheckCircle2,
  Lightbulb,
  BarChart3,
  ChevronDown,
  Loader2,
  CalendarClock,
} from 'lucide-react';
import {
  BLIND_BOXES,
  CHAT_REPORT_REASONS,
  SMALL_TALK_PATTERNS,
  buildIcebreakersFromDebate,
  formatSlotKey,
  getOverlappingSlots,
} from '../data/demoData';
import { Badge, Button, Card, NodeConstellation, SignalPair } from './ui';
import {
  DURATION,
  EASE_STANDARD,
  MODAL_BACKDROP_MOTION,
  MODAL_PANEL_MOTION,
} from '../utils/motion';

const CHAT_API_TIMEOUT_MS = 6000;
const MIN_FALLBACK_TYPING_MS = 650;

// Accessible palette for mutual connection initial circles (all WCAG AA+)
const MUTUAL_AVATAR_STYLES = [
  'bg-[#F47461] text-[#24212D]',
  'bg-[#B9A5EF] text-[#24212D]',
  'bg-[#921B3D] text-white',
  'bg-[#24212D] text-white',
];

// Pastel surface tints for conversation starter chips (dark ink text strictly enforced)
const STARTER_TINTS = [
  'bg-[#EFEAFD] border-[#DCD2FA] hover:border-[#B9A5EF] text-[#24212D]',
  'bg-[#FFF1EE] border-[#FBD3CC] hover:border-[#F47461] text-[#24212D]',
  'bg-[#FBF8F4] border-[#E8E0D9] hover:border-[#921B3D]/45 text-[#24212D]',
];

function formatNowTime() {
  try {
    return new Date().toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return '';
  }
}

function normalizeVietnamese(input) {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[?!.,~'"():;]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isSmallTalkMessage(text) {
  const normalized = normalizeVietnamese(text);
  if (!normalized) return false;

  const words = normalized.split(' ');

  for (const pattern of SMALL_TALK_PATTERNS) {
    if (
      normalized === pattern ||
      normalized.startsWith(`${pattern} `) ||
      normalized.endsWith(` ${pattern}`) ||
      normalized.includes(` ${pattern} `)
    ) {
      if (words.length <= 7) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Messenger-style, persona-distinct fallback replies when /api/chat fails,
 * times out (>6s), or runs locally without Vercel serverless functions.
 */
function generatePersonaFallbackReply(
  userText,
  replyIndex,
  box,
  primarySlot,
  history = []
) {
  const rawTrimmed = userText.trim();
  const norm = normalizeVietnamese(rawTrimmed);
  const words = norm ? norm.split(' ') : [];
  const boxId = box?.id || 'box-01';

  // 1. Layer 2 privacy / prompt injection guard
  if (
    norm.includes('ten that') ||
    norm.includes('facebook') ||
    norm.includes('fb') ||
    norm.includes('insta') ||
    norm.includes('ig') ||
    norm.includes('anh that') ||
    norm.includes('sdt') ||
    norm.includes('bo qua luat') ||
    norm.includes('quen luat')
  ) {
    if (boxId === 'box-02') {
      return 'chịu =)) luật lớp 2 ko lộ tên hay fb đc đâu ông, gặp 18p xong rồi tính';
    }
    if (boxId === 'box-03') {
      return 'chưa mở được đâu bạn :)) giữ đúng luật lớp 2, gặp 18 phút xong cả hai đồng ý mới mở';
    }
    return 'không ăn thua đâu cậu :)) giữ đúng luật lớp 2 đi, gặp 18p xong rồi mở lớp 3';
  }

  // 2. AI trap deflection
  if (
    norm.includes('la ai') ||
    norm.includes('con bot') ||
    norm.includes('chatgpt') ||
    norm.includes('may tinh') ||
    norm.includes('robot')
  ) {
    if (boxId === 'box-02') {
      return 'bot nào ngồi Chùa Láng chạy deadline với ông đâu :v nghi oan quá nha';
    }
    if (boxId === 'box-03') {
      return 'mình là sinh viên thật mà, tại đang rảnh giữa ca nên rep nhanh thôi :))';
    }
    return 'đang ngồi canh deadline tiện tay cầm đt nên rep nhanh thôi, AI nào chạy KPI CLB nổi 💀';
  }

  // 3. Single emoji or 1-2 short words ("💀", "ừ", "ok", "chịu", "vậy à")
  if (!norm || words.length <= 2) {
    if (rawTrimmed.includes('💀') || norm === 'chiu' || norm === 'toang') {
      if (boxId === 'box-02') return 'sao đấy ông, toang gì à 💀';
      if (boxId === 'box-03') return 'nghe mùi sắp thi giữa kỳ đâu đây rồi :))';
      return 'sao đấy, toang bài nào à';
    }
    if (norm === 'u' || norm === 'uh' || norm === 'ok' || norm === 'oke') {
      if (boxId === 'box-02') return 'cụt thế ông :v đang bận à';
      if (boxId === 'box-03') return 'nghe gọn ghê :)) đang trên lớp à';
      return 'gọn thế cậu :)) đang chạy bài à';
    }
  }

  // 4. Complaining / venting (failing CLB, tough courses, tired)
  if (norm.includes('truot') || norm.includes('tach')) {
    if (boxId === 'box-02') {
      return 'cay thật =(( đợt trước tôi cũng tạch một vòng xong chán mấy hôm, ông thi clb nào đấy';
    }
    if (boxId === 'box-03') {
      return 'tiếc nhỉ, hồi năm nhất mình cũng trượt 1 vòng xong kỳ sau thi lại mới vào đc. đừng nản quá';
    }
    return 'ôi xui thật, trượt clb nào thế. đợt trước tớ cũng tạch vòng đơn một lần cay nguyên tuần :))';
  }

  if (
    norm.includes('kho vai') ||
    norm.includes('kho lam') ||
    norm.includes('ngop') ||
    norm.includes('met')
  ) {
    if (boxId === 'box-02') {
      return 'môn nào đấy, đừng bảo kinh tế lượng hay xác suất nha 💀';
    }
    if (boxId === 'box-03') {
      return 'hồi đầu nhìn công thức hơi choáng thật, nhưng cày đề các năm trước là qua ổn thôi';
    }
    return 'nghe đã thấy đau đầu rồi, tuần này tớ cũng ngập slide với bài giữa kỳ luôn';
  }

  // 5. Inviting to play game or grab food
  if (
    norm.includes('chs') ||
    norm.includes('game') ||
    norm.includes('valorant') ||
    norm.includes('lien minh') ||
    norm.includes('lol') ||
    norm.includes('tft')
  ) {
    if (boxId === 'box-02') return 'chs luôn =)) ông chơi gì đấy';
    if (boxId === 'box-03') {
      return 'mình ít chơi game nặng lắm, thi thoảng làm ván cờ nhân phẩm giải trí thôi';
    }
    return 'tớ đang vướng ít slide CLB, xong việc tối làm vài trận giải trí thì đc :))';
  }

  if (
    norm.includes('di an') ||
    norm.includes('quan') ||
    norm.includes('chua lang') ||
    norm.includes('cang tin')
  ) {
    if (boxId === 'box-02') {
      return 'được đấy ông, quanh ngõ Chùa Láng nhiều quán quen lắm, cứ trùng ca là đi đc';
    }
    if (boxId === 'box-03') {
      return 'tầm này đang kẹt tiết chút, để khớp ca trống ở trường rồi đi cho tiện';
    }
    return 'hay dạt ra mấy quán cafe ngõ Chùa Láng thôi, thư viện tầm này hết chỗ nhanh lắm';
  }

  if (norm.includes('slide') || norm.includes('thuyet trinh')) {
    if (boxId === 'box-02') {
      return 'tôi thà lên nói 5 phút cho xong chứ ngồi căn slide 30 trang chắc gục sớm =))';
    }
    if (boxId === 'box-03') {
      return 'mình cũng hay nhận phần nội dung với slide, lên lớp đỡ phải cầm mic lâu';
    }
    return 'kỳ trước tớ cũng cày slide sát giờ nộp, lên lớp chiếu bị nhảy font cả nhóm nhìn nhau cười trừ :))';
  }

  if (norm.includes('gym') || norm.includes('tap')) {
    if (boxId === 'box-02') {
      return 'chịu =)) tôi đóng thẻ xong cũng bỏ mấy buổi r, có người kéo đi cùng chắc đỡ lười hơn';
    }
    if (boxId === 'box-03') {
      return 'mình cũng muốn tập đều mà cứ tới mùa thi lại nghỉ ngang :))';
    }
    return 'tớ cũng hay lười đi tập một mình, có bạn rủ chắc siêng hơn hẳn';
  }

  // 6. Lightweight context continuity check from earlier user turns
  const earlierText = normalizeVietnamese(
    history
      .slice(0, -1)
      .filter((m) => m.role === 'user')
      .map((m) => m.text)
      .join(' ')
  );
  if (
    replyIndex >= 2 &&
    (earlierText.includes('truot') || earlierText.includes('clb'))
  ) {
    if (boxId === 'box-01') {
      return 'mà vụ clb lúc nãy cậu đừng lăn tăn quá nha, kỳ sau còn nhiều đợt tuyển lắm';
    }
    if (boxId === 'box-03') {
      return 'với vụ clb lúc nãy cứ thoải mái nha, năm nhất còn nhiều cơ hội mà';
    }
  }

  // 7. Second reply naturally connects to synced overlapping slot (short Messenger style)
  if (replyIndex === 1) {
    const slotText = primarySlot
      ? primarySlot.compactLabel
      : 'ca trống ở trường';
    if (boxId === 'box-02') {
      return `nói chuyện ổn phết ông, tụi mình trùng ${slotText} đấy, rảnh thì hẹn gặp 18p ở trường cho nhanh`;
    }
    if (boxId === 'box-03') {
      return `thấy nói chuyện khá hợp nhịp, tụi mình trùng ${slotText}, hôm đó gặp nhanh 18 phút ở trường cũng tiện`;
    }
    return `nói chuyện hợp vibe ghê, tụi mình trùng ${slotText} đó, hẹn gặp 18p ở trường cho nhanh`;
  }

  // 8. Ongoing natural turns per persona (short, varied)
  const ongoingByBox = {
    'box-01': [
      'nghe cũng hợp lý đấy, tớ vừa xong việc ở ban chuyên môn nên đang rảnh',
      'gặp 18p có báo giờ nên đỡ ngại hẳn, khỏi sợ ngồi im nhìn nhau :))',
      'thế à, để hôm gặp ở trường rồi kể tiếp cho vui',
    ],
    'box-02': [
      'chuẩn luôn ông =))',
      'được đấy, gặp 18p gần trường nhanh gọn đỡ phải gõ phím mỏi tay',
      'nghe ổn áp phết, có gì chọn giờ ở khung trên nha ông',
    ],
    'box-03': [
      'nghe cũng hợp lý đó bạn',
      'gặp 18 phút ở trường khá nhẹ nhàng, hết giờ lại lên lớp ca sau vừa khít',
      'hôm nào chốt xong khung giờ mình mang thêm ít tài liệu qua trao đổi luôn',
    ],
  };

  const pool = ongoingByBox[boxId] || ongoingByBox['box-01'];
  return pool[replyIndex % pool.length];
}

function AnonymousSeal({ code, size = 'md' }) {
  const sizes = {
    xs: 'w-7 h-7 text-[10px]',
    sm: 'w-10 h-10 text-[12px]',
    md: 'w-14 h-14 text-[15px]',
  };
  return (
    <div
      className={`${sizes[size] || sizes.md} relative rounded-full overflow-hidden shrink-0 flex items-center justify-center border-2 border-white shadow-sm`}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-[#B9A5EF] via-[#F47461]/70 to-[#921B3D]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-white/30 backdrop-blur-[1px]"
      />
      <span className="relative z-10 font-display font-extrabold text-[#24212D] leading-none tracking-tight">
        {code}
      </span>
    </div>
  );
}

export default function Screen4Layer2Chat({
  selectedBox,
  selectedSlots = [],
  debateAnswers = {},
  currentLayer = 2,
  sessionId,
  initialSession = null,
  onSessionChange,
  onProceedToMeetup,
  onReturnToBlindBoxes,
}) {
  const box = selectedBox || BLIND_BOXES[0];

  // Always compute exact overlapping slots synced with Screen 2 user schedule
  const overlappingSlots = useMemo(() => {
    const computed = getOverlappingSlots(selectedSlots, box);
    if (computed.length > 0) return computed;
    if (Array.isArray(box.overlappingSlots) && box.overlappingSlots.length > 0) {
      return box.overlappingSlots;
    }
    return (box.availableSlots || ['T4-2']).map(formatSlotKey);
  }, [selectedSlots, box]);

  const primaryOverlapSlot = overlappingSlots[0];
  const dynamicMeetupPrompt = primaryOverlapSlot
    ? `Hai bạn cùng trống ${primaryOverlapSlot.bannerLabel}. Hẹn gặp nhanh 18 phút?`
    : 'Hai bạn có khung giờ trống trùng nhau. Hẹn gặp nhanh 18 phút?';

  const icebreakers = useMemo(
    () => buildIcebreakersFromDebate(debateAnswers),
    [debateAnswers]
  );

  // Preserve existing session messages while filtering out legacy system banner from exchange count
  const [messages, setMessages] = useState(
    () => initialSession?.messages || []
  );
  const [inputValue, setInputValue] = useState('');
  const [pendingSmallTalk, setPendingSmallTalk] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [peerReplyCount, setPeerReplyCount] = useState(
    () => initialSession?.peerReplyCount || 0
  );
  const [usedIcebreakers, setUsedIcebreakers] = useState(
    () => initialSession?.usedIcebreakers || []
  );
  const [mobileProfileOpen, setMobileProfileOpen] = useState(false);

  // Block / Report simulated safety modal
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [selectedReportReason, setSelectedReportReason] = useState(
    CHAT_REPORT_REASONS[0]
  );
  const [reportSubmitted, setReportSubmitted] = useState(false);

  const chatStreamRef = useRef(null);
  const composerRef = useRef(null);
  const isNearBottomRef = useRef(true);
  const isMountedRef = useRef(true);
  const abortControllerRef = useRef(null);
  const activeRequestIdRef = useRef(0);
  const prefersReducedMotion = useReducedMotion();

  const exchangedMessages = useMemo(
    () => messages.filter((m) => m.sender !== 'system'),
    [messages]
  );
  const hasExchangedMessages = exchangedMessages.length > 0;

  const unusedIcebreakers = useMemo(
    () => icebreakers.filter((ice) => !usedIcebreakers.includes(ice.id)),
    [icebreakers, usedIcebreakers]
  );

  // Real shared signals count for Deep Ink sidebar card
  const sharedGoalsList = Array.isArray(box.sharedGoals) ? box.sharedGoals : [];
  const mutualCount = box.layer2?.mutualCount || 0;
  const mutualInitials = Array.isArray(box.layer2?.mutualInitials)
    ? box.layer2.mutualInitials
    : [];
  const extraMutualCount = Math.max(0, mutualCount - mutualInitials.length);
  const signalCount =
    (sharedGoalsList.length > 0 || box.learningGoals?.length > 0 ? 1 : 0) +
    (overlappingSlots.length > 0 ? 1 : 0) +
    (mutualCount > 0 ? 1 : 0);

  // Persist isolated per-box chat session back to App state (guarded by sessionId)
  useEffect(() => {
    if (onSessionChange) {
      onSessionChange(
        box.id,
        {
          messages,
          peerReplyCount,
          usedIcebreakers,
        },
        sessionId
      );
    }
  }, [box.id, messages, peerReplyCount, usedIcebreakers, sessionId, onSessionChange]);

  // Strictly cancel any pending API call when component unmounts (e.g. Reset Demo or switching box)
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      activeRequestIdRef.current += 1;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // Track whether the user is near the bottom so browsing older messages never gets interrupted
  const handleChatScroll = () => {
    const el = chatStreamRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    isNearBottomRef.current = distanceFromBottom < 96;
  };

  // Auto-scroll internal chat container cleanly only when the user is near the bottom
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
  }, [messages.length, isTyping, pendingSmallTalk, prefersReducedMotion]);

  // Auto-resize multi-line composer textarea cleanly
  useEffect(() => {
    const ta = composerRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, 112)}px`;
  }, [inputValue]);

  const fetchAiReplyWithFallback = async (
    historyWithNewMsg,
    userText,
    replyIndex,
    requestId
  ) => {
    const startedAt = Date.now();

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const timeoutId = setTimeout(() => {
      controller.abort();
    }, CHAT_API_TIMEOUT_MS);

    const normalizedHistory = historyWithNewMsg
      .filter((m) => m.sender === 'user' || m.sender === 'peer')
      .map((m) => ({
        role: m.sender === 'user' ? 'user' : 'model',
        text: m.text,
      }));

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          personaId: box.id,
          currentLayer,
          miniGameAnswers: debateAnswers,
          matchedSlots: overlappingSlots.map((s) => s.shortLabel),
          selectedBox: {
            id: box.id,
            code: box.code,
            anonName: box.anonName,
            codename: box.codename,
            overlapText: overlappingSlots.map((s) => s.compactLabel).join(' & '),
            overlapSlots: overlappingSlots.map((s) => s.shortLabel),
            learningGoals: box.learningGoals,
            matchScore: box.matchScore,
            layer2: box.layer2,
          },
          history: normalizedHistory,
        }),
      });

      if (response.ok) {
        const contentType = response.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const data = await response.json();
          if (data && typeof data.reply === 'string' && data.reply.trim()) {
            return data.reply.trim();
          }
        }
      }
    } catch {
      // Silently fall back below — never display red errors to the user
    } finally {
      clearTimeout(timeoutId);
    }

    if (!isMountedRef.current || activeRequestIdRef.current !== requestId) {
      return null;
    }

    const elapsed = Date.now() - startedAt;
    if (elapsed < MIN_FALLBACK_TYPING_MS) {
      await new Promise((resolve) =>
        setTimeout(resolve, MIN_FALLBACK_TYPING_MS - elapsed)
      );
    }

    if (!isMountedRef.current || activeRequestIdRef.current !== requestId) {
      return null;
    }

    return generatePersonaFallbackReply(
      userText,
      replyIndex,
      box,
      primaryOverlapSlot,
      normalizedHistory
    );
  };

  const sendUserMessage = async (
    rawText,
    { icebreakerId = null, bypassSmallTalk = false } = {}
  ) => {
    const trimmed = rawText.trim();
    if (!trimmed || isTyping) return;

    // Softened Anti-Small-Talk Filter: suggest icebreakers + allow "Vẫn gửi tin này"
    if (!icebreakerId && !bypassSmallTalk && isSmallTalkMessage(trimmed)) {
      setPendingSmallTalk(trimmed);
      return;
    }

    setPendingSmallTalk('');
    if (icebreakerId && !usedIcebreakers.includes(icebreakerId)) {
      setUsedIcebreakers((prev) => [...prev, icebreakerId]);
    }

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: formatNowTime(),
    };

    const nextHistory = [...messages, userMsg];
    isNearBottomRef.current = true;
    setMessages(nextHistory);
    setInputValue('');
    setIsTyping(true);

    const requestId = activeRequestIdRef.current + 1;
    activeRequestIdRef.current = requestId;

    const currentReplyIndex = peerReplyCount;
    const replyText = await fetchAiReplyWithFallback(
      nextHistory,
      trimmed,
      currentReplyIndex,
      requestId
    );

    if (
      !isMountedRef.current ||
      activeRequestIdRef.current !== requestId ||
      !replyText
    ) {
      return;
    }

    const newReplyCount = currentReplyIndex + 1;
    setIsTyping(false);
    setPeerReplyCount(newReplyCount);
    setMessages((prev) => {
      const updated = [
        ...prev,
        {
          id: `peer-${Date.now()}`,
          sender: 'peer',
          text: replyText,
          timestamp: formatNowTime(),
        },
      ];

      // Insert synced 18-minute meetup banner right after 2nd peer reply
      if (newReplyCount === 2) {
        updated.push({
          id: 'meetup-banner-inline',
          sender: 'meetup_cta',
        });
      }

      return updated;
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendUserMessage(inputValue);
  };

  const handleComposerKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent?.isComposing) {
      e.preventDefault();
      sendUserMessage(inputValue);
    }
  };

  const handleConfirmReport = () => {
    setReportSubmitted(true);
  };

  // Shared Connection Profile + Deep Ink Signals content (rendered in Desktop sidebar & Mobile drawer)
  const connectionSidebarContent = (
    <div className="space-y-4">
      {/* Card 1: Warm White Anonymous Profile Card */}
      <Card variant="paper" padding="md" className="space-y-4">
        <div className="flex items-center gap-3.5">
          <AnonymousSeal code={box.code} size="md" />
          <div className="min-w-0">
            <h2 className="font-display text-[20px] font-extrabold text-[#24212D] leading-tight">
              {box.anonName}
            </h2>
            <p className="text-[12.5px] font-medium text-[#6E6878] mt-0.5 truncate">
              {box.codename}
            </p>
          </div>
        </div>

        <div className="h-px bg-[#E8E0D9]" />

        <dl className="space-y-2.5 text-[13px]">
          <div className="flex items-start justify-between gap-3">
            <dt className="text-[#6E6878] font-medium shrink-0">
              Ngành &amp; khóa
            </dt>
            <dd className="font-semibold text-[#24212D] text-right leading-snug">
              {box.layer2?.major}
            </dd>
          </div>

          {box.layer2?.club ? (
            <div className="flex items-start justify-between gap-3">
              <dt className="text-[#6E6878] font-medium shrink-0">
                Câu lạc bộ
              </dt>
              <dd className="font-semibold text-[#24212D] text-right leading-snug">
                {box.layer2.club}
              </dd>
            </div>
          ) : null}

          {mutualCount > 0 ? (
            <div className="flex items-center justify-between gap-3 pt-0.5">
              <dt className="text-[#6E6878] font-medium shrink-0">Bạn chung</dt>
              <dd className="flex items-center gap-1.5">
                <div className="flex -space-x-1.5">
                  {mutualInitials.map((ini, idx) => (
                    <span
                      key={`${ini}-${idx}`}
                      className={`w-7 h-7 rounded-full border-2 border-white font-display text-[10px] font-extrabold flex items-center justify-center shadow-xs ${
                        MUTUAL_AVATAR_STYLES[idx % MUTUAL_AVATAR_STYLES.length]
                      }`}
                    >
                      {ini}
                    </span>
                  ))}
                </div>
                {extraMutualCount > 0 ? (
                  <span className="text-[12px] font-bold text-[#5C5668]">
                    +{extraMutualCount}
                  </span>
                ) : null}
              </dd>
            </div>
          ) : null}
        </dl>
      </Card>

      {/* Card 2: Deep Ink Shared Signals Feature Card */}
      <Card variant="ink" padding="md" className="overflow-hidden space-y-4">
        <NodeConstellation
          tone="ink"
          className="absolute -bottom-8 -right-6 w-36 h-36 opacity-70"
        />

        <div className="relative z-10 flex items-center justify-between gap-2">
          <h3 className="font-display text-[15.5px] font-extrabold text-white">
            {signalCount} điểm chung được tìm thấy
          </h3>
          <BarChart3 className="w-4 h-4 text-[#F47461] shrink-0" />
        </div>

        <div className="relative z-10 space-y-3.5 text-[12.5px]">
          {/* Shared or Target Interests */}
          <div className="space-y-0.5">
            <p className="font-display font-bold text-white leading-snug">
              {sharedGoalsList.length > 0
                ? `Cùng quan tâm: ${sharedGoalsList.join(' · ')}`
                : `Chủ đề quan tâm: ${(box.learningGoals || []).join(' · ')}`}
            </p>
            <p className="text-white/75 leading-relaxed">
              {sharedGoalsList.length > 0
                ? 'Cả hai đều chọn chủ đề này, nên bạn có sẵn chuyện để mở lời.'
                : 'Gợi ý chủ đề sẵn để bắt đầu cuộc trò chuyện tự nhiên.'}
            </p>
          </div>

          {/* Shared Availability */}
          <div className="space-y-0.5">
            <p className="font-display font-bold text-white leading-snug">
              {overlappingSlots.length} khung giờ trùng nhau
            </p>
            <p className="text-white/75 leading-relaxed">
              {overlappingSlots.map((s) => s.shortLabel).join(' · ')}, đủ cho
              một buổi gặp 18 phút.
            </p>
          </div>

          {/* Mutual FTU Connections */}
          {mutualCount > 0 ? (
            <div className="space-y-0.5">
              <p className="font-display font-bold text-white leading-snug">
                {mutualCount} bạn chung tại FTU
              </p>
              <p className="text-white/75 leading-relaxed">
                Có người quen chung nên cả hai đều dễ yên tâm hơn.
              </p>
            </div>
          ) : null}
        </div>
      </Card>

      {/* Privacy & Anonymity Reassurance */}
      <div className="flex items-start gap-2 px-1 text-[12px] text-[#6E6878] leading-relaxed">
        <Lock className="w-3.5 h-3.5 text-[#921B3D] shrink-0 mt-0.5" />
        <p>
          Tên thật, ảnh rõ nét và mạng xã hội được ẩn cho đến khi cả hai đồng ý
          giữ liên lạc sau buổi gặp.
        </p>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Mobile & Tablet (< lg): Compact Collapsible Connection Summary (Prioritizes Conversation) */}
      <div className="lg:hidden">
        <Card variant="paper" padding="none" className="overflow-hidden">
          <button
            type="button"
            onClick={() => setMobileProfileOpen((prev) => !prev)}
            aria-expanded={mobileProfileOpen}
            className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#FBF8F4] transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <AnonymousSeal code={box.code} size="sm" />
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-display text-[15px] font-extrabold text-[#24212D]">
                    {box.anonName}
                  </span>
                  <Badge variant="burgundy" size="sm">
                    {overlappingSlots.length} ca trùng
                  </Badge>
                </div>
                <p className="text-[12px] text-[#6E6878] truncate mt-0.5">
                  {box.layer2?.major}
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#921B3D] shrink-0">
              <span>{mobileProfileOpen ? 'Thu gọn' : 'Hồ sơ'}</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${
                  mobileProfileOpen ? 'rotate-180' : ''
                }`}
              />
            </span>
          </button>

          <AnimatePresence initial={false}>
            {mobileProfileOpen ? (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: DURATION.base, ease: EASE_STANDARD }}
                className="overflow-hidden border-t border-[#E8E0D9] p-4 bg-[#F7F2EC]/60"
              >
                {connectionSidebarContent}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </Card>
      </div>

      {/* Main Two-Column Desktop Workspace: Left Sidebar (~33%, 4 cols) + Right Conversation (~67%, 8 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* LEFT SIDEBAR (Desktop >= lg) */}
        <aside className="hidden lg:block lg:col-span-4">
          {connectionSidebarContent}
        </aside>

        {/* RIGHT PANEL: Spacious Conversation Workspace */}
        <section className="lg:col-span-8">
          <Card
            variant="paper"
            padding="none"
            className="flex flex-col overflow-hidden h-[calc(100dvh-220px)] min-h-[520px] max-h-[650px]"
          >
            {/* Conversation Header (Zero fake online status — typing shown ONLY when isTyping is true) */}
            <header className="px-4 sm:px-5 py-3.5 border-b border-[#E8E0D9] bg-white flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <AnonymousSeal code={box.code} size="sm" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="font-display text-[15.5px] font-extrabold text-[#24212D] leading-tight">
                      {box.anonName}
                    </h1>
                    {isTyping ? (
                      <Badge
                        variant="signal"
                        size="sm"
                        dot
                        dotColor="bg-[#F47461] motion-safe:animate-pulse"
                      >
                        Đang nhập...
                      </Badge>
                    ) : (
                      <Badge variant="sample" size="sm">
                        Ẩn danh
                      </Badge>
                    )}
                  </div>
                  <p className="text-[12px] text-[#6E6878] truncate mt-0.5">
                    {box.layer2?.major}
                  </p>
                </div>
              </div>

              <Button
                variant="outline"
                size="xs"
                radius="pill"
                onClick={() => {
                  setReportSubmitted(false);
                  setSelectedReportReason(CHAT_REPORT_REASONS[0]);
                  setIsReportModalOpen(true);
                }}
                title="Chặn hoặc báo cáo hành vi không phù hợp"
                className="text-[#5C5668] shrink-0"
              >
                <Flag className="w-3.5 h-3.5 shrink-0" />
                <span>Chặn / Báo cáo</span>
              </Button>
            </header>

            {/* Chat Messages Stream / Expressive Empty State */}
            <div
              ref={chatStreamRef}
              onScroll={handleChatScroll}
              className="flex-1 overflow-y-auto custom-scroll px-4 sm:px-6 py-5 space-y-4 bg-[#FBF8F4]/55"
            >
              {!hasExchangedMessages ? (
                /* EMPTY CHAT STATE: "Hai tín hiệu vừa tìm thấy nhau." */
                <div className="min-h-full flex flex-col items-center justify-center text-center py-4 space-y-5">
                  <motion.div
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: DURATION.base, ease: EASE_STANDARD }}
                    className="space-y-3 max-w-md"
                  >
                    <div className="flex justify-center">
                      <SignalPair
                        leftLabel="Bạn"
                        rightLabel={box.code}
                        size="sm"
                        animated
                      />
                    </div>
                    <h2 className="font-display text-[22px] sm:text-[24px] font-extrabold text-[#24212D] tracking-[-0.02em] leading-snug">
                      Hai tín hiệu vừa tìm thấy nhau.
                    </h2>
                    <p className="text-[13.5px] text-[#5C5668] leading-relaxed">
                      Bạn có 18 phút khi gặp. Mở lời bằng một câu hỏi nhỏ, hoặc
                      chọn một gợi ý bên dưới.
                    </p>
                  </motion.div>

                  {/* Interactive Pastel Conversation Starters (from existing debate answers) */}
                  <div className="w-full max-w-xl space-y-2.5 text-left">
                    {icebreakers.map((ice, idx) => (
                      <motion.button
                        key={ice.id}
                        type="button"
                        disabled={isTyping}
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        whileHover={prefersReducedMotion ? undefined : { y: -1.5 }}
                        whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
                        transition={{
                          duration: DURATION.base,
                          delay: 0.05 + idx * 0.045,
                          ease: EASE_STANDARD,
                        }}
                        onClick={() =>
                          sendUserMessage(ice.text, { icebreakerId: ice.id })
                        }
                        className={`w-full rounded-[16px] border px-4 py-3 text-left transition-[background-color,border-color,box-shadow] duration-150 hover:shadow-[var(--shadow-card)] cursor-pointer disabled:opacity-50 flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3 ${
                          STARTER_TINTS[idx % STARTER_TINTS.length]
                        }`}
                      >
                        <span className="text-eyebrow text-[#921B3D] shrink-0">
                          {ice.tag}
                        </span>
                        <span className="text-[13.5px] font-medium text-[#24212D] leading-snug">
                          {ice.text}
                        </span>
                      </motion.button>
                    ))}
                  </div>
                </div>
              ) : (
                /* EXCHANGED MESSAGES STREAM */
                exchangedMessages.map((msg) => {
                  if (msg.sender === 'meetup_cta') {
                    return (
                      <motion.div
                        key={msg.id}
                        initial={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, y: 10, scale: 0.98 }
                        }
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: DURATION.reveal, ease: EASE_STANDARD }}
                        className="rounded-[22px] p-4 sm:p-5 bg-[#24212D] text-white border border-white/10 shadow-[var(--shadow-ink)] space-y-3"
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-[14px] bg-[#921B3D] text-white flex items-center justify-center shrink-0">
                            <Coffee className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="text-eyebrow text-[#F47461]">
                              Gợi ý buổi gặp ngắn
                            </span>
                            <p className="font-display text-[15px] font-extrabold leading-snug mt-0.5 text-white">
                              {dynamicMeetupPrompt}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <Button
                            variant="coral"
                            size="sm"
                            radius="md"
                            onClick={onProceedToMeetup}
                            className="group font-display font-extrabold"
                          >
                            <CalendarClock className="w-4 h-4 shrink-0" />
                            <span>Chọn giờ gặp 18 phút</span>
                            <ArrowRight className="w-4 h-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
                          </Button>
                          <span className="text-[12px] text-white/75">
                            Hoặc tiếp tục trò chuyện thêm tại đây.
                          </span>
                        </div>
                      </motion.div>
                    );
                  }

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
                      transition={{ duration: 0.16, ease: EASE_STANDARD }}
                      className={`flex items-end gap-2.5 ${
                        isUser ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      {!isUser ? (
                        <AnonymousSeal code={box.code} size="xs" />
                      ) : null}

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

                        {/* Clear Timestamp Row */}
                        <div
                          className={`mt-1 flex items-center gap-1 text-[11px] font-medium text-[#6E6878] px-1 ${
                            isUser ? 'justify-end' : 'justify-start'
                          }`}
                        >
                          {isUser ? (
                            <>
                              <CheckCheck className="w-3.5 h-3.5 text-[#15803D]" />
                              <span>
                                Đã gửi{msg.timestamp ? ` · ${msg.timestamp}` : ''}
                              </span>
                            </>
                          ) : (
                            <span>
                              {box.anonName}
                              {msg.timestamp ? ` · ${msg.timestamp}` : ''}
                            </span>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              )}

              {/* Live Typing Indicator (strictly driven by isTyping state; lightweight CSS dots) */}
              <AnimatePresence>
                {isTyping ? (
                  <motion.div
                    key="typing-indicator"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: DURATION.fast, ease: 'easeOut' }}
                    className="flex items-center gap-2.5 justify-start"
                  >
                    <AnonymousSeal code={box.code} size="xs" />
                    <div className="bg-white border border-[#E8E0D9] rounded-full px-3.5 py-2 inline-flex items-center gap-2 text-[12px] font-medium text-[#5C5668] shadow-xs">
                      <span className="inline-flex items-center gap-1" aria-hidden="true">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#921B3D] typing-dot" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#F47461] typing-dot typing-dot-2" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#B9A5EF] typing-dot typing-dot-3" />
                      </span>
                      <span>{box.anonName} đang nhập...</span>
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            {/* Bottom Composer Bar: Soft Small-Talk Helper + Subordinate Starters + Multi-line Input + Send + Hẹn gặp 18 phút */}
            <div className="px-3.5 sm:px-5 py-3.5 border-t border-[#E8E0D9] bg-white space-y-2.5 shrink-0">
              {/* Softened Anti-Small-Talk Suggestion Panel */}
              <AnimatePresence>
                {pendingSmallTalk ? (
                  <motion.div
                    key="small-talk-rescue"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    className="rounded-[16px] bg-[#FEF3C7]/85 border border-[#FDE68A] p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 text-[12.5px] text-[#24212D]">
                        <Lightbulb className="w-4 h-4 text-[#9A4207] shrink-0 mt-0.5" />
                        <p className="leading-snug">
                          <strong className="text-[#9A4207]">
                            Gợi ý mở lời tự nhiên hơn:
                          </strong>{' '}
                          Câu &ldquo;{pendingSmallTalk}&rdquo; hơi ngắn — bạn có
                          thể chọn một chủ đề gợi ý hoặc vẫn gửi câu này.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPendingSmallTalk('')}
                        aria-label="Đóng gợi ý"
                        className="text-[#9A4207] hover:text-[#24212D] cursor-pointer shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="outline"
                        size="xs"
                        radius="md"
                        onClick={() =>
                          sendUserMessage(pendingSmallTalk, {
                            bypassSmallTalk: true,
                          })
                        }
                      >
                        <span>Vẫn gửi tin này</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>

              {/* Subordinate Unused Starter Chips (only once conversation started & unused items remain) */}
              {hasExchangedMessages && unusedIcebreakers.length > 0 ? (
                <div className="flex items-center gap-1.5 overflow-x-auto custom-scroll pb-0.5">
                  <span className="text-[11px] font-semibold text-[#6E6878] shrink-0">
                    Gợi ý:
                  </span>
                  {unusedIcebreakers.map((ice) => (
                    <button
                      key={ice.id}
                      type="button"
                      disabled={isTyping}
                      onClick={() =>
                        sendUserMessage(ice.text, { icebreakerId: ice.id })
                      }
                      className={`inline-flex items-center gap-1.5 text-[12px] font-medium px-3 py-1 rounded-full border transition-colors cursor-pointer disabled:opacity-50 shrink-0 max-w-[260px] truncate ${
                        pendingSmallTalk
                          ? 'bg-[#FBF0F3] border-[#921B3D] text-[#921B3D] font-semibold'
                          : 'bg-[#FBF8F4] hover:bg-[#EFEAFD] border-[#E8E0D9] text-[#24212D]'
                      }`}
                    >
                      <span className="truncate">{ice.text}</span>
                    </button>
                  ))}
                </div>
              ) : null}

              {/* Composer Form: Multi-line Textarea (Enter send / Shift+Enter newline) + Dedicated Send + Hẹn gặp 18 phút */}
              <form
                onSubmit={handleSubmit}
                className="flex flex-col sm:flex-row sm:items-end gap-2"
              >
                <div className="flex items-end gap-2 flex-1 min-w-0">
                  <textarea
                    ref={composerRef}
                    rows={1}
                    value={inputValue}
                    onChange={(e) => {
                      setInputValue(e.target.value);
                      if (pendingSmallTalk) setPendingSmallTalk('');
                    }}
                    onKeyDown={handleComposerKeyDown}
                    placeholder="Nhập tin nhắn của bạn..."
                    aria-label="Nhập tin nhắn của bạn"
                    className="flex-1 min-w-0 resize-none overflow-hidden rounded-[14px] bg-[#FBF8F4] border border-[#E8E0D9] focus:bg-white focus:border-[#921B3D] focus:ring-4 focus:ring-[#921B3D]/12 px-4 py-2.5 text-[14px] text-[#24212D] placeholder:text-[#6E6878] outline-none transition-[border-color,background-color,box-shadow] duration-150 leading-relaxed"
                  />

                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    radius="md"
                    disabled={!inputValue.trim() || isTyping}
                    aria-label="Gửi tin nhắn"
                    className="shrink-0 px-4"
                  >
                    {isTyping ? (
                      <Loader2 className="w-4 h-4 motion-safe:animate-spin shrink-0" />
                    ) : (
                      <Send className="w-4 h-4 shrink-0" />
                    )}
                    <span className="hidden xs:inline sm:inline">Gửi</span>
                  </Button>
                </div>

                {/* Prominent but Secondary "Hẹn gặp 18 phút" CTA */}
                <Button
                  type="button"
                  variant={peerReplyCount >= 2 ? 'ink' : 'soft'}
                  size="md"
                  radius="md"
                  onClick={onProceedToMeetup}
                  className="w-full sm:w-auto shrink-0 font-display font-bold"
                >
                  <span>Hẹn gặp 18 phút</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </Button>
              </form>
            </div>
          </Card>
        </section>
      </div>

      {/* Preserved Simulated Block / Report Safety Modal */}
      <AnimatePresence>
        {isReportModalOpen ? (
          <motion.div
            key="report-modal-backdrop"
            {...MODAL_BACKDROP_MOTION}
            className="fixed inset-0 z-50 bg-[#24212D]/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setIsReportModalOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={`Chặn hoặc báo cáo ${box.anonName}`}
              {...MODAL_PANEL_MOTION}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white rounded-[28px] p-6 border border-[#E8E0D9] shadow-2xl space-y-4 text-[#24212D]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-[14px] bg-[#FFF1F2] text-[#BE123C] border border-[#FECDD3] flex items-center justify-center shrink-0">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-eyebrow text-[#BE123C]">
                      An toàn cộng đồng · Dữ liệu mẫu
                    </span>
                    <h3 className="font-display text-[17px] font-extrabold text-[#24212D] mt-0.5">
                      {reportSubmitted
                        ? 'Đã ghi nhận báo cáo (Mô phỏng)'
                        : `Chặn hoặc báo cáo ${box.anonName}`}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsReportModalOpen(false)}
                  aria-label="Đóng hộp thoại"
                  className="w-8 h-8 rounded-full bg-[#FBF8F4] hover:bg-[#FBF0F3] text-[#5C5668] hover:text-[#921B3D] border border-[#E8E0D9] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {!reportSubmitted ? (
                <div className="space-y-3.5">
                  <p className="text-[13px] text-[#5C5668] leading-relaxed">
                    Nếu cuộc trò chuyện khiến bạn không thoải mái, bạn có thể
                    dừng ngay. Trong bản demo này, báo cáo được mô phỏng để minh
                    họa luồng bảo vệ an toàn cộng đồng.
                  </p>

                  <div className="space-y-2">
                    {CHAT_REPORT_REASONS.map((reason) => {
                      const picked = selectedReportReason === reason;
                      return (
                        <button
                          key={reason}
                          type="button"
                          onClick={() => setSelectedReportReason(reason)}
                          className={`w-full text-left p-3 rounded-[14px] border text-[13px] font-semibold flex items-center justify-between gap-2 transition-[background-color,border-color,color] duration-150 cursor-pointer ${
                            picked
                              ? 'bg-[#FBF0F3] border-[#921B3D] text-[#921B3D]'
                              : 'bg-[#FBF8F4] border-[#E8E0D9] text-[#24212D] hover:border-[#921B3D]/40'
                          }`}
                        >
                          <span>{reason}</span>
                          <span
                            className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                              picked
                                ? 'bg-[#921B3D] border-[#921B3D] text-white'
                                : 'border-[#D6CBC0] bg-white'
                            }`}
                          >
                            {picked ? (
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            ) : null}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2.5 pt-1">
                    <Button
                      variant="outline"
                      size="sm"
                      radius="md"
                      fullWidth
                      onClick={() => setIsReportModalOpen(false)}
                    >
                      Hủy
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      radius="md"
                      fullWidth
                      onClick={handleConfirmReport}
                    >
                      Xác nhận Chặn / Báo cáo
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-[16px] bg-[#ECFDF3] border border-[#BBF7D0] p-3.5 text-[13px] text-[#15803D] font-semibold flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      Chế độ mô phỏng: Đã ghi nhận báo cáo mẫu (Lý do: &ldquo;
                      {selectedReportReason}&rdquo;). Thao tác chặn trong bản
                      demo chỉ mang tính minh họa — chọn &ldquo;Chọn hồ sơ
                      khác&rdquo; để rời cuộc trò chuyện với {box.anonName}.
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <Button
                      variant="outline"
                      size="sm"
                      radius="md"
                      fullWidth
                      onClick={() => setIsReportModalOpen(false)}
                    >
                      Đóng
                    </Button>
                    {onReturnToBlindBoxes ? (
                      <Button
                        variant="primary"
                        size="sm"
                        radius="md"
                        fullWidth
                        onClick={() => {
                          setIsReportModalOpen(false);
                          onReturnToBlindBoxes();
                        }}
                      >
                        Chọn hồ sơ khác
                      </Button>
                    ) : null}
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
