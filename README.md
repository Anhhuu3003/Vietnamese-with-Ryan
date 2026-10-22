# Vietnamese with Ryan - Google Classroom & Grade Sync

Ứng dụng web hỗ trợ giáo viên tạo thêm hoạt động cho học sinh trên **Google Classroom** và **đồng bộ điểm số trực tiếp** lên sổ điểm Classroom, tích hợp cơ sở dữ liệu **Supabase** và triển khai sẵn sàng trên **Vercel**.

---

## 🚀 Luồng hoạt động chính đã hoàn thiện

1. **Đăng nhập Google OAuth (Giáo viên)**:
   - Yêu cầu đầy đủ quyền hạn (scopes) Google Classroom API: xem lớp học (`courses.readonly`), danh sách học sinh (`rosters.readonly`), tạo bài tập và chấm điểm (`coursework.students`).
   - Lấy Refresh Token tự động để duy trì phiên làm việc không bị ngắt quãng.
2. **Đồng bộ lớp học (Courses)**:
   - Tự động lấy tất cả các lớp mà bạn đang là **Giáo viên (Teacher)** từ Google Classroom.
   - Lưu trữ / đồng bộ vào Supabase database.
3. **Đồng bộ danh sách học sinh (Students)**:
   - Xem chi tiết học sinh trong từng lớp: họ tên, email, avatar Google.
   - Lưu trữ vào bảng `students` trên Supabase.
4. **Đồng bộ & Tạo hoạt động (Coursework)**:
   - Xem danh sách bài tập/hoạt động hiện có trên lớp.
   - Tạo bài tập/hoạt động mới ngay trên giao diện web (được push tức thì lên Google Classroom).
5. **Chạy thử luồng Đồng bộ Điểm số (Grade Sync Runner)**:
   - Xem danh sách bài nộp của tất cả học sinh trong bài tập đã chọn.
   - Nhập điểm (ví dụ: `9.5`, `10`, `85/100`) và tùy chọn trả bài (`Return to student`).
   - Bấm nút **"Đồng bộ điểm"** để gọi Google Classroom API (`patch studentSubmissions`) cập nhật điểm draft và điểm chính thức trực tiếp lên Google Classroom của học sinh.

---

## ⚙️ Cấu hình biến môi trường (`.env.local`)

Tạo file `.env.local` từ mẫu `.env.example`:

```bash
# ----------------------------------------------------
# 1. Google OAuth & Google Classroom API Credentials
# Lấy tại: https://console.cloud.google.com/apis/credentials
# ----------------------------------------------------
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret

# Application URL (khi deploy Vercel thì đổi thành domain Vercel của bạn)
NEXT_PUBLIC_APP_URL=http://localhost:3000

# ----------------------------------------------------
# 2. Supabase Configuration (Tùy chọn khi bật database)
# Lấy tại: https://supabase.com/dashboard/project/<id>/settings/api
# ----------------------------------------------------
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
```

---

## 🔑 Hướng dẫn tạo Google OAuth Credentials

1. Truy cập [Google Cloud Console](https://console.cloud.google.com/).
2. Tạo dự án mới (hoặc chọn dự án có sẵn).
3. Bật **Google Classroom API**:
   - Truy cập [Classroom API Library](https://console.cloud.google.com/apis/library/classroom.googleapis.com) và bấm **Enable**.
4. Cấu hình **OAuth consent screen**:
   - User Type: Chọn **External**.
   - Thêm các Scopes:
     - `.../auth/classroom.courses.readonly`
     - `.../auth/classroom.rosters.readonly`
     - `.../auth/classroom.coursework.students`
     - `.../auth/classroom.profile.emails`
   - Test users: Thêm email tài khoản Google bạn dùng để dạy học.
5. Tạo **OAuth 2.0 Client ID**:
   - Application type: **Web application**.
   - **Authorized redirect URIs**:
     - Local test: `http://localhost:3000/api/auth/callback`
     - Vercel deploy: `https://<ten-app-cua-ban>.vercel.app/api/auth/callback`
6. Sao chép `Client ID` và `Client Secret` vào `.env.local`.

---

## 🗄️ Cấu hình Database Supabase

Chạy toàn bộ nội dung trong file [`supabase/schema.sql`](./supabase/schema.sql) tại **SQL Editor** trên Supabase Dashboard để tự động tạo 5 bảng:
- `teachers`: Thông tin giáo viên & refresh token.
- `courses`: Lớp học Google Classroom.
- `students`: Danh sách học sinh theo lớp.
- `course_works`: Các bài tập & hoạt động.
- `student_submissions`: Điểm số & trạng thái bài nộp đã đồng bộ.

> **Lưu ý**: Website được thiết kế linh hoạt: Nếu Supabase chưa được cấu hình, hệ thống sẽ chạy trực tiếp với Google Classroom API mà không bị lỗi. Khi bạn điền Supabase keys, dữ liệu sẽ tự động lưu song song vào database!

---

## 🚢 Triển khai lên Vercel

1. Đẩy code lên GitHub repository.
2. Đăng nhập vào [Vercel](https://vercel.com/) và bấm **Import Project**.
3. Điền các biến môi trường trong mục **Environment Variables**:
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `NEXT_PUBLIC_APP_URL` (Domain Vercel, ví dụ `https://vietnamese-with-ryan.vercel.app`)
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Quay lại Google Cloud Console và thêm redirect URI:
   `https://vietnamese-with-ryan.vercel.app/api/auth/callback`
5. Bấm **Deploy**!
