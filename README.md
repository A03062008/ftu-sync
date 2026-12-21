# FTU Sync V2.0 — Live Showcase Ready

Web app hẹn gặp "Hộp mù 3 lớp" dành cho sinh viên Đại học Ngoại thương (FTU):

- **Default Mode (Demo nhanh):** Giữ nguyên 100% luồng 5 bước mẫu + AI Gemini, hoạt động ngay cả khi chưa cấu hình backend.
- **Advanced Mode (Ghép cặp thực tế trong lớp — Multi-Batch):** Đăng ký nhanh bằng email `@ftu.edu.vn` + **Mã đợt (Batch Code)** (không cần OTP), ảnh chân dung **tùy chọn** làm mờ ở Bước 3 và mở rõ ở Bước 5, ghép cặp 1-1 phía server kèm **điểm tương thích 0–10**, chat 2 chiều thật ở Bước 4, và trang quản trị ẩn **`/admin`** cho BTC.

---

## 1. Chạy local & kiểm thử

```bash
npm install
npm test
npm run build
npm run dev
```

---

## 2. Triển khai Supabase + Vercel cho buổi Showcase

### Bước 1: Tạo Database & Storage trên Supabase

1. Tạo project mới tại [Supabase](https://supabase.com/).
2. Mở **SQL Editor** và chạy toàn bộ file [`supabase/schema.sql`](./supabase/schema.sql).
   - Tạo 4 bảng gọn nhẹ: `batches`, `participants`, `matches`, `messages`.
   - Ràng buộc `UNIQUE (batch_id, email_normalized)` chống trùng lặp, tự động khôi phục phiên nếu sinh viên đăng nhập lại đúng email & mã đợt.
   - Trigger tự động khóa chỉnh sửa hồ sơ ngay khi đợt chuyển từ `registration_open` sang `matching_published` / `closed`.
   - Bật RLS (deny-all cho `anon`/`authenticated`) và tạo private Storage bucket `portraits` (`<= 2MB`, JPEG/WebP).

### Bước 2: Khai báo Environment Variables trên Vercel

Vào **Vercel → Project Settings → Environment Variables** (tick môi trường cần chạy, ví dụ **Preview** cho nhánh `feat/live-showcase` hoặc **Production** khi merge):

| Biến | Mục đích | Lưu ý bảo mật |
| --- | --- | --- |
| `SUPABASE_URL` | Project URL của Supabase | Server-side |
| `SUPABASE_SERVICE_ROLE_KEY` | `service_role` key của Supabase | **Chỉ ở server (`/api/*`), tuyệt đối không gắn `VITE_`** |
| `ADMIN_PASSCODE` | Mật khẩu mở trang ẩn `/admin` | **Chỉ ở server (`/api/live/admin`)** |
| `GEMINI_API_KEY` | Chat AI ở Default Mode | Giữ nguyên như cũ |

### Bước 3: Vận hành Multi-Batch trong 2,5 tiếng Showcase

1. BTC truy cập đường dẫn ẩn **`https://<domain>/admin`** (không có link công khai trên trang chủ) và nhập `ADMIN_PASSCODE`.
2. Tạo đợt mới (VD: `FTU-K65-B1` — *Showcase Batch 1*). Đọc mã `FTU-K65-B1` cho sinh viên trong phòng.
3. Sinh viên mở web → chọn **Advanced Mode** → nhập email `@ftu.edu.vn` + mã `FTU-K65-B1` → chọn sở thích, lịch rảnh, chụp ảnh (hoặc bấm *"Bỏ qua / Dùng Avatar ẩn danh"*) → bấm **Lưu hồ sơ & Chờ ghép cặp**.
4. BTC nhìn thấy số lượng sinh viên đã sẵn sàng cập nhật tự động (4 giây/lần) trên `/admin` → bấm **"Chốt sổ & Chạy Ghép Cặp"**.
5. Màn hình Bước 3 của toàn bộ sinh viên tự động hiện kết quả ghép 1-1 kèm điểm `0–10`, ảnh làm mờ (`blur-md`) → chuyển sang Bước 4 chat 2 chiều thật → cả hai bấm **"Chốt hẹn 18 phút"** để mở Bước 5 với **Mã nhận diện chung** và **ảnh rõ nét**!
6. Muốn chạy đợt tiếp theo, BTC chỉ cần tạo `FTU-K65-B2`, `FTU-K65-B3` ngay trên `/admin`.
