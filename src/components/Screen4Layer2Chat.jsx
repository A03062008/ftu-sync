import { useEffect, useRef, useState } from 'react';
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
} from 'lucide-react';
import {
  BLIND_BOXES,
  QUICK_ICEBREAKERS,
  SMALL_TALK_PATTERNS,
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
    .replace(/[?!.,~'"()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isSmallTalkMessage(text) {
  const normalized = normalizeVietnamese(text);
  if (!normalized) return false;

  // Catch exact or embedded small-talk phrases
  for (const pattern of SMALL_TALK_PATTERNS) {
    if (
      normalized === pattern ||
      normalized.startsWith(`${pattern} `) ||
      normalized.endsWith(` ${pattern}`) ||
      normalized.includes(` ${pattern} `)
    ) {
      // Only allow if user wrote a genuinely long substantive message after a greeting
      if (normalized.split(' ').length <= 7) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Fallback replies matched to each Blind Box persona so chat stays completely natural
 * even offline, on localhost without serverless functions, or if Gemini API times out.
 */
function generateFtuFallbackReply(userText, replyIndex, box) {
  const norm = normalizeVietnamese(userText);

  // Layer 2 privacy guard
  if (
    norm.includes('ten that') ||
    norm.includes('facebook') ||
    norm.includes('fb') ||
    norm.includes('insta') ||
    norm.includes('ig') ||
    norm.includes('anh that') ||
    norm.includes('sdt')
  ) {
    if (box.id === 'box-02') {
      return 'đâu có dễ vậyy =)) cứ chốt kèo 18p ra cổng sau quét QR là mở lớp 3 thấy nguyên mặt với ig luôn nha';
    }
    if (box.id === 'box-03') {
      return 'giữ đúng luật lớp 2 nha bạn =)) hẹn gặp 18p ở nhà B quét mã mở lớp 3 là lộ hết liền á';
    }
    return 'ê phạm luật lớp 2 nha =)) muốn biết tên thật với fb thì hẹn kèo 18p ở nhà B quét mã mở lớp 3 đi chứ';
  }

  // AI trap playful deflection
  if (
    norm.includes('la ai') ||
    norm.includes('con bot') ||
    norm.includes('chatgpt') ||
    norm.includes('may tinh') ||
    norm.includes('robot')
  ) {
    if (box.id === 'box-02') {
      return 'trời ơi tui người thật ngồi uống trà sữa Chùa Láng nè, rep nhanh quá bị nghi bot luôn hả =))';
    }
    if (box.id === 'box-03') {
      return 'bot nào mà từng thức trắng ôn kinh tế lượng ở nhà B đâu bạn =)) hôm nào ra gặp 18p kiểm chứng luôn nè';
    }
    return 'trời ơi đang canh deadline tiện tay cầm đt rep nhanh thôi chứ AI nào chạy KPI CLB nổi =)) nghi oan quá nha';
  }

  // First reply tailored to topic & persona
  if (replyIndex === 0) {
    if (norm.includes('slide') || norm.includes('thuyet trinh')) {
      return 'nhắc lại vẫn sang chấn á =)) kỳ trước cày 30 trang slide tới 3h sáng, lên nhà B chiếu thì lỗi font cả đám nhìn nhau cười trừ';
    }
    if (norm.includes('chua lang') || norm.includes('quan') || norm.includes('an') || norm.includes('tra sua')) {
      if (box.id === 'box-02') {
        return 'chuẩn gu tui luôn, cứ tan ca là auto rẽ ngõ 91 làm ly trà sữa xong lại thấy có lỗi với thẻ gym =)) cậu hay ngồi quán nào?';
      }
      return 'hay dạt ra mấy quán ngõ 91 Chùa Láng á, ăn nhanh còn kịp chạy ca sau =)) cậu có quán ruột nào quanh trường ko?';
    }
    if (norm.includes('deadline') || norm.includes('clb') || norm.includes('ca 1') || norm.includes('ca 4')) {
      return 'bí kíp sinh tồn FTU của tớ chỉ có cafe muối với chạy KPI xuyên đêm thôi =)) tuần này cậu có nhiều deadline ko?';
    }
    if (norm.includes('gym') || norm.includes('tap')) {
      return 'ui giống tui y chang, đóng tiền thẻ xong đi đc 2 buổi bỏ xó luôn =(( hay tuần này kéo nhau đi cho có động lực đi';
    }
    if (norm.includes('kinh te luong') || norm.includes('tieng trung') || norm.includes('de cuong')) {
      return 'hồi đầu nhìn công thức cx hơi sang chấn á, nhma cày đề năm trước là ổn liền. hôm nào rảnh mình gửi bộ note cho';
    }

    if (box.id === 'box-02') {
      return 'nghe hợp vibe Chùa Láng phết á =)) tui đang cần người kéo đi tập gym chung cho đỡ lười nè, cậu thì sao?';
    }
    if (box.id === 'box-03') {
      return 'nghe ổn áp ghê á, mình cx đang tìm bạn rảnh cùng ca để học chung tiếng Trung với trao đổi tài liệu nè';
    }
    return 'nghe chuẩn nhịp sinh viên Ngoại thương luôn á =)) tớ cx đang tìm cạ cứng chạy Case với luyện nói IELTS chung nè';
  }

  // Second reply naturally bridges to the 18-minute meetup
  if (replyIndex === 1) {
    if (box.id === 'box-02') {
      return `nói chuyện với cậu cuốn hơn hẳn mấy kèo xã giao luôn á =)) tụi mình trùng ${box.layer2.meetupSlot}, làm kèo 18p nói tiếp cho vui đi`;
    }
    if (box.id === 'box-03') {
      return `thấy hợp gu phết đó bạn, khỏi gõ phím dài dòng tụi mình trùng ${box.layer2.meetupSlot}, ra làm kèo 18p ở trường cho tiện nha`;
    }
    return `ê hợp tần số thật sự luôn á =)) tụi mình trùng đúng ${box.layer2.meetupSlot}, chốt kèo 18p ở nhà B ngồi tám tiếp đi`;
  }

  // Unlimited follow-up turns for free chatting
  const ongoingByBox = {
    'box-01': [
      'chuẩn luôn á, gặp trực tiếp 18p có chuông báo hết giờ nên đỡ ngại hẳn =)) cậu thích ngồi Highlands hay căng-tin nhà B hơn?',
      'tớ mới chạy xong slide ban chuyên môn nên đang rảnh nè, hôm tới gặp nhau bàn luôn vụ thi Case nhá',
      'oke chốt nha, cứ bấm khung kèo 18p là tụi mình treo voucher 25k giữ chỗ liền khỏi lo bùng kèo =))',
    ],
    'box-02': [
      'hợp lý quá trời luôn, gặp 18p làm ly trà chanh cổng sau rồi bàn lịch kéo nhau đi gym là đẹp bài =))',
      'tui thề lần này đi đúng hẹn nhận +10 điểm uy tín luôn, ko để mất voucher 25k đâu nha =))',
      'cậu bấm kèo 18p lúc nào cx đc á, tui online canh lịch trường sẵn rồi nè',
    ],
    'box-03': [
      'hôm đó gặp 18p mình mang luôn bộ note học kỳ trước với mấy app luyện HSK cho bạn xem thử nha',
      'yên tâm là gặp 18p ở sảnh nhà B siêu nhẹ nhàng, hết giờ có chuông báo về học tiếp cực văn minh á',
      'khi nào bạn rảnh bấm nút kèo 18p là chốt đc khung giờ liền nha, mình cx đang trống ca đó',
    ],
  };

  const pool = ongoingByBox[box.id] || ongoingByBox['box-01'];
  return pool[(replyIndex - 2) % pool.length];
}

export default function Screen4Layer2Chat({
  selectedBox,
  debateAnswers = {},
  onProceedToMeetup,
}) {
  const box = selectedBox || BLIND_BOXES[0];

  const [messages, setMessages] = useState([
    {
      id: 'sys-welcome',
      sender: 'system',
      text: `Lớp 2 đã mở khóa với ${box.anonName}! Bỏ qua màn chào hỏi xã giao — chọn 1 thẻ chủ đề bên dưới hoặc nhắn tự do bất kỳ điều gì nhé.`,
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [smallTalkWarning, setSmallTalkWarning] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [peerReplyCount, setPeerReplyCount] = useState(0);
  const [usedIcebreakers, setUsedIcebreakers] = useState([]);

  const chatEndRef = useRef(null);
  const isMountedRef = useRef(true);
  const abortControllerRef = useRef(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, peerReplyCount]);

  const fetchAiReplyWithFallback = async (historyWithNewMsg, userText, replyIndex) => {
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
            overlapText: box.overlapText,
            overlapSlots: box.overlapSlots,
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

    // Ensure typing indicator feels natural even if fallback triggers immediately on localhost
    const elapsed = Date.now() - startedAt;
    if (elapsed < MIN_FALLBACK_TYPING_MS) {
      await new Promise((resolve) =>
        setTimeout(resolve, MIN_FALLBACK_TYPING_MS - elapsed)
      );
    }

    return generateFtuFallbackReply(userText, replyIndex, box);
  };

  const sendUserMessage = async (rawText, icebreakerId = null) => {
    const trimmed = rawText.trim();
    if (!trimmed || isTyping) return;

    // Anti-Small-Talk Filter
    if (!icebreakerId && isSmallTalkMessage(trimmed)) {
      setSmallTalkWarning(true);
      return;
    }

    setSmallTalkWarning(false);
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

    const currentReplyIndex = peerReplyCount;
    const replyText = await fetchAiReplyWithFallback(
      nextHistory,
      trimmed,
      currentReplyIndex
    );

    if (!isMountedRef.current) return;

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

      // Insert the 18-minute meetup suggestion banner immediately after the 2nd peer reply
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

  return (
    <motion.div
      key="screen-4"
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
          Độ hợp tần số <strong className="text-[#9B1C2E]">{box.matchScore}%</strong> · Ảnh & tên thật chỉ mở khi gặp trực tiếp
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
              <div className="inline-flex items-center gap-1 text-[10.5px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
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
            {/* Ngành học */}
            <div className="rounded-2xl bg-[#FAF8F6] border border-[#1F2937]/[0.05] p-3">
              <div className="text-[11px] font-bold text-[#6B7280] flex items-center gap-1.5 mb-0.5">
                <GraduationCap className="w-3.5 h-3.5 text-[#9B1C2E]" />
                <span>Ngành học</span>
              </div>
              <p className="text-[13.5px] font-bold text-[#1F2937]">
                {box.layer2.major}
              </p>
            </div>

            {/* CLB đang tham gia */}
            <div className="rounded-2xl bg-[#FAF8F6] border border-[#1F2937]/[0.05] p-3">
              <div className="text-[11px] font-bold text-[#6B7280] flex items-center gap-1.5 mb-0.5">
                <Sparkles className="w-3.5 h-3.5 text-[#9B1C2E]" />
                <span>CLB đang tham gia</span>
              </div>
              <p className="text-[13px] font-bold text-[#1F2937] leading-snug">
                {box.layer2.club}
              </p>
            </div>

            {/* Số bạn chung */}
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

            {/* Ca trống trùng nhau */}
            <div className="rounded-2xl bg-[#FAF8F6] border border-[#1F2937]/[0.05] p-3 space-y-2">
              <div className="text-[11px] font-bold text-[#6B7280] flex items-center gap-1.5">
                <CalendarClock className="w-3.5 h-3.5 text-[#9B1C2E]" />
                <span>Ca trống trùng nhau</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {box.overlapSlots.map((slot) => (
                  <span
                    key={slot}
                    className="text-[11.5px] font-bold text-[#9B1C2E] bg-[#FDF2F4] border border-[#F5CFD6] px-2.5 py-1 rounded-xl"
                  >
                    {slot}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Privacy Lock Notice */}
          <div className="rounded-2xl bg-[#FDF2F4]/70 border border-[#F5CFD6] p-3 flex items-start gap-2 text-[11.5px] text-[#9B1C2E] leading-relaxed">
            <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              Tên thật và ảnh đại diện rõ nét được giữ ẩn cho đến khi hai bạn gặp nhau ngoài đời.
            </span>
          </div>
        </aside>

        {/* RIGHT COLUMN (2/3): Interactive Anti-Small-Talk Chat */}
        <section className="md:col-span-8 bg-white rounded-3xl border border-[#1F2937]/[0.07] shadow-[0_3px_18px_rgba(31,41,55,0.04)] flex flex-col overflow-hidden h-[560px] md:h-[600px]">
          {/* Chat Header */}
          <div className="px-5 py-3.5 border-b border-[#1F2937]/[0.07] bg-white flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <BlurredAvatar
                gradient={box.avatarGradient}
                code={box.code}
                size="sm"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-[14.5px] font-extrabold text-[#1F2937]">
                    {box.anonName}
                  </h3>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    Đang online
                  </span>
                </div>
                <p className="text-[11.5px] text-[#6B7280] truncate">
                  {box.layer2.major}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {peerReplyCount >= 2 ? (
                <button
                  type="button"
                  onClick={onProceedToMeetup}
                  className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-white bg-[#9B1C2E] hover:bg-[#7E1423] px-3 py-1.5 rounded-full transition-colors cursor-pointer shadow-xs whitespace-nowrap"
                >
                  <Coffee className="w-3.5 h-3.5" />
                  <span>Chốt kèo 18p</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              ) : (
                <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold text-[#9B1C2E] bg-[#FDF2F4] border border-[#F5CFD6] px-2.5 py-1 rounded-full shrink-0">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Anti-Small-Talk: BẬT</span>
                </span>
              )}
            </div>
          </div>

          {/* Chat Messages Stream */}
          <div className="flex-1 overflow-y-auto custom-scroll p-5 space-y-3.5 bg-[#FAF8F6]/55">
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
                          Đề xuất gặp gỡ thông minh · Blind-Sync
                        </span>
                        <p className="text-[15px] font-extrabold leading-snug mt-0.5">
                          {box.layer2.meetupPrompt}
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
                      <span className="text-[11.5px] text-white/80 font-medium">
                        Hoặc cứ nhắn tiếp ở dưới bao nhiêu câu tùy thích nhé!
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
                    className={`max-w-[82%] sm:max-w-[75%] rounded-2xl px-4 py-2.5 text-[13.5px] leading-relaxed ${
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

          {/* Bottom Composer Area: Anti-Small-Talk Alert + 3 Quick Icebreakers + Input */}
          <div className="p-4 border-t border-[#1F2937]/[0.07] bg-white space-y-3 shrink-0">
            {/* Fun Anti-Small-Talk Warning */}
            <AnimatePresence>
              {smallTalkWarning ? (
                <motion.div
                  key="small-talk-alert"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  className="rounded-2xl bg-amber-50 border border-amber-300/80 px-3.5 py-2.5 flex items-start gap-2.5 text-[12.5px] text-amber-900"
                >
                  <ShieldAlert className="w-4 h-4 text-[#9B1C2E] shrink-0 mt-0.5" />
                  <p className="font-semibold leading-snug">
                    Luật Anti-Small-Talk: Bỏ qua câu hỏi xã giao nhé! Hãy chọn 1 thẻ chủ đề bên dưới để mở lời tự nhiên hơn.
                  </p>
                </motion.div>
              ) : null}
            </AnimatePresence>

            {/* 3 Quick-Send Debate Icebreaker Buttons */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#6B7280]">
                <span>Gợi ý mở lời từ thẻ tranh luận Lớp 1 (chạm để gửi nhanh):</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {QUICK_ICEBREAKERS.map((ice) => {
                  const isUsed = usedIcebreakers.includes(ice.id);
                  return (
                    <button
                      key={ice.id}
                      type="button"
                      disabled={isTyping}
                      onClick={() => sendUserMessage(ice.text, ice.id)}
                      className={`text-left p-2.5 rounded-2xl border text-[11.5px] leading-snug transition-all cursor-pointer disabled:opacity-50 ${
                        smallTalkWarning && !isUsed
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
                          <Check className="w-3 h-3 text-emerald-600 shrink-0" />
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
                  if (smallTalkWarning) setSmallTalkWarning(false);
                }}
                placeholder='Thử gõ "chào bạn" để test bộ lọc, hoặc nhắn tự do...'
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
    </motion.div>
  );
}
