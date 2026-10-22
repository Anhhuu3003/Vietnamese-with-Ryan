export type Language = 'en' | 'vi';

export interface Translations {
  appTitle: string;
  appSubtitle: string;
  signInWithGoogle: string;
  signInDesc: string;
  continueWithGoogle: string;
  signOut: string;
  supabaseConnected: string;
  supabaseDirect: string;
  supabaseActive: string;
  supabaseSchemaPending: string;
  unauthorizedTeacherError: string;
  coursesTitle: string;
  coursesSubtitle: string;
  refreshCourses: string;
  noCoursesFound: string;
  courseCode: string;
  selectedCourseLabel: string;
  selectedCourseBadge: string;
  selectCoursePrompt: string;
  openInClassroom: string;
  customizeThemeColor: string;
  chooseThemeColorTitle: string;
  presetColors: string;
  customHexColor: string;
  applyColor: string;
  resetColor: string;
  tabClasswork: string;
  tabGradeSync: string;
  tabStudents: string;
  allTopics: string;
  noTopic: string;
  activitiesCount: string;
  createActivityBtn: string;
  assignment: string;
  quizAssignment: string;
  question: string;
  material: string;
  reusePost: string;
  topic: string;
  edit: string;
  delete: string;
  confirmDelete: string;
  createTitle: string;
  editTitle: string;
  titleLabel: string;
  titlePlaceholder: string;
  descLabel: string;
  descPlaceholder: string;
  pointsLabel: string;
  topicLabel: string;
  chooseTopicPlaceholder: string;
  questionTypeLabel: string;
  shortAnswer: string;
  multipleChoice: string;
  answerChoices: string;
  addChoice: string;
  linkAttachmentLabel: string;
  cancel: string;
  saveChanges: string;
  createNow: string;
  creating: string;
  saving: string;
  reauthNoticeTitle: string;
  reauthNoticeDesc: string;
  reauthButton: string;
  syncNoticeTitle: string;
  syncNoticeDesc: string;
  selectWorkToGradeLabel: string;
  noGradableWorkNotice: string;
  refreshGrades: string;
  loadingData: string;
  noStudentsInWork: string;
  studentHeader: string;
  statusHeader: string;
  currentGradeHeader: string;
  inputGradeHeader: string;
  actionsHeader: string;
  statusReturned: string;
  statusTurnedIn: string;
  statusNotTurnedIn: string;
  draftGradeSuffix: string;
  noGradeYet: string;
  returnCheckbox: string;
  syncGradeBtn: string;
  syncingBtn: string;
  syncSuccess: string;
  syncFailed: string;
  studentRosterTitle: string;
  refreshRoster: string;
  noStudentsInClass: string;
  terms: string;
  privacy: string;
  googlePolicy: string;
  footerRights: string;
  lightMode: string;
  darkMode: string;
  languageLabel: string;
}

export const translations: Record<Language, Translations> = {
  en: {
    appTitle: 'Vietnamese with Ryan',
    appSubtitle: 'Google Classroom Activities & Grade Sync',
    signInWithGoogle: 'Sign in with Google',
    signInDesc: 'Manage Google Classroom assignments, questions, materials, topics, and seamlessly sync grades.',
    continueWithGoogle: 'Continue with Teacher Google Account',
    signOut: 'Sign Out',
    supabaseConnected: 'Supabase: Connected',
    supabaseDirect: 'Supabase: Google API Direct',
    supabaseActive: 'Supabase Active',
    supabaseSchemaPending: 'Supabase: Setup Schema',
    unauthorizedTeacherError: 'Your account is not on the internal authorized teacher whitelist. Please contact the administrator.',
    coursesTitle: 'Your Classes',
    coursesSubtitle: 'Select a class to manage coursework, topics, student rosters, and sync grades',
    refreshCourses: 'Sync Classes',
    noCoursesFound: 'No Google Classroom courses where you are a teacher were found.',
    courseCode: 'Code',
    selectedCourseLabel: 'Current Class',
    selectedCourseBadge: 'Active Class',
    selectCoursePrompt: 'Click to select',
    openInClassroom: 'Open in Classroom',
    customizeThemeColor: 'Course Theme Color',
    chooseThemeColorTitle: 'Customize Course Theme Color',
    presetColors: 'Classroom Palette Presets',
    customHexColor: 'Custom HEX Color',
    applyColor: 'Apply Color',
    resetColor: 'Reset to Default',
    tabClasswork: 'Classwork & Activities',
    tabGradeSync: 'Grade Sync Runner',
    tabStudents: 'Students',
    allTopics: 'All topics',
    noTopic: 'No topic',
    activitiesCount: 'activities',
    createActivityBtn: 'Create',
    assignment: 'Assignment',
    quizAssignment: 'Quiz assignment',
    question: 'Question',
    material: 'Material',
    reusePost: 'Reuse post',
    topic: 'Topic',
    edit: 'Edit',
    delete: 'Delete',
    confirmDelete: 'Are you sure you want to delete this item from Google Classroom?',
    createTitle: 'Create New Activity',
    editTitle: 'Edit Activity',
    titleLabel: 'Title *',
    titlePlaceholder: 'e.g., Vietnamese Pronunciation Practice 1',
    descLabel: 'Instructions / Description',
    descPlaceholder: 'Provide step-by-step instructions for your students...',
    pointsLabel: 'Max Points',
    topicLabel: 'Topic',
    chooseTopicPlaceholder: 'No topic',
    questionTypeLabel: 'Question Format',
    shortAnswer: 'Short Answer',
    multipleChoice: 'Multiple Choice',
    answerChoices: 'Answer Choices:',
    addChoice: '+ Add choice',
    linkAttachmentLabel: 'Google Forms / Reference Link (Optional)',
    cancel: 'Cancel',
    saveChanges: 'Save Changes',
    createNow: 'Create',
    creating: 'Creating...',
    saving: 'Saving...',
    reauthNoticeTitle: 'Google Account Permissions Update Required',
    reauthNoticeDesc: 'Topic and Material features require granting additional scopes. Click the button to grant permissions.',
    reauthButton: 'Grant Permissions Now',
    syncNoticeTitle: 'Google Classroom API Security Note:',
    syncNoticeDesc: 'Per Google Classroom policies, grades can only be updated for activities created via this application (using the "+ Create" button). Assignments created manually in Classroom web UI cannot be patched via external API.',
    selectWorkToGradeLabel: '1. Select activity to grade:',
    noGradableWorkNotice: 'No gradable activities found in this class. Switch to the Classwork tab to create an assignment first.',
    refreshGrades: 'Refresh Grades',
    loadingData: 'Loading data...',
    noStudentsInWork: 'No student submissions found for this activity.',
    studentHeader: 'Student',
    statusHeader: 'Submission Status',
    currentGradeHeader: 'Current Grade on Google',
    inputGradeHeader: 'Input Grade to Sync',
    actionsHeader: 'Action',
    statusReturned: 'Returned',
    statusTurnedIn: 'Turned in',
    statusNotTurnedIn: 'Assigned / Not turned in',
    draftGradeSuffix: '(draft)',
    noGradeYet: 'No grade',
    returnCheckbox: 'Return to student',
    syncGradeBtn: 'Sync Grade',
    syncingBtn: 'Syncing...',
    syncSuccess: 'Grade synced successfully to Google Classroom!',
    syncFailed: 'Sync failed',
    studentRosterTitle: 'Students enrolled in this Google Classroom:',
    refreshRoster: 'Refresh Roster',
    noStudentsInClass: 'No students enrolled in this course yet.',
    terms: 'Terms of Service',
    privacy: 'Privacy Policy',
    googlePolicy: 'Google API User Data Policy',
    footerRights: '© 2026 Vietnamese with Ryan. Educational tools and Google Classroom Grade Sync.',
    lightMode: 'Light Mode',
    darkMode: 'Dark Mode',
    languageLabel: 'Language',
  },
  vi: {
    appTitle: 'Vietnamese with Ryan',
    appSubtitle: 'Quản lý hoạt động & Đồng bộ điểm Google Classroom',
    signInWithGoogle: 'Đăng nhập bằng Google',
    signInDesc: 'Quản lý bài tập, câu hỏi trắc nghiệm, tài liệu, chủ đề và đồng bộ điểm số tức thì lên Google Classroom.',
    continueWithGoogle: 'Tiếp tục với tài khoản Google Giáo viên',
    signOut: 'Đăng xuất',
    supabaseConnected: 'Supabase: Đã kết nối',
    supabaseDirect: 'Supabase: Trực tiếp Google API',
    supabaseActive: 'Supabase: Đang hoạt động',
    supabaseSchemaPending: 'Supabase: Cần tạo bảng',
    unauthorizedTeacherError: 'Tài khoản Google của bạn không có trong danh sách giáo viên nội bộ được cấp quyền. Vui lòng liên hệ quản trị viên.',
    coursesTitle: 'Lớp học của bạn',
    coursesSubtitle: 'Chọn một lớp để quản lý bài tập, chủ đề, danh sách học sinh và đồng bộ điểm',
    refreshCourses: 'Đồng bộ lớp học',
    noCoursesFound: 'Không tìm thấy lớp học nào mà bạn là giáo viên trên Google Classroom.',
    courseCode: 'Mã lớp',
    selectedCourseLabel: 'Lớp đang chọn',
    selectedCourseBadge: 'Lớp đang quản lý',
    selectCoursePrompt: 'Bấm để chọn lớp này',
    openInClassroom: 'Mở Google Classroom',
    customizeThemeColor: 'Màu sắc chủ đề lớp',
    chooseThemeColorTitle: 'Tùy chỉnh màu chủ đề khóa học',
    presetColors: 'Bảng màu chuẩn Google Classroom',
    customHexColor: 'Mã màu HEX tùy chọn',
    applyColor: 'Áp dụng màu',
    resetColor: 'Đặt lại mặc định',
    tabClasswork: 'Bài tập & Hoạt động',
    tabGradeSync: 'Chạy thử Đồng bộ Điểm',
    tabStudents: 'Học sinh',
    allTopics: 'Tất cả chủ đề',
    noTopic: 'Không có chủ đề',
    activitiesCount: 'hoạt động',
    createActivityBtn: 'Tạo',
    assignment: 'Assignment (Bài tập)',
    quizAssignment: 'Quiz assignment (Bài tập trắc nghiệm)',
    question: 'Question (Câu hỏi)',
    material: 'Material (Tài liệu)',
    reusePost: 'Reuse post (Sử dụng lại bài đăng)',
    topic: 'Topic (Chủ đề)',
    edit: 'Sửa',
    delete: 'Xóa',
    confirmDelete: 'Bạn có chắc chắn muốn xóa mục này trên Google Classroom không?',
    createTitle: 'Tạo hoạt động mới',
    editTitle: 'Chỉnh sửa hoạt động',
    titleLabel: 'Tiêu đề *',
    titlePlaceholder: 'Ví dụ: Luyện phát âm Tiếng Việt - Bài 1',
    descLabel: 'Hướng dẫn / Mô tả',
    descPlaceholder: 'Hướng dẫn học sinh các bước thực hiện chi tiết...',
    pointsLabel: 'Thang điểm tối đa',
    topicLabel: 'Chủ đề (Topic)',
    chooseTopicPlaceholder: 'Không có chủ đề',
    questionTypeLabel: 'Hình thức câu hỏi',
    shortAnswer: 'Trả lời ngắn',
    multipleChoice: 'Trắc nghiệm (Nhiều lựa chọn)',
    answerChoices: 'Các lựa chọn trả lời:',
    addChoice: '+ Thêm lựa chọn',
    linkAttachmentLabel: 'Đường dẫn Google Forms / Liên kết đính kèm (Tùy chọn)',
    cancel: 'Hủy',
    saveChanges: 'Lưu thay đổi',
    createNow: 'Tạo ngay',
    creating: 'Đang tạo...',
    saving: 'Đang lưu...',
    reauthNoticeTitle: 'Cần cập nhật quyền tài khoản Google',
    reauthNoticeDesc: 'Tính năng Chủ đề và Tài liệu yêu cầu cấp thêm quyền truy cập. Bấm nút bên cạnh để cấp quyền.',
    reauthButton: 'Cấp thêm quyền ngay',
    syncNoticeTitle: 'Lưu ý bảo mật từ Google Classroom API:',
    syncNoticeDesc: 'Theo chính sách của Google, điểm số chỉ có thể đồng bộ cho các hoạt động được TẠO TỪ CHÍNH ỨNG DỤNG NÀY (bằng nút "Tạo"). Bài tập tự tạo thủ công trên web Google Classroom sẽ bị Google chặn quyền ghi đè điểm qua API bên ngoài.',
    selectWorkToGradeLabel: '1. Chọn hoạt động cần đồng bộ điểm:',
    noGradableWorkNotice: 'Lớp chưa có hoạt động nào có điểm. Hãy chuyển sang tab Bài tập & Hoạt động để tạo bài tập trước.',
    refreshGrades: 'Làm mới sổ điểm',
    loadingData: 'Đang tải dữ liệu...',
    noStudentsInWork: 'Chưa có học sinh nào nộp bài cho hoạt động này.',
    studentHeader: 'Học sinh',
    statusHeader: 'Trạng thái bài nộp',
    currentGradeHeader: 'Điểm hiện tại trên Google',
    inputGradeHeader: 'Nhập điểm đồng bộ',
    actionsHeader: 'Thao tác',
    statusReturned: 'Đã trả bài',
    statusTurnedIn: 'Đã nộp bài',
    statusNotTurnedIn: 'Chưa nộp bài',
    draftGradeSuffix: '(bản nháp)',
    noGradeYet: 'Chưa có điểm',
    returnCheckbox: 'Trả bài cho học sinh (Return)',
    syncGradeBtn: 'Đồng bộ điểm',
    syncingBtn: 'Đang đồng bộ...',
    syncSuccess: 'Đồng bộ điểm thành công lên sổ điểm Google Classroom!',
    syncFailed: 'Đồng bộ thất bại',
    studentRosterTitle: 'Danh sách học sinh trong lớp Google Classroom:',
    refreshRoster: 'Làm mới danh sách',
    noStudentsInClass: 'Chưa có học sinh nào tham gia lớp học này.',
    terms: 'Điều khoản Dịch vụ',
    privacy: 'Chính sách Bảo mật',
    googlePolicy: 'Chính sách Dữ liệu Người dùng Google API',
    footerRights: '© 2026 Vietnamese with Ryan. Công cụ hỗ trợ giáo viên và đồng bộ Google Classroom.',
    lightMode: 'Giao diện Sáng',
    darkMode: 'Giao diện Tối',
    languageLabel: 'Ngôn ngữ',
  },
};

export const PRESET_COURSE_COLORS = [
  { name: 'Classroom Blue', hex: '#1967d2' },
  { name: 'Classroom Green', hex: '#137333' },
  { name: 'Classroom Orange', hex: '#e37400' },
  { name: 'Classroom Purple', hex: '#9334e6' },
  { name: 'Classroom Teal', hex: '#007b83' },
  { name: 'Classroom Crimson', hex: '#ab2124' },
  { name: 'Classroom Pink', hex: '#d93025' },
  { name: 'Classroom Yellow', hex: '#f9ab00' },
  { name: 'Classroom Slate', hex: '#5f6368' },
];
