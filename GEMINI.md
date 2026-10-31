# Material Design 3 (MD3) Guidelines & Architecture Rules

This project strictly adheres to Google's **Material Design 3 (Material You)** specifications across all interfaces, components, styling, and future features.

---

## 1. Type Scale (Typography) — 3 Chuẩn Role Chữ (Title, Heading, Content)
Hệ thống chữ được chuẩn hóa rút gọn thành **đúng 3 role chữ duy nhất** trên toàn bộ dự án, khắc phục triệt để tình trạng chữ nội dung bị nhỏ:
1. **Title (Tiêu đề lớn / Header Bar / Modal chính / Hero Splash)**:
   - Kích thước: `26px - 28px` trên Desktop, `24px` trên Mobile.
   - Trọng lượng: `font-bold` (700), `line-height: 1.3` (34px - 36px).
   - Màu sắc: Màu thương hiệu chính `var(--app-title)` (Đỏ `#ab2124` Light mode / Vàng `#ffc000` Dark mode).
   - Utility class: `.role-title`, `.app-role-title`, `.app-title`, `.md-typescale-title-large`, `.md-typescale-headline-*`.
2. **Heading (Tiêu đề mục / Section Card / Đề bài câu hỏi / Subheader)**:
   - Kích thước: `19px - 20px` (line-height: 26px - 28px).
   - Trọng lượng: `font-bold` (700) hoặc `font-semibold` (600).
   - Màu sắc: `var(--app-title)` hoặc `var(--app-text-primary)`.
   - Utility class: `.role-heading`, `.app-role-heading`, `.app-heading`, `.md-typescale-title-medium`, `.md-typescale-title-small`.
3. **Content (Nội dung đọc / Lựa chọn / Điền từ / Bảng biểu / Mô tả / Giải thích / Form / Button)**:
   - Kích thước chuẩn: `15px - 16px` (line-height: 24px, 1.5 - 1.6), đảm bảo đọc thông thoáng, rõ nét, **không bị nhỏ**.
   - Phụ chú / nhãn phụ (supporting text): Tối thiểu `14px` (line-height: 20px), màu `var(--app-text-secondary)`. **Tuyệt đối không dùng cỡ chữ 10px - 12px cho nội dung đọc**.
   - Trọng lượng: `font-normal` (400) hoặc `font-medium` (500).
   - Màu sắc: `var(--app-text-primary)`.
   - Utility class: `.role-content`, `.app-role-content`, `.app-content`, `.md-typescale-body-*`, `.md-typescale-label-*`.

*Font family:* Strictly use **Google Sans** / **Google Sans Text** for brand and plain text.

---

## 2. Dynamic Color System & Brand Roles
Color roles are synchronized across the entire project. **Chỉ được dùng 4 màu chữ trên toàn bộ giao diện: Đỏ, Vàng, Đen, Trắng** (trừ trường hợp màu theme khoá học):
- **Light Mode Palette**:
  - Page Background (`--app-bg`): Pure White (`#ffffff`) — *never pink or salmon tint*.
  - Surface Card (`--app-card-bg`): Clean White (`#ffffff`).
  - Primary / Titles / Icons (`--app-title`, `--app-icon`, `--md-sys-color-primary`): Brand Red (`#ab2124`).
  - On-Primary (`--md-sys-color-on-primary`): White (`#ffffff`).
  - Body Text (`--app-text-primary`): Crisp Black (`#111827` / `#000000`).
  - Supporting Text (`--app-text-secondary`): Crisp Black (`#111827`) hoặc Đỏ (`#ab2124`). *Không dùng màu xám mờ*.
  - Border (`--app-border`): Clean light gray (`#e5e7eb`).
  - Buttons with red background: Labels & icons **MUST be White** (`#ffffff`).
- **Dark Mode Palette**:
  - Page Background (`--app-bg`): Deeper Dark Black (`#090a0c`).
  - Surface Card (`--app-card-bg`): Deep Dark (`#121316`).
  - Primary / Titles / Icons (`--app-title`, `--app-icon`, `--md-sys-color-primary`): Brand Yellow (`#ffc000`).
  - On-Primary (`--md-sys-color-on-primary`): Black (`#000000`).
  - Body Text (`--app-text-primary`): Pure White (`#ffffff`). **Tuyệt đối không để chữ màu đen trong Dark Mode.**
  - Supporting Text (`--app-text-secondary`): Pure White (`#ffffff`) hoặc Vàng (`#ffc000`). **Không được dùng màu đen hoặc xám tối.**
  - Border (`--app-border`): Refined dark border (`#23252c`).
  - Buttons with yellow background: Labels & icons **MUST be Black** (`#000000`).
- **Dynamic Contrast Rule**:
  - Any dynamic course background (banner, badge, pill) must be evaluated with `isLightColor(hexColor)`. If light (e.g. Yellow `#ffc000`), text and icons must be Black (`#000000`); if dark (e.g. Red `#ab2124`), text and icons must be White (`#ffffff`).

---

## 2.1. Copywriting & No Unnecessary Hints Rule
- **TUYỆT ĐỐI KHÔNG chèn các đoạn văn bản hướng dẫn rườm rà, giải thích phụ hoặc security note** dưới các thanh tiêu đề (Page Header Bar) hoặc trong các tab, cards (như: *"Manage and sync Google Classroom activities and grades"*, *"General class info, invite code..."*, *"Google Classroom API Security Note..."*).
- Giao diện phải sạch sẽ, tinh gọn, tập trung vào hành động và nội dung chính theo tinh thần Material Design 3.

---

## 3. Elevation System (Z-Axis Depth)
Use MD3 Elevation levels to represent spatial depth:
- `Level 0` (`.md-elevation-0`): Flat containers on surface.
- `Level 1` (`.md-elevation-1`): Content cards, feed cards at rest.
- `Level 2` (`.md-elevation-2`): Contained loading indicators, hover states.
- `Level 3` (`.md-elevation-3`): Navigation Rail, Snackbars, Floating Action Buttons (FAB).
- `Level 4` (`.md-elevation-4`): Side sheets, elevated menus.
- `Level 5` (`.md-elevation-5`): Modal dialogs, Date & Time pickers.

---

## 4. Motion Physics & Easing
All animated components must use MD3 transition curves:
- **Standard Easing** (`var(--md-sys-motion-easing-standard)`): `cubic-bezier(0.2, 0, 0, 1.0)`. Used for on-screen transitions, hover states, toggles.
- **Emphasized Decelerate** (`var(--md-sys-motion-easing-emphasized-decelerate)`): `cubic-bezier(0.05, 0.7, 0.1, 1.0)`. Used for dialog entrance, bottom sheet entrance, snackbar reveal.
- **Emphasized Accelerate** (`var(--md-sys-motion-easing-emphasized-accelerate)`): `cubic-bezier(0.3, 0, 0.8, 0.15)`. Used for dialog/sheet exits.
- **Durations**:
  - Micro-interactions: `100ms` - `200ms` (short).
  - Component expansions / sheet slides: `250ms` - `350ms` (medium).
  - Full-screen or modal reveals: `450ms` - `500ms` (long).

---

## 5. Shape System
Strictly use MD3 shape corner tokens:
- `None` (0px): Full-bleed banners, borders.
- `Extra Small` (4px, `.md-shape-xs`): Badges, tooltips, small chips.
- `Small` (8px, `.md-shape-sm`): Scrollbars, menu items.
- `Medium` (12px, `.md-shape-md`): Small cards, select dropdown options.
- `Large` (16px, `.md-shape-lg`): Filled text fields (`16px 16px 0 0`), list items, medium cards.
- `Extra Large` (28px / 32px, `.md-shape-xl` / `rounded-3xl`): Dialogs, surface cards, date pickers.
- `Full` (9999px, `.md-shape-full`): Filled buttons, navigation destination indicator pills, avatars.

---

## 6. Spacing Scale
All layout margins, paddings, and gaps follow the 4px / 8px incremental grid:
- `4px` (`gap-1`, `p-1`)
- `8px` (`gap-2`, `p-2`)
- `12px` (`gap-3`, `p-3`)
- `16px` (`gap-4`, `p-4`)
- `24px` (`gap-6`, `p-6`)
- `32px` (`gap-8`, `p-8`)
- `48px` (`py-12`)
- `64px` (`py-16`)

---

## 7. Component Usage Rules for Future Features
1. **Text Fields**:
   - MUST use `MdFilledTextField` (`<md-filled-text-field>`).
   - DO NOT use `MdOutlinedTextField` or raw native text inputs.
2. **Alerts & Notifications**:
   - MUST use the MD3 `MdSnackbar` system via `showSnackbar(message, type, actionLabel, onAction)`.
   - DO NOT use native `alert()` or raw custom banner alert boxes.
3. **Classwork & Feed Lists**:
   - MUST use `MdList` (`<md-list>`) and `MdListItem` (`<md-list-item>`) with interactive ripple, `slot="start"` for icons, `slot="headline"` for titles, `slot="supporting-text"` for details, and `slot="end"` for actions.
4. **Loading States (Full Page Loader Architecture)**:
   - **BẮT BUỘC sử dụng màn hình loader toàn trang (`FullPageLoader`)** cho TẤT CẢ các trạng thái loading trong toàn bộ dự án (cho dù là tải dữ liệu cho toàn bộ trang hay tải dữ liệu cho một phần/tab/section trên trang).
   - **Khi chọn một khoá học**: BẮT BUỘC hiển thị màn hình loader toàn trang (`FullPageLoader`) cho đến khi toàn bộ API dữ liệu của khoá học (activities, coursework, topics, materials, calendar, students, teachers, announcements, v.v.) tải xong hoàn toàn mới hiển thị giao diện khoá học, tránh việc hiển thị chắp vá từng phần.
   - Thay thế toàn bộ các loader cục bộ, spinner nhỏ (`MdCircularProgress`), placeholder nhấp nháy (skeleton pulse) hoặc card loading bằng `FullPageLoader` chuẩn với hiệu ứng Book Animation thương hiệu `Vietnamese with Ryan`.
5. **Navigation Rail & Navigation Bar**:
   - Desktop & iPad: MD3 Navigation Rail with active indicator pill (`w-14 h-8 rounded-full`).
   - Mobile: MD3 Navigation Bar (`h-20`, active pill `w-16 h-8 rounded-full`).
6. **Dividers**:
   - MUST use `MdDivider` (`<md-divider>`) to separate sections cleanly.
7. **Date & Time Inputs**:
   - MUST use `MdDatePicker` for dates and `MdTimePicker` with the interactive clock dial for times.
8. **Checkboxes**:
   - MUST use `MdCheckbox` (`<md-checkbox>`). Never use browser native checkboxes.

---

## 8. Page Layout & Component Spacing Standards (MD3 Architecture)
- **Standard Page Container**:
  - All main pages MUST use `.md-page-layout` or `w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 flex flex-col`.
  - NEVER use mismatched full-width (`w-full` without `max-w-7xl`) or different outer paddings across different pages.
- **Unified Page Header Bar**:
  - All top-level pages MUST use `.md-header-bar` or `flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--app-border)] mb-6 sm:mb-8`.
  - Title: `.md-typescale-headline-small sm:.md-typescale-headline-medium font-bold text-[var(--app-title)]`.
  - Subtitle: `.md-typescale-body-small text-[var(--app-text-secondary)]`.
  - Icon: 24px sm:32px with `text-[var(--app-primary)]`.
- **Card Grids & Card Anatomy**:
  - Responsive Grid: `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6` (or `.md-card-grid`).
  - Card Dimensions: Fixed `h-[320px] rounded-2xl` (`.md-card-standard`).
  - Card Header Banner: Fixed `h-[128px] p-5 relative`.
  - Overlapping Avatar / Badge: 48px circle (`w-12 h-12 rounded-full absolute right-4 -bottom-6 ring-4 ring-[var(--app-card-bg)] shadow-md`).
  - Card Body: `p-5 pt-8 flex-1 flex flex-col justify-between overflow-hidden`.
  - Card Footer: Fixed `h-14 px-4 py-2 border-t border-[var(--app-border)] bg-[var(--md-sys-color-surface-container-low)] flex items-center justify-between`.

---

## 9. Supabase Database Naming Conventions & Extension Modules
- **Class Naming Convention**:
  - Dù Google Classroom API sử dụng `course` và `courseWork`, **toàn bộ tên bảng trong Supabase liên quan đến lớp học bắt buộc phải sử dụng tiền tố hoặc danh từ `class_`** (hoặc `classes`) cho đồng bộ với định danh trên web app (`/classes`, Lớp học).
  - Không đặt tên bảng có tiền tố `course_` (ví dụ: dùng `class_attendance_sessions`, `class_extension_activities`, `class_attendance_records`, `class_student_tuition`).
  - Cột định danh liên kết với lớp học Google Classroom ưu tiên dùng `class_id` (hoặc chấp nhận `course_id` ở các bảng lịch sử nếu cần thiết để tương thích ngược).
  - Cột định danh liên kết với hoạt động Google Classroom CourseWork là `course_work_id`.
- **Bảng Quản Lý Hoạt Động Module Mở Rộng (`class_extension_activities`)**:
  - Bảng `class_extension_activities` là registry trung tâm lưu trữ tất cả các hoạt động thuộc các module tự phát triển (như Điểm danh / Attendance, Bài kiểm tra, v.v.).
  - Bảng này bắt buộc có trường `course_work_id` để map 1-1 với Assignment/CourseWork trên Google Classroom, cùng trường `module_type` (ví dụ `'ATTENDANCE'`).
  - **Cơ chế Edit & Open Interception**: Khi người dùng xem hoặc nhấn "Chỉnh sửa" (Edit) bất kỳ hoạt động nào trong luồng Classwork (kể cả trên Google Classroom nó chỉ là một Assignment thông thường), hệ thống phải đối chiếu qua `class_extension_activities`. Nếu hoạt động thuộc module mở rộng, hệ thống phải mở workspace/modal của module tương ứng (ví dụ: mở Attendance Workspace) thay vì mở dialog chỉnh sửa Assignment mặc định.

---

## 10. Optimistic UI Updates & Instant Responsiveness (UX Architecture)
Tất cả các hành động tương tác của người dùng trên toàn bộ giao diện (chuyển trạng thái, thêm mới, sửa, xoá, bật/tắt switch, duyệt yêu cầu) **BẮT BUỘC tuân thủ nguyên lý Phản ứng tức thì (Optimistic UI Updates)**:
1. **Cập nhật giao diện ngay lập tức (Zero-Latency Feedback)**:
   - Khi người dùng nhấn nút hoặc thay đổi trạng thái (ví dụ: đổi trạng thái buổi học, thêm hoạt động mới, xoá buổi học, duyệt đơn nghỉ phép, bật/tắt tính học phí):
     - Giao diện phải cập nhật state cục bộ (React state) **NGAY LẬP TỨC**, đóng modal / cập nhật badge / thêm hoặc ẩn dòng tương ứng mà không phải chờ API hoặc database phản hồi.
2. **Đồng bộ nền (Background Synchronization)**:
   - Request API gọi đến Supabase hoặc Google Classroom / Google Calendar được thực thi ngầm ở background.
3. **Xử lý Thành công & Thông báo (Success Notification)**:
   - Khi request hoàn tất thành công, hiển thị thông báo nhẹ qua `showSnackbar(message, 'success')`.
4. **Cơ chế Khôi phục trạng thái khi lỗi (Rollback on Error)**:
   - Luôn lưu lại bản sao lưu trạng thái trước đó (`previousState`).
   - Nếu API thất bại hoặc gặp lỗi mạng: hệ thống phải **tự động hoàn tác (rollback)** state giao diện về đúng giá trị cũ trước đó và lập tức hiển thị thông báo lỗi qua `showSnackbar(errorMessage, 'error')`.
5. **Tuyệt đối không dùng Loading toàn màn hình làm nghẽn tương tác người dùng** đối với các thao tác chuyển trạng thái, xoá hay thêm nhanh.

---

## 11. Storage & Database Isolation Rule (Cloudflare R2 & D1 vs. Supabase)
- **Đặc quyền Lưu trữ Media (Cloudflare R2 cho Flashcards & Question Bank, Supabase Storage cho các module khác)**:
  - **Flashcards & Question Bank (Ngân hàng câu hỏi)**: Lưu trữ media (hình ảnh, audio phát âm 3 miền, video minh hoạ, ảnh gắn nhãn labeling/hotspot) trên **Cloudflare R2**. Riêng Database bộ từ điển và lịch sử ôn tập lặp lại ngắt quãng (SRS logs) lưu trên **Cloudflare D1**.
  - **Các module khác của hệ thống** (Lớp học, Buổi học, Điểm danh, Học phí, Lớp mẫu, Phép nghỉ, Profile người dùng, v.v.): **BẮT BUỘC sử dụng Supabase** (Supabase Database & Supabase Storage).
- **Cơ chế Tự động Dọn dẹp & Xoá Media khi Thay thế hoặc Xoá (Storage Auto-Cleanup)**:
  - Khi người dùng **thay thế** hoặc **xoá** hình ảnh, audio, video trong Flashcards, Question Bank hay các module khác: hệ thống **BẮT BUỘC tự động xoá file cũ tương ứng trong Cloudflare R2 hoặc Supabase Storage** (cả ở giao diện client-side và backend API / database trigger), tuyệt đối không để file rác bị bỏ quên (orphaned).
  - Khi xoá câu hỏi trong Ngân hàng câu hỏi hoặc xoá từ vựng / chủ đề Flashcards: toàn bộ các file media liên kết (ảnh, audio 3 miền, video nhúng) phải được tự động quét và xoá sạch khỏi Cloudflare R2.
- **Liên kết Hoạt động & Xóa đồng bộ (`activity_id`)**:
  - Bảng `flashcard_student_notebooks` và `flashcard_review_logs` trong D1 bắt buộc phải có cột `activity_id` (lưu định danh hoạt động / CourseWork của Google Classroom).
  - Khi một hoạt động liên kết bị xoá, hệ thống phải tự động dọn dẹp sạch sẽ: xoá toàn bộ sổ từ vựng của học sinh trong lớp (`flashcard_student_notebooks`) và toàn bộ lịch sử luyện tập (`flashcard_review_logs`) liên kết với `activity_id` đó.

---

## 12. Quiz, Placement Test & Question Preview Synchronization Rule
- **Đồng bộ màn hình xem trước (Question Preview) với màn hình làm bài của thí sinh (Quiz & Placement Test)**:
  - Giao diện xem trước câu hỏi (`QuestionPreviewModal`) BẮT BUỘC phải đồng bộ 100% về bố cục, cấu trúc thẻ, kích thước phông chữ và trải nghiệm tương tác với màn hình làm bài thi thực tế của học sinh trong cả module Quiz (`/quiz`) và Placement Test (`/placement-test`).
  - Toàn bộ các câu hỏi trắc nghiệm (Multiple Choice / Multi-Select) BẮT BUỘC sử dụng component Material Design 3 chuẩn:
    - Câu hỏi một đáp án: BẮT BUỘC dùng `<md-radio>` (`MdRadio`), tuyệt đối không dùng custom circle `div` hoặc native input.
    - Câu hỏi nhiều đáp án: BẮT BUỘC dùng `<md-checkbox>` (`MdCheckbox`), tuyệt đối không dùng custom square `div` hoặc native input.
  - Bố cục phương án (ngang 4 cột trên desktop / dọc) và thẻ đáp án phải đồng nhất tuyệt đối giữa màn hình soạn câu hỏi, màn hình xem trước và màn hình làm bài thực tế của học sinh.





