export const TOTAL_STEPS = 5;

export const DEMO_EMAIL = 'kiet.k65@ftu.edu.vn';

export const VOUCHED_FRIENDS = [
  {
    id: 'v1',
    name: 'Nguyễn Minh Anh',
    initials: 'MA',
    cohort: 'K65 · KTĐN',
    relation: 'CLB Chứng khoán SIC',
    avatarBg: 'bg-rose-100 text-[#9B1C2E]',
  },
  {
    id: 'v2',
    name: 'Trần Đức Huy',
    initials: 'ĐH',
    cohort: 'K64 · TCNH',
    relation: 'Mentor CLB Tiếng Anh EC',
    avatarBg: 'bg-amber-100 text-amber-800',
  },
];

export const FTU_CLASSES = [
  'Anh 01 - TCNH K65',
  'Anh 02 - KTĐN K65',
  'Anh 01 - LTMQT K65',
  'Anh 01 - QTKD K65',
  'Anh 02 - KTQT K65',
];

export const CURIOSITY_TAGS = [
  {
    id: 'gym',
    label: 'Tập gym nhưng ngại đi 1 mình',
    icon: 'Dumbbell',
    shortHint: 'Cần bạn kéo ra phòng tập',
  },
  {
    id: 'excel',
    label: 'Mù tịt Excel/Tài chính',
    icon: 'FileSpreadsheet',
    shortHint: 'Cứu nét hàm & báo cáo',
  },
  {
    id: 'chinese',
    label: 'Mới tự học tiếng Trung',
    icon: 'Languages',
    shortHint: 'Luyện phát âm & HSK 1-2',
  },
  {
    id: 'case',
    label: 'Tìm đồng đội thi Case',
    icon: 'Briefcase',
    shortHint: 'Brainstorm slide & giải đề',
  },
  {
    id: 'ielts',
    label: 'Luyện nói IELTS',
    icon: 'Mic',
    shortHint: 'Speaking partner tự nhiên',
  },
  {
    id: 'philosophy',
    label: 'Săn đề cương Triết A+',
    icon: 'BookOpenCheck',
    shortHint: 'Ôn thi qua môn không lo âu',
  },
];

export const SCHEDULE_DAYS = [
  { id: 'T2', label: 'T2', full: 'Thứ 2', order: 2 },
  { id: 'T3', label: 'T3', full: 'Thứ 3', order: 3 },
  { id: 'T4', label: 'T4', full: 'Thứ 4', order: 4 },
  { id: 'T5', label: 'T5', full: 'Thứ 5', order: 5 },
  { id: 'T6', label: 'T6', full: 'Thứ 6', order: 6 },
  { id: 'T7', label: 'T7', full: 'Thứ 7', order: 7 },
];

export const SCHEDULE_SLOTS = [
  {
    id: 1,
    label: 'Ca 1',
    time: '07:00',
    meetupWindow: '07:00 - 07:18',
    campusSpot: 'Sảnh Nhà A - Chùa Láng',
  },
  {
    id: 2,
    label: 'Ca 2',
    time: '09:30',
    meetupWindow: '09:30 - 09:48',
    campusSpot: 'Sảnh Nhà B - Chùa Láng',
  },
  {
    id: 3,
    label: 'Ca 3',
    time: '13:00',
    meetupWindow: '13:00 - 13:18',
    campusSpot: 'Sân Cờ - Khuôn viên FTU',
  },
  {
    id: 4,
    label: 'Ca 4',
    time: '15:30',
    meetupWindow: '15:30 - 15:48',
    campusSpot: 'Cổng sau Chùa Láng',
  },
];

// Lịch mẫu trùng với cả 3 Hộp mù (Thứ 2 - Thứ 6); nếu chỉ chọn Thứ 7 sẽ không trùng ai
export const SAMPLE_SCHEDULE_SLOTS = [
  'T2-2',
  'T3-3',
  'T4-2',
  'T5-1',
  'T5-3',
  'T6-2',
];

export const BLIND_BOXES = [
  {
    id: 'box-01',
    code: '#01',
    anonName: 'Ẩn số #01',
    codename: 'Cú đêm chạy deadline',
    availableSlots: ['T4-2', 'T5-3', 'T2-2'],
    goalIds: ['case', 'ielts'],
    learningGoals: ['Tìm đồng đội thi Case', 'Luyện nói IELTS'],
    debateProfile: {
      q1: 'ca4',
      q2: 'chualang',
      q3: 'slide',
    },
    avatarGradient: 'from-[#9B1C2E] via-rose-500 to-amber-400',
    accentSoft: 'bg-rose-50 text-[#9B1C2E]',
    layer2: {
      major: 'Kinh tế đối ngoại - K65',
      club: 'Ban Chuyên môn CLB Kinh doanh Quốc tế (IBC)',
      mutualCount: 4,
      mutualInitials: ['MA', 'ĐH', 'TL', 'KN'],
    },
    layer3: {
      realName: 'Minh Anh - KTĐN K65',
      shortName: 'Nguyễn Ngọc Minh Anh',
      bio: 'Hay chạy Case cùng CLB, thích ngồi quán cafe yên tĩnh ngõ Chùa Láng và đang tìm bạn luyện Speaking IELTS.',
      facebookHandle: 'fb.com/minhanh.ftu.k65',
      instagramHandle: '@minhanh.chualang',
      portraitPalette: {
        bg: '#FDF2F4',
        accent: '#9B1C2E',
        hair: '#2B211E',
        shirt: '#9B1C2E',
        skin: '#F6D1B8',
      },
    },
  },
  {
    id: 'box-02',
    code: '#02',
    anonName: 'Ẩn số #02',
    codename: 'Tín đồ trà sữa Chùa Láng',
    availableSlots: ['T3-3', 'T6-2', 'T5-2'],
    goalIds: ['gym'],
    learningGoals: ['Tập gym nhưng ngại đi 1 mình'],
    debateProfile: {
      q1: 'ca4',
      q2: 'chualang',
      q3: 'present',
    },
    avatarGradient: 'from-amber-500 via-orange-400 to-rose-500',
    accentSoft: 'bg-amber-50 text-amber-800',
    layer2: {
      major: 'Tài chính - Ngân hàng - K65',
      club: 'Ban Truyền thông CLB Tiếng Anh (EC)',
      mutualCount: 3,
      mutualInitials: ['NH', 'PV', 'MA'],
    },
    layer3: {
      realName: 'Gia Bảo - TCNH K65',
      shortName: 'Lê Gia Bảo',
      bio: 'Thích ăn vặt quanh phố Chùa Láng và đang tìm người đi tập gym chung tuần 3-4 buổi cho đỡ ngại.',
      facebookHandle: 'fb.com/giabao.tcnh.k65',
      instagramHandle: '@giabao.ftu',
      portraitPalette: {
        bg: '#FFFBEB',
        accent: '#D97706',
        hair: '#1F2937',
        shirt: '#1E3A5F',
        skin: '#F0C5A8',
      },
    },
  },
  {
    id: 'box-03',
    code: '#03',
    anonName: 'Ẩn số #03',
    // Lớp 1 không lộ khóa học K64; chỉ hiển thị ở Lớp 2
    codename: 'Sống sót qua Kinh tế lượng',
    availableSlots: ['T4-2', 'T5-1', 'T3-1'],
    goalIds: ['chinese'],
    learningGoals: ['Mới tự học tiếng Trung'],
    debateProfile: {
      q1: 'ca1',
      q2: 'canteen',
      q3: 'slide',
    },
    avatarGradient: 'from-indigo-600 via-purple-500 to-rose-500',
    accentSoft: 'bg-indigo-50 text-indigo-800',
    layer2: {
      major: 'Kinh tế quốc tế - K64',
      club: 'Ban Chuyên môn CLB Chứng khoán (SIC)',
      mutualCount: 5,
      mutualInitials: ['ĐH', 'QA', 'MT', 'HL'],
    },
    layer3: {
      realName: 'Khánh Linh - KTQT K64',
      shortName: 'Phạm Khánh Linh',
      bio: 'Đã qua môn Kinh tế lượng, thích chia sẻ tài liệu ôn thi và đang tự học tiếng Trung cơ bản HSK 1-2.',
      facebookHandle: 'fb.com/khanhlinh.ktqt.k64',
      instagramHandle: '@klinh.ftu64',
      portraitPalette: {
        bg: '#EEF2FF',
        accent: '#4F46E5',
        hair: '#29201E',
        shirt: '#3730A3',
        skin: '#F6D3BC',
      },
    },
  },
];

export function formatSlotKey(slotKey) {
  const [dayId, caStr] = String(slotKey).split('-');
  const caNum = Number(caStr);
  const dayObj = SCHEDULE_DAYS.find((d) => d.id === dayId) || {
    id: dayId,
    label: dayId,
    full: dayId,
    order: 9,
  };
  const slotObj = SCHEDULE_SLOTS.find((s) => s.id === caNum) || {
    id: caNum,
    label: `Ca ${caNum}`,
    time: '09:30',
    meetupWindow: '09:30 - 09:48',
    campusSpot: 'Sảnh Nhà B - Chùa Láng',
  };

  return {
    id: slotKey,
    dayId: dayObj.id,
    day: dayObj.full,
    caLabel: slotObj.label,
    time: slotObj.meetupWindow,
    startTime: slotObj.time,
    campusSpot: slotObj.campusSpot,
    shortLabel: `${dayObj.full} · ${slotObj.label} (${slotObj.time})`,
    compactLabel: `${dayObj.full} (${slotObj.label})`,
    bannerLabel: `${slotObj.label} ${dayObj.full} tại ${slotObj.campusSpot}`,
    fullLabel: `${dayObj.full} | ${slotObj.meetupWindow} | ${slotObj.campusSpot}`,
    sortWeight: dayObj.order * 10 + slotObj.id,
  };
}

export function getOverlappingSlots(userSlots = [], box) {
  if (!box || !Array.isArray(box.availableSlots)) return [];
  const userSet = new Set(userSlots);
  return box.availableSlots
    .filter((key) => userSet.has(key))
    .map(formatSlotKey)
    .sort((a, b) => a.sortWeight - b.sortWeight);
}

export function getSharedGoalLabels(userTagIds = [], box) {
  if (!box || !Array.isArray(box.goalIds)) return [];
  const userSet = new Set(userTagIds);
  return box.goalIds
    .filter((id) => userSet.has(id))
    .map((id) => CURIOSITY_TAGS.find((t) => t.id === id)?.label)
    .filter(Boolean);
}

export function calculateDynamicMatchScore({
  overlapCount = 0,
  sharedGoalCount = 0,
  debateMatches = 0,
}) {
  // Base 38 + overlap slots (max +18) + shared goals (max +12) + debate agreement (0, +10, +20, +28)
  const slotPoints = Math.min(overlapCount, 3) * 6;
  const goalPoints = Math.min(sharedGoalCount, 2) * 6;
  const debateScale = [0, 10, 20, 28];
  const debatePoints = debateScale[Math.max(0, Math.min(3, debateMatches))] ?? 0;

  return Math.max(35, Math.min(96, 38 + slotPoints + goalPoints + debatePoints));
}

export const FTU_VENUES = [
  {
    id: 'highlands',
    name: 'Highlands Chùa Láng',
    distance: 'Cách cổng chính 80m',
    vibe: 'Mát mẻ, bàn rộng',
  },
  {
    id: 'trachanh',
    name: 'Trà chanh Cổng sau',
    distance: 'Sát Nhà B · 2 phút đi bộ',
    vibe: 'Thoáng mát, thoải mái',
  },
  {
    id: 'canteen',
    name: 'Căng-tin nhà B',
    distance: 'Ngay trong trường FTU',
    vibe: 'Tiện chạy lên lớp ngay',
  },
];

export const CANCEL_REASONS = [
  'Giảng viên đột xuất báo kiểm tra giữa kỳ',
  'CLB triệu tập họp gấp chạy sự kiện',
  'Tắc đường phố Chùa Láng không kịp di chuyển',
];

export const SAFETY_CANCEL_REASONS = [
  'Cảm thấy không thoải mái khi trao đổi trước giờ gặp',
  'Đối phương có biểu hiện gây áp lực đòi thông tin cá nhân',
  'Địa điểm hoặc khung giờ khiến mình cảm thấy chưa an tâm',
];

export const CHAT_REPORT_REASONS = [
  'Ngôn từ thiếu tôn trọng hoặc gây khó chịu',
  'Cố tình hỏi thông tin cá nhân ngoài phạm vi Lớp 2',
  'Nghi ngờ tài khoản không đúng sinh viên FTU',
];

export const MAKEUP_SLOTS_NEXT_WEEK = [
  {
    id: 'makeup-1',
    label: 'Thứ 3 tuần sau | 13:00 - 13:18',
    spot: 'Highlands Chùa Láng',
  },
  {
    id: 'makeup-2',
    label: 'Thứ 5 tuần sau | 09:30 - 09:48',
    spot: 'Sảnh Nhà B - Chùa Láng',
  },
];

export const DEBATE_QUESTIONS = [
  {
    id: 'q1',
    topic: 'Lịch học sinh tồn',
    question: 'Học Ca 1 7h sáng hay Ca 4 về tối?',
    optionA: {
      id: 'ca1',
      label: 'Ca 1 — 7h sáng',
      sub: 'Dậy sớm tỉnh táo, chiều rảnh đi chạy CLB',
    },
    optionB: {
      id: 'ca4',
      label: 'Ca 4 — về tối',
      sub: 'Ngủ thêm chút buổi sáng, chấp nhận tan học muộn',
    },
  },
  {
    id: 'q2',
    topic: 'Bản đồ ẩm thực FTU',
    question: 'Ăn cơm căng-tin hay ra Chùa Láng?',
    optionA: {
      id: 'canteen',
      label: 'Căng-tin Nhà B',
      sub: 'Nhanh gọn trong 15 phút còn kịp lên giảng đường',
    },
    optionB: {
      id: 'chualang',
      label: 'Ra phố Chùa Láng',
      sub: 'Nhiều lựa chọn ăn trưa và quán quen gần trường',
    },
  },
  {
    id: 'q3',
    topic: 'Bài tập nhóm kinh điển',
    question: 'Thà làm slide 30 trang hay lên thuyết trình 5 phút?',
    optionA: {
      id: 'slide',
      label: 'Làm slide 30 trang',
      sub: 'Tự ngồi chỉnh slide ở nhà đỡ áp lực cầm mic',
    },
    optionB: {
      id: 'present',
      label: 'Thuyết trình 5 phút',
      sub: 'Lên trình bày gọn gàng, khỏi căn chỉnh từng trang',
    },
  },
];

export function buildIcebreakersFromDebate(debateAnswers = {}) {
  const q1Choice = debateAnswers?.q1?.id;
  const q2Choice = debateAnswers?.q2?.id;
  const q3Choice = debateAnswers?.q3?.id;

  return [
    {
      id: 'ice-slide',
      tag: 'Tranh luận Slide vs Mic',
      text:
        q3Choice === 'present'
          ? 'Thấy bạn chọn lên thuyết trình 5 phút cho gọn, có mẹo nào đỡ run trước lớp không?'
          : 'Mình cũng hay nhận làm slide hơn là cầm mic, bạn có kỷ niệm làm bài tập nhóm nào nhớ đời không?',
    },
    {
      id: 'ice-food',
      tag: 'Ẩm thực quanh trường',
      text:
        q2Choice === 'canteen'
          ? 'Team ăn nhanh ở căng-tin Nhà B đây, món nào ở đó bạn thấy ổn nhất?'
          : 'Bạn hay ngồi ăn trưa hay uống cafe ở quán nào quanh ngõ Chùa Láng thế?',
    },
    {
      id: 'ice-schedule',
      tag: 'Nhịp học tín chỉ',
      text:
        q1Choice === 'ca1'
          ? 'Phục mấy bạn dậy kịp Ca 1 7h sáng thật, bình thường bạn sắp xếp lịch học với CLB thế nào?'
          : 'Mình cũng ngại học Ca 1 sớm lắm, tuần này lịch chạy deadline của bạn có căng không?',
    },
  ];
}

export const SMALL_TALK_PATTERNS = [
  'chao ban',
  'chao b',
  'xin chao',
  'chao cau',
  'chao',
  'hello',
  'helo',
  'hi',
  'hey',
  'alo',
  'ten gi',
  'ten j',
  'ten la gi',
  'ten la j',
  'ban ten gi',
  'ban ten j',
  'cau ten gi',
  'cau ten j',
  'ten ban la gi',
  'hoc nganh gi',
  'hoc nganh j',
  'ban hoc nganh gi',
  'ban hoc nganh j',
  'hoc khoa nao',
  'ban hoc khoa nao',
  'ban nam may',
  'hoc nam may',
  'lam quen',
  'ket ban',
  'ban o dau',
  'o dau the',
  'an com chua',
  'khoe khong',
  'khoe ko',
  'co nguoi yeu chua',
  'co ny chua',
];
