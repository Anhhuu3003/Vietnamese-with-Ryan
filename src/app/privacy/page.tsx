import Link from 'next/link';
import { ArrowLeft, BookOpen, Lock } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Chính sách Bảo mật - Vietnamese with Ryan',
  description: 'Chính sách quyền riêng tư và bảo vệ dữ liệu Google Classroom của Vietnamese with Ryan',
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#121212] text-slate-800 dark:text-[#e2e2e6]">
      {/* Header */}
      <header className="bg-white dark:bg-[#1e1f22] border-b border-slate-200 dark:border-[#2f3033]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center space-x-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[var(--app-primary)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại trang chủ</span>
          </Link>
          <div className="flex items-center space-x-2 font-bold text-slate-900 dark:text-white text-sm">
            <BookOpen className="w-4 h-4 text-[var(--app-primary)]" />
            <span>Vietnamese with Ryan</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white dark:bg-[#1e1f22] rounded-2xl border border-slate-200 dark:border-[#2f3033] shadow-sm p-8 sm:p-12">
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                Chính sách Quyền riêng tư (Privacy Policy)
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Cập nhật lần cuối: Tháng 10, 2026
              </p>
            </div>
          </div>

          <div className="space-y-6 text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-300">
            <section>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">1. Cam kết bảo mật</h2>
              <p>
                <strong>Vietnamese with Ryan</strong> cam kết tôn trọng và bảo vệ quyền riêng tư của giáo viên và học sinh. Chính sách này giải thích cách chúng tôi thu thập, sử dụng, lưu trữ và bảo vệ thông tin khi bạn đăng nhập và sử dụng tính năng đồng bộ Google Classroom trên trang web của chúng tôi.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">2. Dữ liệu chúng tôi thu thập</h2>
              <p>Khi bạn cấp quyền thông qua Google OAuth 2.0, ứng dụng chỉ truy cập các thông tin cần thiết phục vụ cho việc giảng dạy:</p>
              <ul className="list-disc list-inside mt-2 space-y-1 pl-2">
                <li>
                  <strong>Thông tin hồ sơ giáo viên:</strong> Tên hiển thị, địa chỉ email, ảnh đại diện Google (để hiển thị trạng thái đăng nhập).
                </li>
                <li>
                  <strong>Dữ liệu lớp học (Google Classroom Courses):</strong> Tên lớp học, phần mô tả, mã lớp mà bạn đang làm giáo viên.
                </li>
                <li>
                  <strong>Danh sách học sinh (Rosters):</strong> Tên học sinh, email và ảnh đại diện trong lớp học bạn quản lý (để giáo viên đối soát và chấm điểm).
                </li>
                <li>
                  <strong>Dữ liệu bài tập & điểm số (CourseWork & Submissions):</strong> Tiêu đề bài tập, mô tả, thang điểm, trạng thái bài nộp của học sinh, điểm số bài tập (draftGrade, assignedGrade).
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">3. Mục đích sử dụng dữ liệu</h2>
              <p>Dữ liệu thu thập chỉ được dùng duy nhất cho các mục đích sau:</p>
              <ul className="list-disc list-inside mt-2 space-y-1 pl-2">
                <li>Xác thực phiên làm việc an toàn của giáo viên.</li>
                <li>Hiển thị danh sách lớp học và học viên giúp giáo viên theo dõi tiến độ.</li>
                <li>Tạo các hoạt động học tập Tiếng Việt trên Google Classroom.</li>
                <li>Đồng bộ kết quả điểm số chính xác từ hoạt động về lại sổ điểm Google Classroom.</li>
              </ul>
              <p className="mt-2 font-semibold text-[var(--app-primary)]">
                Chúng tôi cam kết KHÔNG bán, KHÔNG cho thuê, và KHÔNG chia sẻ dữ liệu của bạn hoặc của học sinh cho bất kỳ bên thứ ba hay mạng quảng cáo nào.
              </p>
            </section>

            <section className="bg-slate-50 dark:bg-[#25272a] border border-slate-200 dark:border-[#2f3033] rounded-xl p-5">
              <h2 className="text-base font-bold text-slate-900 dark:text-white mb-2">
                4. Tuân thủ Chính sách Dữ liệu Người dùng của Google API (Google API Services User Data Policy)
              </h2>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-normal">
                Việc Vietnamese with Ryan sử dụng và chuyển giao thông tin nhận được từ Google API cho bất kỳ ứng dụng nào khác sẽ tuân thủ nghiêm ngặt{' '}
                <a
                  href="https://developers.google.com/terms/api-services-user-data-policy"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[var(--app-primary)] font-medium underline"
                >
                  Chính sách Dữ liệu Người dùng Dịch vụ Google API
                </a>
                , bao gồm cả các yêu cầu về <strong>Sử dụng Có giới hạn (Limited Use)</strong>.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 italic mt-2">
                (English: Vietnamese with Ryan&apos;s use and transfer to any other app of information received from Google APIs will adhere to the Google API Services User Data Policy, including the Limited Use requirements.)
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">5. Lưu trữ và Bảo mật thông tin</h2>
              <p>
                - Mã thông báo truy cập (Access Token & Refresh Token) được mã hóa an toàn qua giao thức JWT và truyền qua kết nối bảo mật HTTPS.
              </p>
              <p className="mt-1">
                - Cơ sở dữ liệu Supabase được bảo vệ bởi Row Level Security (RLS) và tường lửa cấp doanh nghiệp.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">6. Quyền kiểm soát dữ liệu của bạn</h2>
              <p>
                Bạn hoàn toàn làm chủ dữ liệu của mình:
              </p>
              <ul className="list-disc list-inside mt-2 space-y-1 pl-2">
                <li>
                  <strong>Hủy quyền truy cập:</strong> Bạn có thể thu hồi quyền truy cập Google Classroom của ứng dụng bất cứ lúc nào tại trang quản lý bảo mật Google:{' '}
                  <a
                    href="https://myaccount.google.com/permissions"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[var(--app-primary)] underline font-medium"
                  >
                    https://myaccount.google.com/permissions
                  </a>.
                </li>
                <li>
                  <strong>Xóa dữ liệu:</strong> Bạn có quyền yêu cầu xóa toàn bộ dữ liệu lớp học đã đồng bộ khỏi hệ thống bằng cách liên hệ với chúng tôi.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">7. Liên hệ</h2>
              <p>
                Nếu bạn có bất kỳ thắc mắc hoặc yêu cầu nào liên quan đến chính sách bảo mật, vui lòng liên hệ:
              </p>
              <p className="mt-1 text-slate-800 dark:text-slate-200 font-medium">
                Dự án: Vietnamese with Ryan<br />
                Website: <a href="https://vietnamese-with-ryan.vercel.app" className="text-[var(--app-primary)] underline">https://vietnamese-with-ryan.vercel.app</a>
              </p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
