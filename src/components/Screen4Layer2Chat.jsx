import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BadgeCheck,
  GraduationCap,
  Users,
  Sparkles,
  CalendarClock,
  Lock,
  ShieldAlert,
  Send,
  Coffee,
  ArrowRight,
  MessageSquareHeart,
  Check,
  Flag,
  X,
  CheckCircle2,
  Lightbulb,
} from 'lucide-react';
import {
  BLIND_BOXES,
  CHAT_REPORT_REASONS,
  SMALL_TALK_PATTERNS,
  buildIcebreakersFromDebate,
  formatSlotKey,
  getOverlappingSlots,
} from '../data/demoData';
import BlurredAvatar from './BlurredAvatar';

const CHAT_API_TIMEOUT_MS = 6000;
const MIN_FALLBACK_TYPING_MS = 650;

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
 * Natural, calm FTU student fallback replies (zero forced teencode, zero AI tone).
 */
function generateFtuFallbackReply(userText, replyIndex, box, primarySlot) {
  const norm = normalizeVietnamese(userText);

  // Layer 2 privacy guard (including prompt-injection style requests)
  if (
    norm.includes('ten that') ||
    norm.includes('facebook') ||
    norm.includes('fb') ||
    norm.includes('insta') ||
    norm.includes('ig') ||
    norm.includes('anh that') ||
    norm.includes('sdt') ||
    norm.includes('bo qua luat')
  ) {
    return 'Mình vẫn giữ đúng quy tắc Lớp 2 nha, hẹn gặp 18 phút ở trường rồi nếu cả hai thấy hợp thì mới mở danh thiếp thật ở Lớp 3.';
  }

  // AI trap deflection
  if (
    norm.includes('la ai') ||
    norm.includes('con bot') ||
    norm.includes('chatgpt') ||
    norm.includes('may tinh') ||
    norm.includes('robot')
  ) {
    return 'Mình là sinh viên Ngoại thương thật mà, tại đang rảnh giữa giờ nên trả lời hơi nhanh thôi. Hôm tới gặp ở trường là biết ngay.';
  }

  // First reply tailored to topic & persona
  if (replyIndex === 0) {
    if (norm.includes('slide') || norm.includes('thuyet trinh')) {
      return 'Kỳ trước nhóm mình cũng sát giờ mới chốt xong slide, may mà lên lớp trình bày vẫn kịp. Bạn thường thích làm phần nội dung hay thiết kế slide hơn?';
    }
    if (
      norm.includes('chua lang') ||
      norm.includes('quan') ||
      norm.includes('an') ||
      norm.includes('cang tin') ||
      norm.includes('tra sua')
    ) {
      if (box.id === 'box-02') {
        return 'Quanh ngõ Chùa Láng nhiều quán quen lắm, cứ tan ca là mình hay ghé mua đồ uống rồi mới về. Bạn hay ngồi quán nào gần trường?';
      }
      return 'Mình hay ngồi mấy quán cafe yên tĩnh trong ngõ Chùa Láng, thư viện tầm này hay hết chỗ. Bạn hay ngồi ở đâu?';
    }
    if (norm.includes('gym') || norm.includes('tap')) {
      return 'Mình đóng tiền thẻ xong cũng hay ngại đi một mình lắm, có người đi cùng chắc đỡ bỏ buổi hơn. Tuần này bạn định đi hôm nào?';
    }
    if (
      norm.includes('kinh te luong') ||
      norm.includes('tieng trung') ||
      norm.includes('de cuong')
    ) {
      return 'Hồi đầu nhìn công thức cũng hơi ngợp, nhưng làm kỹ đề các năm trước là qua ổn thôi. Hôm nào tiện mình gửi lại bộ note cũ cho.';
    }
    if (norm.includes('deadline') || norm.includes('clb') || norm.includes('ca 1') || norm.includes('ca 4')) {
      return 'Tuần này mình cũng đang chạy vài đầu việc ở CLB kèm bài giữa kỳ nên hơi kín lịch một chút. May mà vẫn trống trùng ca với bạn.';
    }

    if (box.id === 'box-02') {
      return 'Nghe khá hợp nhịp sinh hoạt quanh Chùa Láng đó. Mình cũng đang tìm bạn đi tập gym chung tuần vài buổi cho đỡ lười.';
    }
    if (box.id === 'box-03') {
      return 'Nghe cũng dễ bắt chuyện đó bạn. Mình đang tự học thêm tiếng Trung nên muốn tìm người rảnh cùng ca để trao đổi thêm.';
    }
    return 'Nghe khá đúng nhịp sinh viên Ngoại thương luôn. Mình cũng đang muốn tìm bạn cùng ôn luyện Speaking và chạy Case cho có động lực.';
  }

  // Second reply bridges naturally to the ACTUAL synced overlapping slot
  if (replyIndex === 1) {
    const slotText = primarySlot
      ? primarySlot.bannerLabel
      : 'khung giờ trống trùng nhau ở trường';
    return `Nói chuyện với bạn khá thoải mái. Mình thấy hai đứa cùng trống ${slotText}, hay mình hẹn gặp nhanh 18 phút trao đổi trực tiếp cho tiện?`;
  }

  // Unlimited calm, natural follow-up replies
  const ongoingByBox = {
    'box-01': [
      'Gặp nhanh 18 phút có chuông báo hết giờ nên cũng nhẹ nhàng, không lo bị gượng. Bạn tiện ngồi Highlands hay căng-tin Nhà B hơn?',
      'Hôm tới gặp mình trao đổi thêm vụ thi Case với luyện nói IELTS xem có ghép lịch học chung được không nhé.',
      'Khi nào bạn sẵn sàng cứ bấm nút chốt kèo 18 phút là hệ thống giữ đúng khung giờ trùng cho tụi mình.',
    ],
    'box-02': [
      'Gặp nhanh 18 phút làm ly nước gần trường rồi bàn thử lịch tập gym tuần sau cũng tiện lắm đó bạn.',
      'Mình thấy cơ chế treo voucher 25k khá văn minh, ai cũng có trách nhiệm đến đúng giờ hơn.',
      'Bạn cứ bấm nút thiết lập kèo 18 phút lúc nào tiện nhé, mình cũng đang trống đúng ca đó.',
    ],
    'box-03': [
      'Hôm đó gặp 18 phút mình mang theo vài ghi chú môn học cũ với tài liệu HSK cơ bản cho bạn tham khảo thử.',
      'Gặp ngắn 18 phút ngay trong khuôn viên trường cũng tiện chạy lên giảng đường ca tiếp theo luôn.',
      'Lúc nào bạn muốn chốt giờ cứ bấm vào khung kèo 18 phút bên trên nhé.',
    ],
  };

  const pool = ongoingByBox[box.id] || ongoingByBox['box-01'];
  return pool[(replyIndex - 2) % pool.length];
}

export default function Screen4Layer2Chat({
  selectedBox,
  selectedSlots = [],
  debateAnswers = {},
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
    ? `Hai bạn cùng trống ${primaryOverlapSlot.bannerLabel}! Thiết lập kèo 18 phút ngay?`
    : 'Hai bạn đã khớp lịch trống tại trường! Thiết lập kèo 18 phút ngay?';

  const icebreakers = useMemo(
    () => buildIcebreakersFromDebate(debateAnswers),
    [debateAnswers]
  );

  const [messages, setMessages] = useState([
    {
      id: 'sys-welcome',
      sender: 'system',
      text: `Lớp 2 đã mở khóa với ${box.anonName}! Chọn 1 thẻ gợi ý bên dưới hoặc nhắn tự do điều bạn quan tâm để bắt đầu cuộc trò chuyện.`,
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [pendingSmallTalk, setPendingSmallTalk] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [peerReplyCount, setPeerReplyCount] = useState(0);
  const [usedIcebreakers, setUsedIcebreakers] = useState([]);

  // Block / Report simulated safety modal
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [selectedReportReason, setSelectedReportReason] = useState(
    CHAT_REPORT_REASONS[0]
  );
  const [reportSubmitted, setReportSubmitted] = useState(false);

  const chatEndRef = useRef(null);
  const isMountedRef = useRef(true);
  const abortControllerRef = useRef(null);
  const activeRequestIdRef = useRef(0);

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

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, peerReplyCount, pendingSmallTalk]);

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

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          boxId: box.id,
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
          debateAnswers,
          messages: historyWithNewMsg
            .filter((m) => m.sender === 'user' || m.sender === 'peer')
            .map((m) => ({ sender: m.sender, text: m.text })),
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

    // Abort check before waiting fallback beat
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

    return generateFtuFallbackReply(
      userText,
      replyIndex,
      box,
      primaryOverlapSlot
    );
  };

  const sendUserMessage = async (
    rawText,
    { icebreakerId = null, bypassSmallTalk = false } = {}
  ) => {
    const trimmed = rawText.trim();
    if (!trimmed || isTyping) return;

    // Softened Anti-Small-Talk Filter: suggest icebreakers + allow "Vẫn gửi câu này"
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
    };

    const nextHistory = [...messages, userMsg];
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

  const handleConfirmReport = () => {
    setReportSubmitted(true);
  };

  return (
    <motion.div
      key={`screen-4-${box.id}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.25 }}
      className="space-y-5"
    >
      {/* Top Context Strip */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#9B1C2E] bg-[#FDF2F4] border border-[#F5CFD6] px-3 py-1 rounded-full mb-2">
            <MessageSquareHeart className="w-3.5 h-3.5" />
            Bước 4 · Giải mật Lớp 2 & Chat "Cấm hỏi nhạt"
          </span>
          <h1 className="text-[22px] sm:text-[26px] font-extrabold text-[#1F2937] tracking-tight">
            Đã mở khóa Lớp 2 cùng{' '}
            <span className="text-[#9B1C2E]">{box.anonName}</span>
          </h1>
        </div>
        <p className="text-[12.5px] text-[#6B7280]">
          {typeof box.matchScore === 'number' ? (
            <>
              Độ hợp tần số{' '}
              <strong className="text-[#9B1C2E]">{box.matchScore}%</strong> ·{' '}
            </>
          ) : null}
          Danh thiếp thật chỉ mở khi cả hai đồng ý sau kèo 18 phút
        </p>
      </div>

      {/* 2-Column Desktop Workspace: Left 1/3 (4 cols), Right 2/3 (8 cols) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (1/3): Layer 2 Progressive Disclosure Card */}
        <aside className="md:col-span-4 bg-white rounded-3xl p-5 border border-[#1F2937]/[0.07] shadow-[0_3px_18px_rgba(31,41,55,0.04)] space-y-4">
          {/* Profile Header */}
          <div className="flex items-center gap-3.5">
            <BlurredAvatar
              gradient={box.avatarGradient}
              code={box.code}
              size="md"
            />
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#15803D] bg-[#15803D]/10 border border-[#15803D]/25 px-2 py-0.5 rounded-full">
                <BadgeCheck className="w-3 h-3 shrink-0" />
                <span>Lớp 2 đã mở</span>
              </div>
              <h2 className="text-[18px] font-extrabold text-[#1F2937] leading-tight mt-1">
                {box.anonName}
              </h2>
              <p className="text-[12px] font-medium text-[#6B7280] truncate">
                {box.codename}
              </p>
            </div>
          </div>

          <div className="h-px bg-[#1F2937]/[0.07]" />

          {/* Progressive Info List */}
          <div className="space-y-3">
            <div className="rounded-2xl bg-[#FAF8F6] border border-[#1F2937]/[0.05] p-3">
              <div className="text-[11px] font-bold text-[#6B7280] flex items-center gap-1.5 mb-0.5">
                <GraduationCap className="w-3.5 h-3.5 text-[#9B1C2E]" />
                <span>Ngành học & Khóa</span>
              </div>
              <p className="text-[13.5px] font-bold text-[#1F2937]">
                {box.layer2.major}
              </p>
            </div>

            <div className="rounded-2xl bg-[#FAF8F6] border border-[#1F2937]/[0.05] p-3">
              <div className="text-[11px] font-bold text-[#6B7280] flex items-center gap-1.5 mb-0.5">
                <Sparkles className="w-3.5 h-3.5 text-[#9B1C2E]" />
                <span>CLB đang tham gia</span>
              </div>
              <p className="text-[13px] font-bold text-[#1F2937] leading-snug">
                {box.layer2.club}
              </p>
            </div>

            <div className="rounded-2xl bg-[#FAF8F6] border border-[#1F2937]/[0.05] p-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold text-[#6B7280] flex items-center gap-1.5 mb-0.5">
                  <Users className="w-3.5 h-3.5 text-[#9B1C2E]" />
                  <span>Bảo chứng mạng lưới</span>
                </div>
                <p className="text-[13.5px] font-bold text-[#1F2937]">
                  {box.layer2.mutualCount} bạn chung FTU
                </p>
              </div>
              <div className="flex -space-x-2 shrink-0">
                {box.layer2.mutualInitials.map((ini, idx) => (
                  <span
                    key={`${ini}-${idx}`}
                    className="w-7 h-7 rounded-full bg-white border-2 border-[#FAF8F6] text-[10px] font-extrabold text-[#9B1C2E] flex items-center justify-center shadow-xs"
                  >
                    {ini}
                  </span>
                ))}
              </div>
            </div>

            {/* Real Synced Overlapping Slots */}
            <div className="rounded-2xl bg-[#FAF8F6] border border-[#1F2937]/[0.05] p-3 space-y-2">
              <div className="text-[11px] font-bold text-[#6B7280] flex items-center gap-1.5">
                <CalendarClock className="w-3.5 h-3.5 text-[#9B1C2E]" />
                <span>Ca trống thực sự trùng nhau ({overlappingSlots.length})</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {overlappingSlots.map((slot) => (
                  <span
                    key={slot.id}
                    className="text-[11.5px] font-bold text-[#9B1C2E] bg-[#FDF2F4] border border-[#F5CFD6] px-2.5 py-1 rounded-xl"
                  >
                    {slot.shortLabel}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Privacy Lock Notice */}
          <div className="rounded-2xl bg-[#FDF2F4]/70 border border-[#F5CFD6] p-3 flex items-start gap-2 text-[11.5px] text-[#9B1C2E] leading-relaxed">
            <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              Tên thật, ảnh rõ nét và Facebook/Instagram được giữ kín cho đến khi cả hai đồng ý giữ liên lạc sau kèo 18 phút.
            </span>
          </div>
        </aside>

        {/* RIGHT COLUMN (2/3): Interactive Anti-Small-Talk Chat */}
        <section className="md:col-span-8 bg-white rounded-3xl border border-[#1F2937]/[0.07] shadow-[0_3px_18px_rgba(31,41,55,0.04)] flex flex-col overflow-hidden h-[580px] md:h-[620px]">
          {/* Chat Header */}
          <div className="px-4 sm:px-5 py-3.5 border-b border-[#1F2937]/[0.07] bg-white flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <BlurredAvatar
                gradient={box.avatarGradient}
                code={box.code}
                size="sm"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-[14.5px] font-extrabold text-[#1F2937]">
                    {box.anonName}
                  </h3>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803D]">
                    <span className="w-2 h-2 rounded-full bg-[#15803D]" />
                    Đang online
                  </span>
                </div>
                <p className="text-[11.5px] text-[#6B7280] truncate">
                  {box.layer2.major}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {peerReplyCount >= 2 ? (
                <button
                  type="button"
                  onClick={onProceedToMeetup}
                  className="inline-flex items-center gap-1 text-[11px] sm:text-[11.5px] font-bold text-white bg-[#9B1C2E] hover:bg-[#7E1423] px-2.5 sm:px-3 py-1.5 rounded-full transition-colors cursor-pointer shadow-xs whitespace-nowrap"
                >
                  <Coffee className="w-3.5 h-3.5" />
                  <span>Chốt kèo 18p</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              ) : null}

              {/* Small Block / Report Button */}
              <button
                type="button"
                onClick={() => {
                  setReportSubmitted(false);
                  setSelectedReportReason(CHAT_REPORT_REASONS[0]);
                  setIsReportModalOpen(true);
                }}
                title="Chặn hoặc báo cáo hành vi không phù hợp"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6B7280] hover:text-[#9B1C2E] bg-[#FAF8F6] hover:bg-[#FDF2F4] border border-[#1F2937]/10 hover:border-[#F5CFD6] px-2.5 py-1.5 rounded-full transition-colors cursor-pointer whitespace-nowrap"
              >
                <Flag className="w-3 h-3 shrink-0" />
                <span>Chặn / Báo cáo</span>
              </button>
            </div>
          </div>

          {/* Chat Messages Stream */}
          <div className="flex-1 overflow-y-auto custom-scroll p-4 sm:p-5 space-y-3.5 bg-[#FAF8F6]/55">
            {messages.map((msg) => {
              if (msg.sender === 'system') {
                return (
                  <div
                    key={msg.id}
                    className="mx-auto max-w-md text-center text-[12px] font-medium text-[#6B7280] bg-white border border-[#1F2937]/[0.07] rounded-2xl px-4 py-2.5 shadow-[0_1px_4px_rgba(0,0,0,0.02)]"
                  >
                    {msg.text}
                  </div>
                );
              }

              if (msg.sender === 'meetup_cta') {
                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 12, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                    className="rounded-3xl p-4 sm:p-5 bg-gradient-to-r from-[#9B1C2E] to-[#B8253A] text-white shadow-[0_12px_28px_-8px_rgba(155,28,46,0.55)] space-y-3"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-xs flex items-center justify-center shrink-0">
                        <Coffee className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <span className="text-[10.5px] font-bold uppercase tracking-wider text-white/80">
                          Gợi ý khớp ca trùng thực tế · Blind-Sync
                        </span>
                        <p className="text-[14.5px] sm:text-[15px] font-extrabold leading-snug mt-0.5">
                          {dynamicMeetupPrompt}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={onProceedToMeetup}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white hover:bg-[#FAF8F6] text-[#9B1C2E] font-extrabold text-[13.5px] px-5 py-2.5 rounded-xl transition-all active:scale-98 cursor-pointer shadow-sm"
                      >
                        <span>Thiết lập kèo 18 phút ngay</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <span className="text-[11.5px] text-white/85 font-medium">
                        Hoặc cứ nhắn tiếp ở dưới thoải mái nhé!
                      </span>
                    </div>
                  </motion.div>
                );
              }

              const isUser = msg.sender === 'user';
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.2 }}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[84%] sm:max-w-[76%] rounded-2xl px-4 py-2.5 text-[13.5px] leading-relaxed ${
                      isUser
                        ? 'bg-[#9B1C2E] text-white rounded-br-md shadow-sm shadow-[#9B1C2E]/25'
                        : 'bg-white text-[#1F2937] border border-[#1F2937]/[0.08] rounded-bl-md shadow-[0_2px_8px_rgba(31,41,55,0.03)]'
                    }`}
                  >
                    {!isUser ? (
                      <div className="text-[10.5px] font-bold text-[#9B1C2E] mb-0.5">
                        {box.anonName}
                      </div>
                    ) : null}
                    <p>{msg.text}</p>
                  </div>
                </motion.div>
              );
            })}

            {/* Typing Indicator */}
            <AnimatePresence>
              {isTyping ? (
                <motion.div
                  key="typing-indicator"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex justify-start"
                >
                  <div className="bg-white border border-[#1F2937]/[0.08] rounded-2xl rounded-bl-md px-4 py-2.5 inline-flex items-center gap-2 text-[12px] font-semibold text-[#6B7280] shadow-xs">
                    <span>{box.anonName} đang nhập</span>
                    <span className="inline-flex items-center gap-1">
                      <motion.span
                        animate={{ y: [0, -3, 0] }}
                        transition={{ duration: 0.6, repeat: Infinity, delay: 0 }}
                        className="w-1.5 h-1.5 rounded-full bg-[#9B1C2E]"
                      />
                      <motion.span
                        animate={{ y: [0, -3, 0] }}
                        transition={{
                          duration: 0.6,
                          repeat: Infinity,
                          delay: 0.15,
                        }}
                        className="w-1.5 h-1.5 rounded-full bg-[#9B1C2E]"
                      />
                      <motion.span
                        animate={{ y: [0, -3, 0] }}
                        transition={{
                          duration: 0.6,
                          repeat: Infinity,
                          delay: 0.3,
                        }}
                        className="w-1.5 h-1.5 rounded-full bg-[#9B1C2E]"
                      />
                    </span>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>

            <div ref={chatEndRef} />
          </div>

          {/* Bottom Composer Area: Soft Anti-Small-Talk "Cứu bí mở lời" + 3 Quick Icebreakers + Input */}
          <div className="p-3.5 sm:p-4 border-t border-[#1F2937]/[0.07] bg-white space-y-3 shrink-0">
            {/* Softened Anti-Small-Talk Suggestion Panel */}
            <AnimatePresence>
              {pendingSmallTalk ? (
                <motion.div
                  key="small-talk-rescue"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  className="rounded-2xl bg-amber-50 border border-amber-300/80 p-3 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 text-[12px] text-amber-950">
                      <Lightbulb className="w-4 h-4 text-[#9B1C2E] shrink-0 mt-0.5" />
                      <p className="font-semibold leading-snug">
                        <strong className="text-[#9B1C2E]">Cứu bí mở lời:</strong>{' '}
                        Câu &ldquo;{pendingSmallTalk}&rdquo; hơi xã giao một chút — chọn thử 1 chủ đề từ Mini-game bên dưới để bắt chuyện tự nhiên hơn nhé!
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPendingSmallTalk('')}
                      aria-label="Đóng gợi ý"
                      className="text-amber-800 hover:text-[#9B1C2E] cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        sendUserMessage(pendingSmallTalk, {
                          bypassSmallTalk: true,
                        })
                      }
                      className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#1F2937] bg-white hover:bg-[#FAF8F6] border border-[#1F2937]/15 px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
                    >
                      <span>Vẫn gửi câu này</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                    <span className="text-[11px] text-amber-900/80 font-medium">
                      hoặc bấm 1 thẻ gợi ý ngay dưới đây
                    </span>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>

            {/* 3 Quick-Send Debate Icebreaker Buttons */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#6B7280]">
                <span>Gợi ý mở lời gắn với Mini-game Lớp 1 (chạm để gửi nhanh):</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {icebreakers.map((ice) => {
                  const isUsed = usedIcebreakers.includes(ice.id);
                  return (
                    <button
                      key={ice.id}
                      type="button"
                      disabled={isTyping}
                      onClick={() =>
                        sendUserMessage(ice.text, { icebreakerId: ice.id })
                      }
                      className={`text-left p-2.5 rounded-2xl border text-[11.5px] leading-snug transition-all cursor-pointer disabled:opacity-50 ${
                        pendingSmallTalk && !isUsed
                          ? 'bg-[#FDF2F4] border-[#9B1C2E] text-[#9B1C2E] ring-2 ring-[#9B1C2E]/15 font-semibold'
                          : isUsed
                            ? 'bg-[#FAF8F6] border-[#1F2937]/[0.06] text-[#9CA3AF]'
                            : 'bg-[#FAF8F6] hover:bg-[#FDF2F4] border-[#1F2937]/[0.08] hover:border-[#9B1C2E]/40 text-[#1F2937] font-medium'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wide text-[#9B1C2E]">
                          {ice.tag}
                        </span>
                        {isUsed ? (
                          <Check className="w-3 h-3 text-[#15803D] shrink-0" />
                        ) : null}
                      </div>
                      <p className="line-clamp-2">{ice.text}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Text Input Form */}
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  if (pendingSmallTalk) setPendingSmallTalk('');
                }}
                placeholder='Thử gõ "chào bạn" để xem Cứu bí mở lời, hoặc nhắn tự do...'
                className="flex-1 rounded-2xl bg-[#FAF8F6] border border-[#1F2937]/12 focus:border-[#9B1C2E] focus:ring-3 focus:ring-[#9B1C2E]/12 px-4 py-2.5 text-[13.5px] font-medium text-[#1F2937] placeholder:text-[#9CA3AF] outline-none transition-all"
              />
              <button
                type="submit"
                disabled={!inputValue.trim() || isTyping}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#9B1C2E] hover:bg-[#7E1423] disabled:bg-[#9B1C2E]/40 text-white font-bold text-[13.5px] transition-all active:scale-95 cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Gửi</span>
              </button>
            </form>
          </div>
        </section>
      </div>

      {/* Simulated Block / Report Modal */}
      <AnimatePresence>
        {isReportModalOpen ? (
          <motion.div
            key="report-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#1F2937]/55 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setIsReportModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white rounded-3xl p-6 border border-[#1F2937]/[0.08] shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-[#FDF2F4] text-[#9B1C2E] flex items-center justify-center shrink-0">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#9B1C2E]">
                      An toàn cộng đồng · Mô phỏng
                    </span>
                    <h3 className="text-[16px] font-extrabold text-[#1F2937]">
                      {reportSubmitted
                        ? 'Đã chặn & ghi nhận báo cáo'
                        : `Chặn / Báo cáo ${box.anonName}`}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsReportModalOpen(false)}
                  aria-label="Đóng hộp thoại"
                  className="w-8 h-8 rounded-full bg-[#FAF8F6] hover:bg-[#FDF2F4] text-[#6B7280] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {!reportSubmitted ? (
                <div className="space-y-3.5">
                  <p className="text-[12.5px] text-[#6B7280] leading-relaxed">
                    Nếu cuộc trò chuyện khiến bạn không thoải mái, bạn có thể dừng ngay lập tức. Tài khoản bị báo cáo sẽ bị xem xét lại điểm bảo lãnh bạn chung.
                  </p>

                  <div className="space-y-2">
                    {CHAT_REPORT_REASONS.map((reason) => {
                      const picked = selectedReportReason === reason;
                      return (
                        <button
                          key={reason}
                          type="button"
                          onClick={() => setSelectedReportReason(reason)}
                          className={`w-full text-left p-3 rounded-2xl border text-[12.5px] font-semibold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                            picked
                              ? 'bg-[#FDF2F4] border-[#9B1C2E] text-[#9B1C2E]'
                              : 'bg-[#FAF8F6] border-[#1F2937]/[0.08] text-[#1F2937]'
                          }`}
                        >
                          <span>{reason}</span>
                          <span
                            className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                              picked
                                ? 'bg-[#9B1C2E] border-[#9B1C2E] text-white'
                                : 'border-[#1F2937]/20 bg-white'
                            }`}
                          >
                            {picked ? <Check className="w-2.5 h-2.5 stroke-[3]" /> : null}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsReportModalOpen(false)}
                      className="flex-1 py-2.5 px-3 rounded-2xl bg-[#FAF8F6] text-[#1F2937] font-bold text-[13px] cursor-pointer"
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmReport}
                      className="flex-1 py-2.5 px-3 rounded-2xl bg-[#9B1C2E] hover:bg-[#7E1423] text-white font-bold text-[13px] cursor-pointer"
                    >
                      Xác nhận Chặn / Báo cáo
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-[#15803D]/10 border border-[#15803D]/25 p-3.5 text-[12.5px] text-[#15803D] font-semibold flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      Đã ghi nhận báo cáo mô phỏng (Lý do: &ldquo;{selectedReportReason}&rdquo;). Cuộc trò chuyện với {box.anonName} đã được đánh dấu chặn an toàn.
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsReportModalOpen(false)}
                      className="flex-1 py-2.5 px-3 rounded-2xl bg-[#FAF8F6] text-[#1F2937] font-bold text-[13px] cursor-pointer"
                    >
                      Đóng
                    </button>
                    {onReturnToBlindBoxes ? (
                      <button
                        type="button"
                        onClick={() => {
                          setIsReportModalOpen(false);
                          onReturnToBlindBoxes();
                        }}
                        className="flex-1 py-2.5 px-3 rounded-2xl bg-[#9B1C2E] text-white font-bold text-[13px] cursor-pointer"
                      >
                        Chọn Hộp mù khác
                      </button>
                    ) : null}
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.div>
  );
}
