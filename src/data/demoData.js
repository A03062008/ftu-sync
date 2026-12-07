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
    shortHint: 'Speaking partner cực chill',
  },
  {
    id: 'philosophy',
    label: 'Săn đề cương Triết A+',
    icon: 'BookOpenCheck',
    shortHint: 'Ôn thi qua môn không lo âu',
  },
];

export const SCHEDULE_DAYS = [
  { id: 'T2', label: 'T2', full: 'Thứ 2' },
  { id: 'T3', label: 'T3', full: 'Thứ 3' },
  { id: 'T4', label: 'T4', full: 'Thứ 4' },
  { id: 'T5', label: 'T5', full: 'Thứ 5' },
  { id: 'T6', label: 'T6', full: 'Thứ 6' },
];

export const SCHEDULE_SLOTS = [
  { id: 1, label: 'Ca 1', time: '07:00' },
  { id: 2, label: 'Ca 2', time: '09:30' },
  { id: 3, label: 'Ca 3', time: '13:00' },
  { id: 4, label: 'Ca 4', time: '15:30' },
];

export const SAMPLE_SCHEDULE_SLOTS = [
  'T2-2',
  'T3-3',
  'T4-2',
  'T5-1',
  'T5-2',
  'T6-3',
];

export const BLIND_BOXES = [
  {
    id: 'box-01',
    code: '#01',
    anonName: 'Ẩn số #01',
    codename: 'Cú đêm chạy deadline',
    overlapText: 'Thứ 4 (Ca 2) & Thứ 5 (Ca 3)',
    overlapSlots: ['Thứ 4 · Ca 2 (09:30)', 'Thứ 5 · Ca 3 (13:00)'],
    learningGoals: ['Tìm đồng đội thi Case', 'Luyện nói IELTS'],
    matchScore: 92,
    avatarGradient: 'from-[#9B1C2E] via-rose-500 to-amber-400',
    accentSoft: 'bg-rose-50 text-[#9B1C2E]',
    layer2: {
      major: 'Kinh tế đối ngoại - K65',
      club: 'Ban Chuyên môn CLB Kinh doanh Quốc tế (IBC)',
      mutualCount: 4,
      mutualInitials: ['MA', 'ĐH', 'TL', 'KN'],
      meetupSlot: 'Ca 2 Thứ Tư ở Nhà B',
      meetupPrompt:
        'Hai bạn cùng trống Ca 2 Thứ Tư ở Nhà B! Thiết lập kèo 18 phút ngay?',
    },
    layer3: {
      realName: 'Minh Anh - KTĐN K65',
      shortName: 'Nguyễn Ngọc Minh Anh',
      bio: 'Team chạy Case xuyên đêm, thích cà phê muối & đang tìm partner luyện Speaking 7.5+.',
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
    overlapText: 'Thứ 3 (Ca 3) & Thứ 6 (Ca 2)',
    overlapSlots: ['Thứ 3 · Ca 3 (13:00)', 'Thứ 6 · Ca 2 (09:30)'],
    learningGoals: ['Tập gym nhưng ngại đi 1 mình'],
    matchScore: 85,
    avatarGradient: 'from-amber-500 via-orange-400 to-rose-500',
    accentSoft: 'bg-amber-50 text-amber-800',
    layer2: {
      major: 'Tài chính - Ngân hàng - K65',
      club: 'Ban Truyền thông CLB Tiếng Anh (EC)',
      mutualCount: 3,
      mutualInitials: ['NH', 'PV', 'MA'],
      meetupSlot: 'Ca 3 Thứ Ba ở Nhà B',
      meetupPrompt:
        'Hai bạn cùng trống Ca 3 Thứ Ba ở Nhà B! Thiết lập kèo 18 phút ngay?',
    },
    layer3: {
      realName: 'Gia Bảo - TCNH K65',
      shortName: 'Lê Gia Bảo',
      bio: 'Thổ địa trà sữa phố Chùa Láng, quyết tâm đi tập gym đều đặn tuần 4 buổi.',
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
    codename: 'K64 sống sót qua Kinh tế lượng',
    overlapText: 'Thứ 4 (Ca 2)',
    overlapSlots: ['Thứ 4 · Ca 2 (09:30)'],
    learningGoals: ['Mới tự học tiếng Trung'],
    matchScore: 88,
    avatarGradient: 'from-indigo-600 via-purple-500 to-rose-500',
    accentSoft: 'bg-indigo-50 text-indigo-800',
    layer2: {
      major: 'Kinh tế quốc tế - K64',
      club: 'Ban Chuyên môn CLB Chứng khoán (SIC)',
      mutualCount: 5,
      mutualInitials: ['ĐH', 'QA', 'MT', 'HL'],
      meetupSlot: 'Ca 2 Thứ Tư ở Nhà B',
      meetupPrompt:
        'Hai bạn cùng trống Ca 2 Thứ Tư ở Nhà B! Thiết lập kèo 18 phút ngay?',
    },
    layer3: {
      realName: 'Khánh Linh - KTQT K64',
      shortName: 'Phạm Khánh Linh',
      bio: 'Đã qua ải Kinh tế lượng A, đang tự cày HSK 2 và thích trao đổi tài liệu học tập.',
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

export const MEETUP_SLOTS = [
  {
    id: 'slot-1',
    day: 'Thứ 4',
    time: '09:30 - 09:48',
    campusSpot: 'Sảnh Nhà B - Chùa Láng',
    fullLabel: 'Thứ 4 | 09:30 - 09:48 | Sảnh Nhà B - Chùa Láng',
    badge: 'Trùng ca đẹp nhất',
  },
  {
    id: 'slot-2',
    day: 'Thứ 5',
    time: '13:00 - 13:18',
    campusSpot: 'Sân Cờ - Khuôn viên FTU',
    fullLabel: 'Thứ 5 | 13:00 - 13:18 | Sân Cờ - Khuôn viên FTU',
    badge: 'Trước giờ Ca 3',
  },
  {
    id: 'slot-3',
    day: 'Thứ 6',
    time: '15:30 - 15:48',
    campusSpot: 'Cổng sau Chùa Láng',
    fullLabel: 'Thứ 6 | 15:30 - 15:48 | Cổng sau Chùa Láng',
    badge: 'Nhẹ nhàng cuối tuần',
  },
];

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
    vibe: 'Thoáng mát, cực chill',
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
      sub: 'Ngủ nướng là chân ái, chấp nhận tắc đường Chùa Láng',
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
      sub: 'Thiên đường bún đậu, trà sữa & quán quen sau giờ học',
    },
  },
  {
    id: 'q3',
    topic: 'Bài tập nhóm kinh điển',
    question: 'Thà làm slide 30 trang hay lên thuyết trình 5 phút?',
    optionA: {
      id: 'slide',
      label: 'Làm slide 30 trang',
      sub: 'Đóng cửa bật nhạc cày Canva xuyên đêm còn hơn cầm mic',
    },
    optionB: {
      id: 'present',
      label: 'Thuyết trình 5 phút',
      sub: 'Lên nói cho xong, khỏi căn chỉnh từng pixel',
    },
  },
];

export const QUICK_ICEBREAKERS = [
  {
    id: 'ice-slide',
    tag: 'Tranh luận Slide vs Mic',
    text: 'Thấy bạn cũng chọn chạy slide thay vì thuyết trình, kể vụ thuyết trình nhớ đời đi!',
  },
  {
    id: 'ice-food',
    tag: 'Ẩm thực Chùa Láng',
    text: 'Team Chùa Láng điểm danh! Quán ruột cứu đói sau Ca 2 của bạn là quán nào thế?',
  },
  {
    id: 'ice-deadline',
    tag: 'Sinh tồn Ca 1 / Ca 4',
    text: 'Bí kíp sống sót qua tuần chạy deadline + họp CLB ở Ngoại thương của bạn là gì?',
  },
];

export const SMALL_TALK_PATTERNS = [
  'chao ban',
  'xin chao',
  'chao cau',
  'hello',
  'hi',
  'hey',
  'alo',
  'ban ten gi',
  'cau ten gi',
  'ten ban la gi',
  'ban hoc nganh gi',
  'hoc nganh gi',
  'ban hoc khoa nao',
  'ban nam may',
  'lam quen nhe',
  'lam quen nha',
  'ket ban nhe',
  'ban o dau',
  'an com chua',
  'khoe khong',
  'co nguoi yeu chua',
];
