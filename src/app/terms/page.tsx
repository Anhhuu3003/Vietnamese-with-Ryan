import Link from 'next/link';
import { ArrowLeft, BookOpen, ShieldCheck } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Điều khoản Dịch vụ - Vietnamese with Ryan',
  description: 'Điều khoản sử dụng dịch vụ và tích hợp Google Classroom của Vietnamese with Ryan',
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[var(--app-bg)] text-[var(--app-text-primary)]">
      {/* Header */}
      <header className="bg-[var(--app-card-bg)] border-b border-[var(--app-border)]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center space-x-2 text-sm font-medium text-[var(--app-text-secondary)] hover:text-[var(--app-primary)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại trang chủ</span>
          </Link>
          <div className="flex items-center space-x-2 font-bold text-[var(--app-title)] text-sm">
            <BookOpen className="w-4 h-4 text-[var(--app-primary)]" />
            <span>Vietnamese with Ryan</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        <div className="bg-[var(--app-card-bg)] rounded-2xl border border-[var(--app-border)] shadow-sm p-8 sm:p-12">
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[var(--app-title)]">
                Điều khoản Dịch vụ (Terms of Service)
              </h1>
              <p className="text-xs text-[var(--app-text-secondary)] mt-0.5">
                Cập nhật lần cuối: Tháng 10, 2026
              </p>
            </div>
          </div>

          <div className="space-y-6 text-sm sm:text-base leading-relaxed text-[var(--app-text-primary)]">
            <section>
              <h2 className="text-lg font-bold text-[var(--app-title)] mb-2">1. Giới thiệu</h2>
              <p>
                Chào mừng bạn đến với <strong>Vietnamese with Ryan</strong> (gọi tắt là &quot;chúng tôi&quot; hoặc &quot;dịch vụ&quot;). Trang web cung cấp các công cụ hỗ trợ giáo viên Tiếng Việt tạo thêm hoạt động học tập, quản lý danh sách lớp học và đồng bộ điểm số bài tập trực tiếp lên nền tảng <strong>Google Classroom</strong>.
              </p>
              <p className="mt-2">
                Bằng việc truy cập hoặc sử dụng ứng dụng của chúng tôi, bạn đồng ý tuân thủ các Điều khoản Dịch vụ này. Nếu bạn không đồng ý, vui lòng ngừng sử dụng dịch vụ.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-[var(--app-title)] mb-2">2. Tài khoản và Quyền truy cập</h2>
              <p>
                - Dịch vụ sử dụng giao thức xác thực Google OAuth 2.0 để xác thực danh tính giáo viên.
              </p>
              <p className="mt-1">
                - Bạn phải có tài khoản Google hợp lệ và có quyền giáo viên (Teacher) trên các khóa học Google Classroom mà bạn muốn quản lý.
              </p>
              <p className="mt-1">
                - Bạn chịu trách nhiệm duy trì tính bảo mật của tài khoản và mọi hoạt động diễn ra dưới tài khoản của mình.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-[var(--app-title)] mb-2">3. Sử dụng Google Classroom API</h2>
              <p>
                Ứng dụng tương tác với Google Classroom thông qua Google API nhằm mục đích:
              </p>
              <ul className="list-disc list-inside mt-2 space-y-1 pl-2">
                <li>Hiển thị danh sách các lớp học mà bạn là giáo viên.</li>
                <li>Hiển thị danh sách học sinh tham gia khóa học.</li>
                <li>Đọc và tạo bài tập/hoạt động học tập theo yêu cầu của bạn.</li>
                <li>Cập nhật điểm số bài tập (assignedGrade / draftGrade) và trạng thái trả bài trực tiếp vào sổ điểm Google Classroom.</li>
              </ul>
              <p className="mt-2">
                Chúng tôi cam kết chỉ sử dụng các quyền được cấp đúng mục đích sư phạm và quản lý lớp học của bạn.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-[var(--app-title)] mb-2">4. Quy định sử dụng hợp pháp</h2>
              <p>Bạn cam kết không:</p>
              <ul className="list-disc list-inside mt-2 space-y-1 pl-2">
                <li>Sử dụng ứng dụng vào mục đích vi phạm pháp luật, gian lận học thuật hoặc quấy rối học sinh.</li>
                <li>Thực hiện các hành vi gây cản trở, phá hoại hoặc can thiệp trái phép vào hệ thống của Google hoặc dịch vụ của chúng tôi.</li>
                <li>Thu thập dữ liệu học sinh vì mục đích thương mại ngoài phạm vi quản lý khóa học.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-bold text-[var(--app-title)] mb-2">5. Quyền sở hữu trí tuệ</h2>
              <p>
                Nội dung, giao diện, mã nguồn và biểu trưng của Vietnamese with Ryan thuộc quyền sở hữu của tác giả. Nội dung bài giảng và tài liệu học tập do bạn tải lên thuộc quyền sở hữu của bạn. Google Classroom là nhãn hiệu thuộc sở hữu của Google LLC.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-[var(--app-title)] mb-2">6. Giới hạn trách nhiệm</h2>
              <p>
                Dịch vụ được cung cấp trên nguyên tắc &quot;nguyên trạng&quot; (as-is). Chúng tôi luôn nỗ lực đảm bảo hệ thống vận hành ổn định và chính xác, tuy nhiên không chịu trách nhiệm đối với sự cố gián đoạn dịch vụ ngoài tầm kiểm soát bắt nguồn từ máy chủ bên thứ ba (Google API, Vercel, Supabase).
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-[var(--app-title)] mb-2">7. Chấm dứt dịch vụ</h2>
              <p>
                Bạn có thể ngừng sử dụng dịch vụ bất kỳ lúc nào bằng cách đăng xuất và hủy quyền truy cập của ứng dụng trong phần cài đặt bảo mật tài khoản Google của bạn tại:{' '}
                <a
                  href="https://myaccount.google.com/permissions"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[var(--app-primary)] underline"
                >
                  https://myaccount.google.com/permissions
                </a>.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-[var(--app-title)] mb-2">8. Liên hệ</h2>
              <p>
                Nếu bạn có bất kỳ câu hỏi nào về Điều khoản Dịch vụ, vui lòng liên hệ đội ngũ Vietnamese with Ryan qua trang web chính thức hoặc email hỗ trợ của dự án.
              </p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
