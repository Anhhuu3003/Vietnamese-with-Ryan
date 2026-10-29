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
  studentNoClassesError: string;
  studentNotEnrolledInSystemCoursesError: string;
  studentRole: string;
  teacherRole: string;
  studentRoleDesc: string;
  teacherRoleDesc: string;
  teacherOnlyFeature: string;
  supabaseNotConfiguredError: string;
  databaseConnectionError: string;
  coursesTitle: string;
  coursesSubtitle: string;
  refreshCourses: string;
  noCoursesFound: string;
  noCoursework: string;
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
  tabStream: string;
  tabClasswork: string;
  tabPeople: string;
  tabGrades: string;
  tabCalendar: string;
  tabDrive: string;
  tabSettings: string;
  tabGradeSync: string;
  tabStudents: string;
  announcementsTitle: string;
  postAnnouncement: string;
  announcementPlaceholder: string;
  postBtn: string;
  noAnnouncements: string;
  meetLink: string;
  joinMeet: string;
  copyCode: string;
  codeCopied: string;
  teachersTitle: string;
  studentsTitle: string;
  coTeachersDesc: string;
  studentsEnrolled: string;
  inviteTeachers: string;
  inviteStudents: string;
  inviteTeacherDialogTitle: string;
  inviteStudentDialogTitle: string;
  inviteTeacherDesc: string;
  inviteStudentDesc: string;
  teacherEmailPlaceholder: string;
  studentEmailPlaceholder: string;
  inviteLinkCopied: string;
  inviteBtn: string;
  inviting: string;
  inviteTeacherSuccess: string;
  inviteStudentSuccess: string;
  inviteEmailRequired: string;
  calendarTitle: string;
  calendarSubtitle: string;
  openGoogleCalendar: string;
  upcomingDueDates: string;
  noUpcomingDueDates: string;
  due: string;
  driveTitle: string;
  driveSubtitle: string;
  openInGoogleDrive: string;
  shareWithTeachersTitle: string;
  shareWithTeachersDesc: string;
  shareWithTeacherBtn: string;
  sharing: string;
  sharedSuccess: string;
  filesInFolder: string;
  noDriveFiles: string;
  fileName: string;
  fileModified: string;
  fileSize: string;
  viewFile: string;
  settingsTitle: string;
  settingsSubtitle: string;
  classDetails: string;
  className: string;
  classSection: string;
  classRoom: string;
  classDescription: string;
  inviteCode: string;
  courseColorTheme: string;
  chooseColorForClass: string;
  meetTitle: string;
  meetSubtitle: string;
  navClasses: string;
  navTemplates: string;
  navProfile: string;
  allClasses: string;
  createTemplateCourse: string;
  noTemplatesFound: string;
  deployToClassroom: string;
  teacherProfile: string;
  authorizedTeacher: string;
  accountEmail: string;
  accountRole: string;
  connectedScopes: string;
  templateClassesTitle: string;
  templateClassesSubtitle: string;
  expandAllTopics: string;
  collapseAllTopics: string;
  deploySuccess: string;
  deploying: string;
  topicFilterLabel: string;
  classDetailsGroup: string;
  generalGroup: string;
  gradingGroup: string;
  classLevels: string;
  classSubject: string;
  roomMeetHint: string;
  saveClassDetails: string;
  savingClassDetails: string;
  classDetailsSaved: string;
  inviteCodesHeading: string;
  inviteCodeLabel: string;
  inviteLink: string;
  copyInviteLink: string;
  linkCopied: string;
  streamAndClassworkHeading: string;
  streamPermissionsLabel: string;
  streamPermStudentsCanPost: string;
  streamPermStudentsCanComment: string;
  streamPermTeachersOnly: string;
  classworkOnStreamLabel: string;
  classworkCondensed: string;
  classworkDetailed: string;
  classworkHide: string;
  draftGradeMissingHeading: string;
  applyDraftZero: string;
  gradeCalculationHeading: string;
  gradeCalcNone: string;
  gradeCalcTotalPoints: string;
  gradeCalcWeighted: string;
  showOverallGradeToStudents: string;
  gradeCategoriesHeading: string;
  gradeCategoryName: string;
  gradeCategoryWeight: string;
  addGradeCategory: string;
  saveSettings: string;
  settingsSaved: string;
  calendarPrevMonth: string;
  calendarNextMonth: string;
  calendarToday: string;
  noEventsOnDay: string;
  eventsOnDay: string;
  driveFoldersHeading: string;
  openClassFolder: string;
  noDriveItemsFound: string;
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
  ungraded: string;
  customLevelLabel: string;
  customLevelOption: string;
  sortActivitiesLabel: string;
  sortChronoAsc: string;
  sortChronoDesc: string;
  sortTitleAsc: string;
  sortCustom: string;
  moveUp: string;
  moveDown: string;
  moveTopicUp: string;
  moveTopicDown: string;
  menuClasses: string;
  menuTemplates: string;
  menuFlashcards: string;
  menuPlacementTest: string;
  menuQuestionBank: string;
  menuProfile: string;
  menuSettings: string;
  menuAdmin: string;
  adminTitle: string;
  themeSystem: string;
  themeLight: string;
  themeDark: string;
  themeModeLabel: string;
  unauthorizedAdminTitle: string;
  unauthorizedAdminDesc: string;
  backToClasses: string;
  statusFilterLabel: string;
  allStatuses: string;
  statusPublished: string;
  statusDraft: string;
  statusScheduled: string;
  activityStateLabel: string;
  scheduleDateLabel: string;
  scheduleTimeLabel: string;
  publishNowAction: string;
  scheduledTimeRequired: string;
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
    studentNoClassesError: 'Your account is not enrolled in any Google Classroom courses.',
    studentNotEnrolledInSystemCoursesError: 'You are not enrolled in any class taught by a registered teacher.',
    studentRole: 'Student',
    teacherRole: 'Teacher',
    studentRoleDesc: 'For students enrolled in courses taught by registered teachers.',
    teacherRoleDesc: 'Restricted to authorized internal teachers.',
    teacherOnlyFeature: 'This feature is only available to teachers.',
    supabaseNotConfiguredError: 'Supabase environment variables are not configured in Vercel. Please add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to Vercel Environment Variables.',
    databaseConnectionError: 'Database connection error with Supabase. Please check your Supabase project status.',
    coursesTitle: 'Your Classes',
    coursesSubtitle: 'Select a class to manage coursework, topics, student rosters, and sync grades',
    refreshCourses: 'Sync Classes',
    noCoursesFound: 'No Google Classroom courses where you are a teacher were found.',
    noCoursework: 'No classwork or materials found yet in this class.',
    courseCode: 'Code',
    selectedCourseLabel: 'Current Class',
    selectedCourseBadge: 'Active Class',
    selectCoursePrompt: 'Click to select',
    openInClassroom: 'Open',
    customizeThemeColor: 'Course Theme Color',
    chooseThemeColorTitle: 'Customize Course Theme Color',
    presetColors: 'Classroom Palette Presets',
    customHexColor: 'Custom HEX Color',
    applyColor: 'Apply Color',
    resetColor: 'Reset to Default',
    tabStream: 'Stream',
    tabClasswork: 'Classwork',
    tabPeople: 'People',
    tabGrades: 'Grades',
    tabCalendar: 'Calendar',
    tabDrive: 'Drive',
    tabSettings: 'Settings',
    tabGradeSync: 'Grade Sync',
    tabStudents: 'Students',
    announcementsTitle: 'Class Stream & Announcements',
    postAnnouncement: 'Announce something to your class',
    announcementPlaceholder: 'Share an announcement with your students...',
    postBtn: 'Post',
    noAnnouncements: 'No announcements posted yet.',
    meetLink: 'Google Meet',
    joinMeet: 'Join Google Meet',
    copyCode: 'Copy class code',
    codeCopied: 'Class code copied to clipboard!',
    teachersTitle: 'Teachers',
    studentsTitle: 'Students',
    coTeachersDesc: 'Co-teachers can manage coursework, post announcements, and view grades.',
    studentsEnrolled: 'Students enrolled',
    inviteTeachers: 'Invite teachers',
    inviteStudents: 'Invite students',
    inviteTeacherDialogTitle: 'Invite co-teachers',
    inviteStudentDialogTitle: 'Invite students',
    inviteTeacherDesc: 'Teachers you add can do everything you can, except delete the class.',
    inviteStudentDesc: 'Invite students to join your class via email or by sharing the invite link.',
    teacherEmailPlaceholder: 'Enter teacher email address',
    studentEmailPlaceholder: 'Enter student email address',
    inviteLinkCopied: 'Invite link copied to clipboard!',
    inviteBtn: 'Invite',
    inviting: 'Inviting...',
    inviteTeacherSuccess: 'Teacher invitation sent successfully!',
    inviteStudentSuccess: 'Student invitation sent successfully!',
    inviteEmailRequired: 'Please enter a valid email address.',
    calendarTitle: 'Course Calendar & Deadlines',
    calendarSubtitle: 'View upcoming assignment deadlines and course events',
    openGoogleCalendar: 'Open in Google Calendar',
    upcomingDueDates: 'Upcoming Due Dates',
    noUpcomingDueDates: 'No upcoming assignment deadlines found.',
    due: 'Due',
    driveTitle: 'Course Drive Folder',
    driveSubtitle: 'Manage teaching materials, files, and student submissions on Google Drive',
    openInGoogleDrive: 'Open Folder in Google Drive',
    shareWithTeachersTitle: 'Share Class Folder with Co-Teachers',
    shareWithTeachersDesc: 'This class folder is stored in your Google Drive. You can grant access to internal teachers so they can view and collaborate on course materials.',
    shareWithTeacherBtn: 'Grant Access',
    sharing: 'Sharing...',
    sharedSuccess: 'Folder shared successfully!',
    filesInFolder: 'Files in Class Folder',
    noDriveFiles: 'No files found in this class folder yet.',
    fileName: 'File Name',
    fileModified: 'Last Modified',
    fileSize: 'Size',
    viewFile: 'View',
    settingsTitle: 'Class Settings',
    settingsSubtitle: 'General class info, invite code, theme color, and Google Classroom links',
    classDetails: 'Class Details',
    className: 'Class Name',
    classSection: 'Section',
    classRoom: 'Room',
    classDescription: 'Description',
    inviteCode: 'Class Invite Code',
    courseColorTheme: 'Course Theme Color',
    chooseColorForClass: 'Customize the color palette of this course',
    meetTitle: 'Google Meet',
    meetSubtitle: 'Video meetings for remote classes',
    navClasses: 'Classes',
    navTemplates: 'Template Classes',
    navProfile: 'Profile',
    allClasses: 'All Classes',
    createTemplateCourse: 'Create Template Class',
    noTemplatesFound: 'No template classes found yet.',
    deployToClassroom: 'Deploy to Google Classroom',
    teacherProfile: 'Teacher Profile',
    authorizedTeacher: 'Authorized Internal Teacher',
    accountEmail: 'Google Email',
    accountRole: 'Role',
    connectedScopes: 'Google Classroom Permissions',
    templateClassesTitle: 'Template Classes',
    templateClassesSubtitle: 'Pre-configured course curricula with topics and activities ready to deploy to Google Classroom.',
    expandAllTopics: 'Expand all',
    collapseAllTopics: 'Collapse all',
    deploySuccess: 'Course created and deployed successfully to Google Classroom!',
    deploying: 'Deploying to Google Classroom...',
    topicFilterLabel: 'Filter by topic',
    classDetailsGroup: 'Class Details',
    generalGroup: 'General',
    gradingGroup: 'Grading',
    classLevels: 'Level(s)',
    classSubject: 'Subject',
    roomMeetHint: 'If this is a Google Meet URL, a video meeting button will appear on the class stream.',
    saveClassDetails: 'Save Class Details',
    savingClassDetails: 'Saving...',
    classDetailsSaved: 'Class details updated successfully on Google Classroom!',
    inviteCodesHeading: 'Invite Codes',
    inviteCodeLabel: 'Class code',
    inviteLink: 'Invite link',
    copyInviteLink: 'Copy invite link',
    linkCopied: 'Invite link copied to clipboard!',
    streamAndClassworkHeading: 'Stream and Classwork',
    streamPermissionsLabel: 'Stream posting permissions',
    streamPermStudentsCanPost: 'Students can post and comment',
    streamPermStudentsCanComment: 'Students can only comment',
    streamPermTeachersOnly: 'Only teachers can post or comment',
    classworkOnStreamLabel: 'Classwork notifications on the stream',
    classworkCondensed: 'Show condensed notifications',
    classworkDetailed: 'Show attachments and details',
    classworkHide: 'Hide notifications',
    draftGradeMissingHeading: 'Draft grade for missing assignments',
    applyDraftZero: 'Assign draft grade of 0 for missing assignments',
    gradeCalculationHeading: 'Overall grade calculation',
    gradeCalcNone: 'No overall grade',
    gradeCalcTotalPoints: 'Total points',
    gradeCalcWeighted: 'Weighted by category',
    showOverallGradeToStudents: 'Show overall grade to students',
    gradeCategoriesHeading: 'Grade categories',
    gradeCategoryName: 'Category Name',
    gradeCategoryWeight: 'Weight (%)',
    addGradeCategory: '+ Add grade category',
    saveSettings: 'Save Settings',
    settingsSaved: 'Settings saved successfully!',
    calendarPrevMonth: 'Previous Month',
    calendarNextMonth: 'Next Month',
    calendarToday: 'Today',
    noEventsOnDay: 'No deadlines on this day.',
    eventsOnDay: 'Assignment Deadlines',
    driveFoldersHeading: 'Class Drive Folders & Files',
    openClassFolder: 'Open in Google Drive',
    noDriveItemsFound: 'No files or folders found in this class folder.',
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
    titleLabel: 'Title',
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
    selectWorkToGradeLabel: 'Select activity to grade',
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
    ungraded: 'Ungraded',
    customLevelLabel: 'Custom Level',
    customLevelOption: 'Custom / Type own...',
    sortActivitiesLabel: 'Display Order',
    sortChronoAsc: 'Creation order (Oldest first)',
    sortChronoDesc: 'Newest first',
    sortTitleAsc: 'Title (A → Z)',
    sortCustom: 'Custom order',
    moveUp: 'Move up',
    moveDown: 'Move down',
    moveTopicUp: 'Move topic up',
    moveTopicDown: 'Move topic down',
    menuClasses: 'Classes',
    menuTemplates: 'Template Classes',
    menuFlashcards: 'Flashcards',
    menuPlacementTest: 'Placement Test',
    menuQuestionBank: 'Question Bank',
    menuProfile: 'Profile',
    menuSettings: 'Settings',
    menuAdmin: 'Admin',
    adminTitle: 'Admin',
    themeSystem: 'System default',
    themeLight: 'Light',
    themeDark: 'Dark',
    themeModeLabel: 'Appearance',
    unauthorizedAdminTitle: 'Access Denied',
    unauthorizedAdminDesc: 'Only authorized teachers can access the Admin console.',
    backToClasses: 'Back to Classes',
    statusFilterLabel: 'Filter by status',
    allStatuses: 'All statuses',
    statusPublished: 'Published',
    statusDraft: 'Draft',
    statusScheduled: 'Scheduled',
    activityStateLabel: 'Status',
    scheduleDateLabel: 'Scheduled date',
    scheduleTimeLabel: 'Scheduled time',
    publishNowAction: 'Publish now',
    scheduledTimeRequired: 'Please set a scheduled date and time in the future',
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
    studentNoClassesError: 'Tài khoản của bạn chưa tham gia lớp học nào trên Google Classroom.',
    studentNotEnrolledInSystemCoursesError: 'Bạn chưa tham gia lớp học nào của giáo viên thuộc hệ thống Vietnamese with Ryan.',
    studentRole: 'Học viên',
    teacherRole: 'Giáo viên',
    studentRoleDesc: 'Dành cho học viên tham gia các lớp học của giáo viên trong hệ thống.',
    teacherRoleDesc: 'Dành riêng cho tài khoản giáo viên được cấp quyền trong hệ thống.',
    teacherOnlyFeature: 'Tính năng này chỉ dành cho giáo viên.',
    supabaseNotConfiguredError: 'Supabase chưa được cấu hình biến môi trường trên Vercel. Vui lòng thêm NEXT_PUBLIC_SUPABASE_URL và SUPABASE_SERVICE_ROLE_KEY vào Vercel Environment Variables.',
    databaseConnectionError: 'Lỗi kết nối cơ sở dữ liệu Supabase. Vui lòng kiểm tra lại cấu hình Supabase.',
    coursesTitle: 'Lớp học của bạn',
    coursesSubtitle: 'Chọn một lớp để quản lý bài tập, chủ đề, danh sách học sinh và đồng bộ điểm',
    refreshCourses: 'Đồng bộ lớp học',
    noCoursesFound: 'Không tìm thấy lớp học nào mà bạn là giáo viên trên Google Classroom.',
    noCoursework: 'Chưa có bài tập hoặc tài liệu nào trong lớp học này.',
    courseCode: 'Mã lớp',
    selectedCourseLabel: 'Lớp đang chọn',
    selectedCourseBadge: 'Lớp đang quản lý',
    selectCoursePrompt: 'Bấm để chọn lớp này',
    openInClassroom: 'Mở',
    customizeThemeColor: 'Màu sắc chủ đề lớp',
    chooseThemeColorTitle: 'Tùy chỉnh màu chủ đề khóa học',
    presetColors: 'Bảng màu chuẩn Google Classroom',
    customHexColor: 'Mã màu HEX tùy chọn',
    applyColor: 'Áp dụng màu',
    resetColor: 'Đặt lại mặc định',
    tabStream: 'Bảng tin',
    tabClasswork: 'Bài tập trên lớp',
    tabPeople: 'Mọi người',
    tabGrades: 'Sổ điểm',
    tabCalendar: 'Lịch',
    tabDrive: 'Drive',
    tabSettings: 'Cài đặt',
    tabGradeSync: 'Đồng bộ Điểm',
    tabStudents: 'Học sinh',
    announcementsTitle: 'Bảng tin & Thông báo lớp học',
    postAnnouncement: 'Thông báo nội dung nào đó cho lớp học của bạn',
    announcementPlaceholder: 'Chia sẻ thông báo với học sinh trong lớp...',
    postBtn: 'Đăng',
    noAnnouncements: 'Chưa có thông báo nào được đăng trên bảng tin.',
    meetLink: 'Google Meet',
    joinMeet: 'Tham gia Google Meet',
    copyCode: 'Sao chép mã lớp',
    codeCopied: 'Đã sao chép mã lớp vào bộ nhớ tạm!',
    teachersTitle: 'Giáo viên',
    studentsTitle: 'Học sinh',
    coTeachersDesc: 'Đồng giáo viên có thể quản lý bài tập, đăng thông báo và xem sổ điểm.',
    studentsEnrolled: 'học sinh đã tham gia',
    inviteTeachers: 'Mời giáo viên',
    inviteStudents: 'Mời học sinh',
    inviteTeacherDialogTitle: 'Mời đồng giáo viên',
    inviteStudentDialogTitle: 'Mời học sinh',
    inviteTeacherDesc: 'Giáo viên bạn thêm có thể làm mọi việc như bạn, ngoại trừ việc xóa lớp học.',
    inviteStudentDesc: 'Mời học sinh tham gia lớp học qua email hoặc bằng cách chia sẻ đường liên kết mời.',
    teacherEmailPlaceholder: 'Nhập địa chỉ email giáo viên',
    studentEmailPlaceholder: 'Nhập địa chỉ email học sinh',
    inviteLinkCopied: 'Đã sao chép đường liên kết mời vào bộ nhớ tạm!',
    inviteBtn: 'Mời',
    inviting: 'Đang mời...',
    inviteTeacherSuccess: 'Đã gửi lời mời giáo viên thành công!',
    inviteStudentSuccess: 'Đã gửi lời mời học sinh thành công!',
    inviteEmailRequired: 'Vui lòng nhập địa chỉ email hợp lệ.',
    calendarTitle: 'Lịch & Hạn nộp bài tập',
    calendarSubtitle: 'Theo dõi hạn nộp bài tập và các sự kiện của khóa học',
    openGoogleCalendar: 'Mở Google Calendar của lớp',
    upcomingDueDates: 'Hạn nộp sắp tới',
    noUpcomingDueDates: 'Không có bài tập nào có hạn nộp sắp tới.',
    due: 'Hạn nộp',
    driveTitle: 'Thư mục Google Drive của lớp',
    driveSubtitle: 'Quản lý tài liệu học tập, giáo trình và tệp nộp bài của học sinh trên Google Drive',
    openInGoogleDrive: 'Mở thư mục trên Google Drive',
    shareWithTeachersTitle: 'Chia sẻ thư mục lớp cho đồng giáo viên',
    shareWithTeachersDesc: 'Thư mục lớp học được lưu trong Google Drive của bạn. Bạn có thể cấp quyền truy cập để giáo viên nội bộ cùng xem và chỉnh sửa tài liệu giảng dạy.',
    shareWithTeacherBtn: 'Cấp quyền truy cập',
    sharing: 'Đang chia sẻ...',
    sharedSuccess: 'Đã phân quyền thư mục thành công!',
    filesInFolder: 'Tệp tin trong thư mục lớp',
    noDriveFiles: 'Chưa có tệp tin nào trong thư mục lớp học này.',
    fileName: 'Tên tệp',
    fileModified: 'Chỉnh sửa lần cuối',
    fileSize: 'Kích thước',
    viewFile: 'Xem',
    settingsTitle: 'Cài đặt lớp học',
    settingsSubtitle: 'Thông tin chung, mã mời, màu chủ đề và liên kết Google Classroom',
    classDetails: 'Chi tiết lớp học',
    className: 'Tên lớp học',
    classSection: 'Phần / Học phần',
    classRoom: 'Phòng học',
    classDescription: 'Mô tả lớp học',
    inviteCode: 'Mã mời tham gia lớp',
    courseColorTheme: 'Màu sắc chủ đề lớp',
    chooseColorForClass: 'Tùy chỉnh bảng màu đại diện cho khóa học này',
    meetTitle: 'Phòng học Google Meet',
    meetSubtitle: 'Họp trực tuyến và học từ xa qua Google Meet',
    navClasses: 'Lớp học',
    navTemplates: 'Khóa học mẫu',
    navProfile: 'Hồ sơ',
    allClasses: 'Tất cả lớp học',
    createTemplateCourse: 'Tạo khóa học mẫu mới',
    noTemplatesFound: 'Chưa có khóa học mẫu nào trong cơ sở dữ liệu.',
    deployToClassroom: 'Tạo lớp trên Google Classroom',
    teacherProfile: 'Hồ sơ giáo viên',
    authorizedTeacher: 'Giáo viên nội bộ được cấp quyền',
    accountEmail: 'Email Google',
    accountRole: 'Vai trò hệ thống',
    connectedScopes: 'Quyền Google Classroom đã liên kết',
    templateClassesTitle: 'Khóa học mẫu',
    templateClassesSubtitle: 'Các mẫu giáo trình có sẵn chủ đề, bài tập và hoạt động để tạo nhanh lớp học trên Google Classroom.',
    expandAllTopics: 'Mở rộng tất cả',
    collapseAllTopics: 'Thu gọn tất cả',
    deploySuccess: 'Đã tạo lớp và đồng bộ thành công lên Google Classroom!',
    deploying: 'Đang tạo lớp trên Google Classroom...',
    topicFilterLabel: 'Lọc theo chủ đề',
    classDetailsGroup: 'Chi tiết lớp học',
    generalGroup: 'Chung',
    gradingGroup: 'Chấm điểm',
    classLevels: 'Trình độ',
    classSubject: 'Chủ đề môn học',
    roomMeetHint: 'Nếu nhập link Google Meet vào đây, nút phòng học trực tuyến sẽ xuất hiện trên bảng tin.',
    saveClassDetails: 'Lưu chi tiết lớp học',
    savingClassDetails: 'Đang lưu...',
    classDetailsSaved: 'Đã cập nhật thông tin lớp học thành công lên Google Classroom!',
    inviteCodesHeading: 'Mã mời',
    inviteCodeLabel: 'Mã lớp',
    inviteLink: 'Đường liên kết mời',
    copyInviteLink: 'Sao chép đường liên kết',
    linkCopied: 'Đã sao chép đường liên kết mời!',
    streamAndClassworkHeading: 'Bảng tin và Bài tập trên lớp',
    streamPermissionsLabel: 'Quyền đăng bài trên bảng tin',
    streamPermStudentsCanPost: 'Học sinh có thể đăng bài và nhận xét',
    streamPermStudentsCanComment: 'Học sinh chỉ có thể nhận xét',
    streamPermTeachersOnly: 'Chỉ giáo viên mới có thể đăng bài hoặc nhận xét',
    classworkOnStreamLabel: 'Thông báo bài tập trên bảng tin',
    classworkCondensed: 'Hiển thị thông báo thu gọn',
    classworkDetailed: 'Hiển thị tệp đính kèm và thông tin chi tiết',
    classworkHide: 'Ẩn thông báo',
    draftGradeMissingHeading: 'Điểm nháp cho bài tập còn thiếu',
    applyDraftZero: 'Tự động gán điểm nháp là 0 cho bài tập chưa nộp',
    gradeCalculationHeading: 'Tính điểm tổng thể',
    gradeCalcNone: 'Không tính điểm tổng thể',
    gradeCalcTotalPoints: 'Tổng số điểm',
    gradeCalcWeighted: 'Được tính theo trọng số của danh mục',
    showOverallGradeToStudents: 'Hiển thị điểm tổng thể cho học sinh',
    gradeCategoriesHeading: 'Danh mục điểm',
    gradeCategoryName: 'Tên danh mục',
    gradeCategoryWeight: 'Trọng số (%)',
    addGradeCategory: '+ Thêm danh mục điểm',
    saveSettings: 'Lưu cài đặt',
    settingsSaved: 'Đã lưu cài đặt thành công!',
    calendarPrevMonth: 'Tháng trước',
    calendarNextMonth: 'Tháng sau',
    calendarToday: 'Hôm nay',
    noEventsOnDay: 'Không có hạn nộp bài tập nào trong ngày này.',
    eventsOnDay: 'Bài tập đến hạn',
    driveFoldersHeading: 'Thư mục & Tệp tin lớp học',
    openClassFolder: 'Mở thư mục trên Google Drive',
    noDriveItemsFound: 'Chưa có tệp tin hoặc thư mục con nào trong Drive lớp này.',
    allTopics: 'Tất cả chủ đề',
    noTopic: 'Không có chủ đề',
    activitiesCount: 'hoạt động',
    createActivityBtn: 'Tạo',
    assignment: 'Bài tập',
    quizAssignment: 'Bài tập trắc nghiệm',
    question: 'Câu hỏi',
    material: 'Tài liệu',
    reusePost: 'Sử dụng lại bài đăng',
    topic: 'Chủ đề',
    edit: 'Sửa',
    delete: 'Xóa',
    confirmDelete: 'Bạn có chắc chắn muốn xóa mục này trên Google Classroom không?',
    createTitle: 'Tạo hoạt động mới',
    editTitle: 'Chỉnh sửa hoạt động',
    titleLabel: 'Tiêu đề',
    titlePlaceholder: 'Ví dụ: Luyện phát âm Tiếng Việt - Bài 1',
    descLabel: 'Hướng dẫn / Mô tả',
    descPlaceholder: 'Hướng dẫn học sinh các bước thực hiện chi tiết...',
    pointsLabel: 'Thang điểm tối đa',
    topicLabel: 'Chủ đề',
    chooseTopicPlaceholder: 'Không có chủ đề',
    questionTypeLabel: 'Hình thức câu hỏi',
    shortAnswer: 'Trả lời ngắn',
    multipleChoice: 'Trắc nghiệm',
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
    selectWorkToGradeLabel: 'Chọn hoạt động cần đồng bộ điểm',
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
    draftGradeSuffix: '(nháp)',
    noGradeYet: 'Chưa có điểm',
    returnCheckbox: 'Trả bài cho học sinh',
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
    ungraded: 'Không chấm điểm',
    customLevelLabel: 'Trình độ tự nhập',
    customLevelOption: 'Tự nhập...',
    sortActivitiesLabel: 'Thứ tự hiển thị',
    sortChronoAsc: 'Theo thứ tự tạo (Cũ → Mới)',
    sortChronoDesc: 'Mới nhất lên đầu (Mới → Cũ)',
    sortTitleAsc: 'Theo tên (A → Z)',
    sortCustom: 'Thứ tự tuỳ chỉnh',
    moveUp: 'Di chuyển lên',
    moveDown: 'Di chuyển xuống',
    moveTopicUp: 'Di chuyển chủ đề lên',
    moveTopicDown: 'Di chuyển chủ đề xuống',
    menuClasses: 'Lớp học',
    menuTemplates: 'Khóa học mẫu',
    menuFlashcards: 'Sổ tay từ vựng',
    menuPlacementTest: 'BKT trình độ',
    menuQuestionBank: 'Ngân hàng câu hỏi',
    menuProfile: 'Hồ sơ',
    menuSettings: 'Cài đặt',
    menuAdmin: 'Quản trị',
    adminTitle: 'Quản trị hệ thống',
    themeSystem: 'Theo hệ thống',
    themeLight: 'Sáng',
    themeDark: 'Tối',
    themeModeLabel: 'Giao diện',
    unauthorizedAdminTitle: 'Không có quyền truy cập',
    unauthorizedAdminDesc: 'Chỉ giáo viên được cấp quyền mới có thể truy cập trang Quản trị.',
    backToClasses: 'Về trang Lớp học',
    statusFilterLabel: 'Lọc theo trạng thái',
    allStatuses: 'Tất cả trạng thái',
    statusPublished: 'Đã xuất bản',
    statusDraft: 'Bản nháp',
    statusScheduled: 'Đã lên lịch',
    activityStateLabel: 'Trạng thái hoạt động',
    scheduleDateLabel: 'Ngày lên lịch đăng',
    scheduleTimeLabel: 'Giờ lên lịch',
    publishNowAction: 'Giao bài ngay',
    scheduledTimeRequired: 'Vui lòng chọn ngày và giờ lên lịch trong tương lai',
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
