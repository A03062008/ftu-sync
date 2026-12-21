# FTU Sync — Demo & Live Showcase

Web app kết nối ẩn danh 18 phút dành cho sinh viên Đại học Ngoại thương (FTU).

- **Demo Mode (mặc định):** Trải nghiệm mẫu đủ 5 bước, dùng nhân vật AI Gemini ở Bước 4, lưu state trong trình duyệt và không gọi bất kỳ API Live nào.
- **Live Showcase Mode (Giai đoạn A — BRD v1.2):** Bản chạy thật cho một lớp showcase dùng Supabase Postgres + Private Storage, chỉ truy cập qua Vercel Serverless Functions (`api/live/*`).

---

## Chạy local

```bash
npm install
npm run dev
```

Kiểm tra unit test & build production:

```bash
npm test
npm run build
```

---

## Cấu hình Live Showcase (Giai đoạn A)

### 1. Tạo dự án Supabase & chạy Migration

1. Tạo một project mới trên [Supabase](https://supabase.com/).
2. Mở **SQL Editor** và chạy toàn bộ nội dung file [`supabase/migrations/001_live_showcase_phase_a.sql`](./supabase/migrations/001_live_showcase_phase_a.sql).
   - File migration có tính **idempotent** (chạy lại nhiều lần an toàn).
   - Tự động tạo các bảng `lessons_cohort`, `participants`, `audit_logs`, `rate_limits`, các hàm SQL nguyên tử, trigger khóa cứng hồ sơ sau đăng ký, bật RLS chế độ **deny-all** cho `anon`/`authenticated`, và tạo private Storage bucket `portraits` (giới hạn 5 MB, chỉ `image/jpeg` & `image/webp`).
3. *(Tùy chọn)* Kiểm thử trực tiếp constraint `email_normalized` unique và trigger khóa cứng trong **SQL Editor** bằng file [`supabase/tests/verify_phase_a.sql`](./supabase/tests/verify_phase_a.sql) (chạy trong transaction `BEGIN ... ROLLBACK`, không để lại dữ liệu rác).

### 2. Biến môi trường trên Vercel

Vào **Vercel Project → Settings → Environment Variables** và khai báo các biến sau (xem [`.env.example`](./.env.example)):

| Biến | Bắt buộc | Ghi chú bảo mật |
| --- | --- | --- |
| `GEMINI_API_KEY` | Demo Mode | Giữ nguyên cho chat AI ở Demo Mode |
| `GEMINI_MODEL` | Tùy chọn | Mặc định `gemini-2.5-flash` |
| `SUPABASE_URL` | Live Mode | Project URL trong Supabase Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Live Mode | `service_role` secret key (**CHỈ** trên server, tuyệt đối không gắn `VITE_`) |
| `ADMIN_API_TOKEN` | Live Mode | Chuỗi ngẫu nhiên 32 byte hex sinh bằng `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `RATE_LIMIT_SALT` | Tùy chọn | Chuỗi ngẫu nhiên để băm IP trong bảng `rate_limits` |

> **Lưu ý bảo mật:** Không bao giờ đưa `SUPABASE_SERVICE_ROLE_KEY` hoặc `ADMIN_API_TOKEN` vào thư mục `src/`, biến `VITE_*`, hay commit lên Git.

### 3. Lệnh `curl` quản trị cho Host (`/api/live/admin`)

Thay `<DOMAIN>` bằng URL deploy (VD: `https://ftu-sync.vercel.app`) và `<ADMIN_API_TOKEN>` bằng token đã cấu hình trên Vercel.

#### a) Tạo lớp showcase (`create_class`)

```bash
curl -X POST https://<DOMAIN>/api/live/admin \
  -H "Authorization: Bearer <ADMIN_API_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "create_class",
    "name": "Showcase Design Thinking - Anh 01 K65",
    "major": "Kinh tế đối ngoại",
    "cohort": "K65",
    "status": "draft",
    "reason": "Khởi tạo lớp showcase ngày 22/12"
  }'
```

#### b) Mở / đóng trạng thái đăng ký (`set_status`)

Các trạng thái hợp lệ: `draft` | `registration_open` | `registration_closed` | `matching_published`.

```bash
curl -X POST https://<DOMAIN>/api/live/admin \
  -H "Authorization: Bearer <ADMIN_API_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "set_status",
    "status": "registration_open",
    "reason": "Mở đăng ký cho sinh viên trong lớp"
  }'
```

#### c) Cấp lại mã truy cập khi sinh viên mất mã (`reissue_token`)

Mã truy cập mới chỉ trả về **một lần duy nhất**; database chỉ lưu bản băm SHA-256 và tự động ghi nhật ký `audit_logs`.

```bash
curl -X POST https://<DOMAIN>/api/live/admin \
  -H "Authorization: Bearer <ADMIN_API_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "reissue_token",
    "email": "sinhvien.k65@ftu.edu.vn",
    "reason": "Sinh viên đổi điện thoại, yêu cầu cấp lại mã truy cập"
  }'
```

#### d) Host sửa hồ sơ đã khóa có ghi audit log (`override_participant`)

```bash
curl -X POST https://<DOMAIN>/api/live/admin \
  -H "Authorization: Bearer <ADMIN_API_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "override_participant",
    "participantId": "<UUID_PARTICIPANT>",
    "reason": "Sinh viên nhập nhầm tên Instagram",
    "patch": {
      "instagram": "@ten.moi.ftu"
    }
  }'
```
