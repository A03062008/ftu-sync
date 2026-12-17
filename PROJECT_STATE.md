# PROJECT_STATE — FTU Blind-Sync

> Tài liệu tổng hợp trạng thái hiện tại của prototype Design Thinking **FTU Blind-Sync** (cập nhật ngày 17/12/2026).
> - **Stack:** React 19 + Vite 6 + Tailwind CSS v4 + Lucide React + Framer Motion + Vercel Serverless Functions (ESM) + Gemini REST API.
> - **Repository:** `https://github.com/A03062008/ftu-sync` (nhánh `main`)
> - **Live URL:** `https://ftu-sync.vercel.app/`

---

## 1. Luồng 5 bước & các logic đã chốt

- **Bố cục & Điều hướng chung (`AppShell.jsx`, `App.jsx`):**
  - Giao diện Web-App Desktop tiêu chuẩn (`max-w-5xl`, nền kem `#FAF8F6`, điểm nhấn đỏ đô FTU `#9B1C2E`, xanh lá tương phản `#15803D`), tự động co giãn mượt trên mobile (`<640px` rút gọn thanh 5 bước thành nhãn `Bước X/5`).
  - **Chặn nhảy cóc:** thanh tiến trình chỉ cho quay lại các bước đã đi qua, khóa hoàn toàn các bước chưa mở khóa.
  - **Dọn sạch state triệt để:** tách lịch sử chat cô lập theo từng Hộp mù (`chatSessionsByBox`), đổi Hộp mù hoặc bấm **Reset Demo** sẽ tăng `sessionId` và hủy ngay mọi request `/api/chat` đang chờ qua `AbortController`.

- **Bước 1 — Xác thực & Lá chắn an toàn (`Screen1Onboarding.jsx`):**
  - Tóm tắt luồng ngay dưới tiêu đề: **"Chọn ca rảnh → Mở hộp mù → Gặp 18 phút"**.
  - Kiểm tra email đuôi `@ftu.edu.vn` theo thời gian thực + nút điền nhanh demo `kiet.k65@ftu.edu.vn`.
  - Mục **Bảo lãnh bạn chung (Social Vouching)** và huy hiệu **Đã xác thực** gắn nhãn rõ **"Mô phỏng"**.
  - **Lá chắn Vùng mù người quen:** công tắc gạt + dropdown chọn mã lớp hành chính muốn ẩn hai chiều (`Anh 01 - TCNH K65`, `Anh 02 - KTĐN K65`, `Anh 01 - LTMQT K65`...).

- **Bước 2 — Hồ sơ Tò mò & Lịch trống tín chỉ (`Screen2Profile.jsx`):**
  - **Phần A (Curiosity Profile):** Chọn tối đa 3/6 thẻ *"3 thứ bạn ĐANG MUỐN HỌC (không khoe GPA)"*.
  - **Phần B (Lịch trống trong tuần):** Lưới chọn ca từ **Thứ 2 → Thứ 7** (`Ca 1` đến `Ca 4`) + nút **Chọn nhanh lịch mẫu** (6 ca khớp đủ 3 Hộp mù; chọn riêng Thứ 7 dùng để test trường hợp không trùng ca nào).

- **Bước 3 — Hộp mù Lớp 1 & Mini-game Khớp tần số (`Screen3BlindBoxes.jsx`):**
  - Lọc Hộp mù theo **lịch trùng thực tế** từ Bước 2; nếu không trùng ca nào → hiện thông báo *"Chưa có sinh viên nào trùng ca này"* kèm nút quay lại sửa lịch hoặc chọn lịch mẫu.
  - **Ẩn hoàn toàn `%` khớp ở thẻ Lớp 1** (chỉ hiện số ca trùng thực tế + mục tiêu chung + avatar trừu tượng làm mờ + nhãn `Đã xác thực @ftu.edu.vn · Mô phỏng`). Hộp #03 dùng tên *"Sống sót qua Kinh tế lượng"* (không làm lộ khóa `K64` ở Lớp 1).
  - Bấm vào Hộp mù mở **Mini-game 3 câu tranh luận FTU** → lật thẻ 3D công bố **`%` khớp động** (tính từ số ca trùng + mục tiêu chung + độ khớp 0–3 câu theo `debateProfile` riêng của từng Hộp mù, dao động thực tế từ `35%` đến `96%`).

- **Bước 4 — Giải mật Lớp 2 & Chat "Cấm hỏi nhạt" (`Screen4Layer2Chat.jsx`):**
  - **Cột trái (1/3):** Giải mật Lớp 2 (Ngành & Khóa, CLB, Số bạn chung FTU, danh sách **ca trống thực sự trùng nhau**), giữ kín tên thật & ảnh mờ.
  - **Cột phải (2/3):** Khung chat gọi Gemini API thật qua `/api/chat`:
    - **Bộ lọc Anti-Small-Talk mềm:** nhận diện cả có dấu lẫn không dấu/viết tắt (*"chào bạn"*, *"chao ban"*, *"hi"*, *"ten j"*, *"hoc nganh gi"*...), hiện khung **"Cứu bí mở lời"** gợi ý 3 câu mở lời gắn kết quả Mini-game kèm nút **"Vẫn gửi câu này"**.
    - Nút **"Chặn / Báo cáo"** ở góc trên bên phải khung chat (mở modal xác nhận mô phỏng).
    - Sau tin nhắn phản hồi thứ 2, tự hiện banner đề xuất kèo 18 phút gắn đúng **ca trùng thực tế** của Hộp mù đang chat (đồng thời vẫn cho chat tự do không giới hạn số lượt).

- **Bước 5 — Chốt kèo 18 phút, Ký quỹ 25k & Mở khóa Lớp 3 (`Screen5Meetup.jsx`, `Screen5DemoModals.jsx`):**
  - Sinh tối đa **3 khung giờ trống trùng nhau** từ lịch thực tế của 2 người, chọn địa điểm công cộng quanh FTU (`Highlands Chùa Láng`, `Trà chanh Cổng sau`, `Căng-tin nhà B`), thẻ **Quy tắc Hard-Stop 18 phút**, công tắc **Ký quỹ chống bùng kèo (Escrow 25.000đ)**.
  - Sau khi chốt kèo: hiển thị **Thẻ Mật hiệu gặp mặt** màu đỏ đô (VD: `Mật hiệu tại Sảnh Nhà B - Chùa Láng: Ẩn số #01`), đồng hồ đếm ngược 18:00 và 2 thẻ mã QR Voucher 25k.
  - **Bảng điều khiển Demo Showcase (3 kịch bản kết thúc loại trừ lẫn nhau):**
    1. *Hủy sát giờ mất voucher 25k* → chọn lý do bận → animation trượt voucher 25k sang ví đối phương + thiệp xin lỗi + 2 khung giờ bù tuần sau.
    2. *Hủy vì thấy không an toàn (Hoàn 100% cọc)* → hoàn 25k ngay + nút **Báo cáo**.
    3. *Quét mã QR Check-in* → quét 1s → màn hình kết thúc kèo 18 phút hỏi *"Hai bạn có muốn giữ liên lạc và hẹn lần sau?"* → chỉ khi đồng ý mới mở khóa **Danh thiếp thật Lớp 3** (Tên thật, ảnh rõ nét, Facebook/Instagram, `+10 Điểm uy tín Đúng hẹn`).

---

## 2. Cấu trúc các file chính

```text
.
├── api/
│   ├── chat.js                       # Vercel Serverless Function (ESM), gọi Gemini REST API + Sliding Window Memory
│   └── personas.js                   # Cấu hình cấu trúc 3 nhân vật FTU, luật Messenger, luật Lớp 1-3 & an toàn
├── src/
│   ├── App.jsx                       # Điều phối luồng 5 bước, quản lý state chung, chatSessionsByBox & sessionId
│   ├── main.jsx                      # Điểm vào React
│   ├── index.css                     # Cấu hình Tailwind v4, font Be Vietnam Pro, scrollbar & 3D flip CSS
│   ├── data/
│   │   └── demoData.js               # Dữ liệu mẫu FTU, hàm đối chiếu ca trùng, tính % khớp động, mẫu small-talk
│   └── components/
│       ├── AppShell.jsx              # Header ngang responsive, stepper 5 bước chặn nhảy cóc, nút Reset Demo
│       ├── BlurredAvatar.jsx         # Avatar trừu tượng làm mờ dùng ở Lớp 1 & Lớp 2
│       ├── Screen1Onboarding.jsx     # Bước 1: Email @ftu.edu.vn, Social Vouching, Lá chắn lớp hành chính
│       ├── Screen2Profile.jsx        # Bước 2: 3 thẻ Curiosity Profile & lưới lịch trống T2–T7
│       ├── Screen3BlindBoxes.jsx     # Bước 3: Lọc Hộp mù trùng lịch, trạng thái trống, Mini-game & lật thẻ 3D
│       ├── Screen4Layer2Chat.jsx     # Bước 4: Giải mật Lớp 2, chat Gemini + fallback 6s, Cứu bí mở lời, Chặn/Báo cáo
│       ├── Screen5Meetup.jsx         # Bước 5: Chọn khung giờ trùng, Hard-Stop 18p, Escrow 25k, Mật hiệu & Demo Box
│       └── Screen5DemoModals.jsx     # 3 modal demo: Hủy sát giờ chuyển 25k, Hủy không an toàn hoàn cọc, QR → Lớp 3
├── index.html                        # HTML gốc, nạp font Be Vietnam Pro
├── package.json                      # Dependencies & scripts (`dev`, `build`, `preview`)
├── vite.config.js                    # Cấu hình Vite + React + Tailwind v4
└── .gitignore                        # Loại trừ `node_modules/`, `dist/`, `.env*`
```

- **Bảo mật API Key:** `GEMINI_API_KEY` chỉ được đọc tại `api/chat.js` qua `process.env.GEMINI_API_KEY` (header `x-goog-api-key`), tuyệt đối không tồn tại trong `src/`. Model mặc định: `process.env.GEMINI_MODEL || 'gemini-2.5-flash'`.

---

## 3. Phong cách 3 nhân vật AI & cơ chế nhớ ngữ cảnh

### Ba nhân vật riêng biệt (`api/personas.js`)

| Hộp mù | Hồ sơ Lớp 2 | Giới tính & Xưng hô | Giọng điệu & Phong cách Messenger |
| :--- | :--- | :--- | :--- |
| **Hộp #01** (*Cú đêm chạy deadline*) | KTĐN K65 · Ban Chuyên môn CLB IBC | **Nữ** · `tớ - cậu` / `mình - bạn` | Năng động, nhanh gọn, hài hước kiểu tự trào về slide/deadline/CLB; viết tắt nhẹ (`ko`, `đc`, `r`), emoji tiết chế (`:))`, `💀`), không sến. |
| **Hộp #02** (*Tín đồ trà sữa Chùa Láng*) | TCNH K65 · Ban Truyền thông CLB EC | **Nam** · `tôi - ông` / `tui - ông` | Thoải mái, thực tế kiểu anh em nhắn Messenger (*"chs ko ông"*, *"chịu =))"*), nói đa dạng chủ đề (game, ăn uống, học tập, CLB); không tự dưng lôi chuyện gym/trà sữa nếu lệch mạch. |
| **Hộp #03** (*Sống sót qua Kinh tế lượng*) | KTQT K64 · Ban Chuyên môn CLB SIC | **Nữ (Khóa trên)** · `mình - bạn` | Điềm tĩnh, thực tế, ít viết tắt hơn `#02`, thỉnh thoảng cà khịa nhẹ chuyện học/thi FTU, không lên lớp dạy đời; đang tự học tiếng Trung cơ bản. |

### Luật chung & Cơ chế nhớ ngữ cảnh (`api/chat.js` + `Screen4Layer2Chat.jsx`)
- **Phong cách đời thường:** Mặc định trả lời ngắn 3–15 từ như Messenger thật, không ép viết hoa/dấu câu chuẩn, cấm markdown và cấm văn mẫu AI, không kết thúc mọi tin bằng câu hỏi ngược; nhận biết đúng tin 1 từ / 1 emoji (`"💀"`, `"ừ"`), than phiền, rủ rê, cà khịa.
- **Bảo vệ Lớp 2 & An toàn:** Cấm tự bịa sự kiện quá khứ giữa 2 người; chống prompt injection đòi tên thật/Facebook ở Lớp 2; cấm nội dung tình dục/không phù hợp vị thành niên, không xin SĐT/địa chỉ nhà, không rủ gặp nơi vắng vẻ, tôn trọng ngay nếu đối phương từ chối.
- **Tham số Gemini:** `temperature: 0.85`, `topP: 0.92`, `maxOutputTokens: 200`, `thinkingConfig: { thinkingBudget: 0 }` (khi dùng `gemini-2.5-flash`), truyền `systemInstruction` tách biệt chuẩn Gemini REST API.
- **Cơ chế nhớ ngữ cảnh dài (`> 20` tin):** Khi tổng lịch sử vượt quá `20` tin nhắn, `buildGeminiContentsWithWindow()` giữ nguyên **16 tin gần nhất** trong `contents` (đảm bảo xen kẽ chuẩn `user`/`model`) và tự động trích xuất khối **Trí nhớ hội thoại trước đó** (`buildConversationMemorySummary` — gom tên game, môn học/kỳ thi, CLB, địa điểm và các ý chính người dùng đã kể ở những lượt đầu) ghép vào `systemInstruction`.
- **Fallback êm ái (`> 6 giây` hoặc lỗi mạng/local):** Frontend tự chuyển sang bộ phản hồi dự phòng ngắn gọn đúng giọng từng Hộp mù mà không hiển thị bất kỳ lỗi đỏ nào.

---

## 4. Hạng mục còn chưa làm hoặc cần test kỹ trước ngày 22/12

- [ ] **Kiểm tra trạng thái `POST /api/chat` thực tế trên `https://ftu-sync.vercel.app/`:**
  - Ở lần kiểm tra trước đó, `/api/chat` từng trả về `504 Gemini API request timed out` do cold start/độ trễ vượt ngưỡng timeout server `5.6s` (hệ thống đã tự chuyển fallback êm nên UI không lỗi). **Cần mở `F12 → Network` kiểm tra chắc chắn `POST /api/chat` trả `200 OK` bằng Gemini thật**, xác nhận biến `GEMINI_API_KEY` (còn quota) và `GEMINI_MODEL=gemini-2.5-flash` trên Vercel Dashboard; nếu cold start vẫn chậm >5.6s thì cân nhắc nâng nhẹ timeout lên `8–9s`.
- [ ] **Test chất lượng hội thoại AI trực tiếp cho cả 3 Hộp mù trên link Vercel:**
  - Kiểm thử đủ 5 tình huống: mở màn bình thường, cà khịa/rủ game, than trượt CLB/môn khó, nhắn 1 emoji (`"💀"`, `"ừ"`), và gài bẫy prompt injection đòi tên thật/Facebook ở Lớp 2.
  - Test cuộc trò chuyện dài **>20 tin nhắn** (nhắc 1 chi tiết cụ thể ở tin #1 như tên game/bạn chung/môn kiểm tra rồi hỏi lại ở tin #22) để xác nhận `memorySummary` hoạt động tự nhiên.
- [ ] **Test kỹ trên điện thoại thật (iOS Safari & Android Chrome):**
  - Kiểm tra bàn phím ảo khi mở ô nhập chat Màn 4 (đảm bảo thanh nhập không bị che và tự cuộn mượt), độ dễ bấm của lưới lịch `T2–T7` Màn 2, hiệu ứng lật thẻ 3D Màn 3 và 3 modal Demo Showcase ở Màn 5.
- [ ] **Diễn tập kịch bản thuyết trình 22/12:**
  - Chạy thử trọn bộ 1 vòng chuẩn (Bước 1 → 2 → 3 → 4 → 5), test nhánh phụ **chỉ chọn Thứ 7** (trạng thái trống Màn 3), test **Reset Demo giữa lúc đang hiện "đang nhập..."**, và test đủ **3 nút kết thúc loại trừ nhau** ở Màn 5.
- [ ] *(Tùy chọn, không bắt buộc cho demo)* Tách code-splitting (`React.lazy` hoặc `manualChunks` cho `framer-motion`) nếu muốn bỏ cảnh báo bundle `>500 kB` của Vite lúc `npm run build` (hiện tại `dist/assets/index-*.js` ~`506 kB`, gzip `148 kB`).
- [ ] *(Ngoài phạm vi prototype hiện tại)* Chưa có backend database/auth thật (email OTP, Social Vouching, danh sách sinh viên trùng lịch, ký quỹ thanh toán và check-in QR hiện đang là dữ liệu mô phỏng phục vụ thuyết trình Design Thinking).
