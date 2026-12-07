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

function generateFtuReply(userText, replyIndex, box) {
  const norm = normalizeVietnamese(userText);

  if (replyIndex === 0) {
    if (norm.includes('slide') || norm.includes('thuyet trinh')) {
      return 'Haha nhắc lại vẫn sang chấn! Kỳ trước mình làm 32 trang slide Canva tới 3h sáng, tới lúc lên Nhà B chiếu thì máy chiếu lag nguyên font chữ, cả nhóm phải nhìn nhau cười trừ luôn 😂 Bạn có hay bị gánh slide nhóm không?';
    }
    if (norm.includes('chua lang') || norm.includes('quan') || norm.includes('an')) {
      return 'Chuẩn hệ tư tưởng Chùa Láng luôn! Cứ tan Ca 2 là mình auto rẽ ngõ 91 làm suất bún đậu + ly trà sữa ít đường mới đủ năng lượng chạy tiếp Ca 3 😂 Bạn thuộc team ăn vặt ngõ nào?';
    }
    if (norm.includes('deadline') || norm.includes('clb') || norm.includes('ca 1') || norm.includes('ca 4')) {
      return 'Bí kíp sống sót ở Ngoại thương của mình chỉ có 2 chữ: cà phê muối + chia deadline theo giờ 😂 Tuần vừa rồi vừa chạy bài CLB vừa ôn giữa kỳ mà vẫn cố giữ tỉnh táo đó. Bạn đang chạy mảng nào?';
    }
    return `Haha nghe chuẩn nhịp sống FTU quá luôn! May mà có bộ lọc cấm hỏi nhạt nên bắt chuyện tự nhiên hẳn. Mình đang tìm cạ cứng học chung mục "${box.learningGoals[0]}" nữa đó, bạn thì sao?`;
  }

  if (replyIndex === 1) {
    return `Nói chuyện với bạn hợp gu thật sự luôn á 😄 Khỏi gõ phím dài dòng, mình thấy lịch tụi mình vừa khít ${box.layer2.meetupSlot} — hay làm nhanh kèo cà phê 18 phút ở Nhà B để trao đổi trực tiếp xem sao?`;
  }

  return 'Chốt đơn nha! Bấm vào khung kèo 18 phút ở ngay trên để tụi mình chọn địa điểm ở Nhà B nhé 🙌';
}

export default function Screen4Layer2Chat({
  selectedBox,
  onProceedToMeetup,
}) {
  const box = selectedBox || BLIND_BOXES[0];

  const [messages, setMessages] = useState([
    {
      id: 'sys-welcome',
      sender: 'system',
      text: `Lớp 2 đã mở khóa với ${box.anonName}! Bỏ qua màn chào hỏi xã giao — chọn 1 thẻ chủ đề bên dưới hoặc nhắn điều thú vị để bắt chuyện tự nhiên nhé.`,
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [smallTalkWarning, setSmallTalkWarning] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [peerReplyCount, setPeerReplyCount] = useState(0);
  const [usedIcebreakers, setUsedIcebreakers] = useState([]);

  const chatEndRef = useRef(null);
  const replyTimeoutRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, peerReplyCount]);

  useEffect(() => {
    return () => {
      if (replyTimeoutRef.current) clearTimeout(replyTimeoutRef.current);
    };
  }, []);

  const sendUserMessage = (rawText, icebreakerId = null) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;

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

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');

    // Simulate peer typing for 1 second then replying naturally
    if (replyTimeoutRef.current) clearTimeout(replyTimeoutRef.current);
    setIsTyping(true);

    const nextReplyIndex = peerReplyCount;
    replyTimeoutRef.current = setTimeout(() => {
      const replyText = generateFtuReply(trimmed, nextReplyIndex, box);
      setIsTyping(false);
      setMessages((prev) => [
        ...prev,
        {
          id: `peer-${Date.now()}`,
          sender: 'peer',
          text: replyText,
        },
      ]);
      setPeerReplyCount((prev) => prev + 1);
    }, 1000);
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

            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold text-[#9B1C2E] bg-[#FDF2F4] border border-[#F5CFD6] px-2.5 py-1 rounded-full shrink-0">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Anti-Small-Talk: BẬT</span>
            </span>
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

            {/* 18-Minute Meetup Banner immediately after 2nd peer reply */}
            <AnimatePresence>
              {peerReplyCount >= 2 ? (
                <motion.div
                  key="meetup-banner"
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

                  <button
                    type="button"
                    onClick={onProceedToMeetup}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white hover:bg-[#FAF8F6] text-[#9B1C2E] font-extrabold text-[13.5px] px-5 py-2.5 rounded-xl transition-all active:scale-98 cursor-pointer shadow-sm"
                  >
                    <span>Thiết lập kèo 18 phút ngay</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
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
                placeholder='Thử gõ "chào bạn" để test bộ lọc, hoặc nhắn câu hỏi thú vị...'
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
