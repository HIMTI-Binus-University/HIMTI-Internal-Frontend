export type EducationTabId =
  "summaries" | "schedules" | "videos" | "course-groups";

export type ResponsiStatus =
  "DRAFT" | "UNDER_REVIEW" | "PUBLISHED" | "ARCHIVED";

export type ResponsiExamType = "Mid Exam" | "Final Exam";
export type SummaryType = "Responsi" | "Study Club";

export type CourseGroupStatus = "ACTIVE" | "INACTIVE";

export type EducationVideoStatus = "DRAFT" | "PUBLISHED";

export const COURSE_ICON_NAMES = [
  "BookOpen",
  "GraduationCap",
  "Library",
  "Code",
  "CodeXml",
  "Terminal",
  "Braces",
  "Binary",
  "Database",
  "Server",
  "Network",
  "Cloud",
  "Cpu",
  "CircuitBoard",
  "Monitor",
  "Laptop",
  "Smartphone",
  "Globe",
  "Shield",
  "Lock",
  "Brain",
  "Bot",
  "Calculator",
  "Sigma",
  "ChartBar",
  "ChartLine",
  "GitBranch",
  "Workflow",
  "Palette",
  "PenTool",
] as const;

export type CourseIconName = (typeof COURSE_ICON_NAMES)[number];

export interface EducationAnnouncement {
  text: string;
  link: string;
  active: boolean;
}

export type EducationRoleName = "Responsi Editor" | "Responsi Publisher";

export interface EducationRoleDefinition {
  id: string;
  roleName: EducationRoleName;
  status: string;
  permissions: string[];
}

export interface EducationRoleUser {
  id: string;
  name: string;
  email?: string;
  nim?: string | null;
  roles: EducationRoleName[];
}

export interface EducationRolesQueryParams {
  search?: string;
  role?: EducationRoleName;
  page?: number;
  limit?: number;
}

export interface EducationRolesListResponse {
  roles: EducationRoleDefinition[];
  data: EducationRoleUser[];
  pagination: ResponsiPagination;
}

export interface EducationRoleMutationResponse {
  data: {
    userId: string;
    roles: EducationRoleName[];
  };
}

export interface EducationSession {
  id: string;
  title: string;
  type: "STUDY_CLUB" | "RESPONSI";
  courseId: string;
  course: { id: string; name: string };
  lecturer?: string | null;
  startsAt: string | null;
}

export interface EducationVideo {
  id: string;
  title: string;
  sessionId: string | null;
  session: EducationSession | null;
  courseId?: string | null;
  course?: { id: string; name: string } | null;
  tutor?: string | null;
  youtubeUrl: string;
  youtubeVideoId: string;
  status: EducationVideoStatus;
  createdAt: string;
  updatedAt: string;
}

export interface EducationVideoPayload {
  title: string;
  sessionId?: string | null;
  courseId?: string | null;
  tutor?: string | null;
  youtubeUrl: string;
}

export interface EducationVideoListResponse {
  data: EducationVideo[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface EducationVideoQueryParams {
  search?: string;
  courseId?: string;
  status?: EducationVideoStatus;
  page?: number;
  limit?: number;
}

export interface CourseGroup {
  id: string;
  name: string;
  code: string | null;
  description?: string | null;
  semester?: number | null;
  icon?: CourseIconName | null;
  status: CourseGroupStatus;
}

export interface CreateCourseGroupPayload {
  name: string;
  code?: string | null;
  description?: string | null;
  semester?: number | null;
  icon?: CourseIconName | null;
}

export interface UpdateCourseGroupPayload {
  name?: string;
  code?: string | null;
  description?: string | null;
  semester?: number | null;
  icon?: CourseIconName | null;
  status?: CourseGroupStatus;
}

export interface CourseGroupListResponse {
  data: (CourseGroup & {
    counts: { summaries: number; schedules: number; videos: number };
  })[];
}

export interface ResponsiSummary {
  summaryType?: SummaryType;
  id: string;
  title: string;
  course: string;
  courseId?: string;
  academicPeriod: string;
  examType: ResponsiExamType;
  pic: string;
  status: ResponsiStatus;
  lastUpdated: string;
  createdAt?: string;
}

export type ResponsiEditorCandidate = { id: string; name: string; email?: string };

export interface ResponsiDetail extends ResponsiSummary {
  approvedById?: string | null;
  collaborationRevision?: number;
  editorIds?: string[];
  editors?: ResponsiEditorCandidate[];
  content: string;
  semester?: number | null;
}

export interface ResponsiVersion {
  id: string;
  responsiId: string;
  version: string;
  content: string;
  summary: string | null;
  author: string | null;
  createdBy?: string | null;
  reviewerId?: string | null;
  editorIds?: string[];
  reviewerName?: string | null;
  editorNames?: string[];
  createdAt: string;
}

export interface ResponsiPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ResponsiListResponse {
  data: ResponsiSummary[];
  pagination: ResponsiPagination;
}

export interface ResponsiDetailResponse {
  data: ResponsiDetail;
}

export interface ResponsiVersionsResponse {
  data: ResponsiVersion[];
}

export interface ResponsiQueryParams {
  summaryType?: SummaryType;
  search?: string;
  course?: string;
  academicPeriod?: string;
  examType?: string;
  status?: ResponsiStatus;
  page?: number;
  limit?: number;
}

export interface CreateResponsiPayload {
  summaryType?: SummaryType;
  title: string;
  course: string;
  academicPeriod: string;
  examType: ResponsiExamType;
  pic: string;
  content?: string;
  status?: ResponsiStatus;
}

export interface UpdateResponsiPayload {
  summaryType?: SummaryType;
  title?: string;
  course?: string;
  academicPeriod?: string;
  examType?: ResponsiExamType;
  pic?: string;
  content?: string;
  status?: ResponsiStatus;
}
