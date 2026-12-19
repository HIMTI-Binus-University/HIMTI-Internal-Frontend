export type EducationTabId =
  "summaries" | "schedules" | "videos" | "course-groups";

export type ResponsiStatus =
  "DRAFT" | "UNDER_REVIEW" | "PUBLISHED" | "ARCHIVED";

export type ResponsiExamType = "Mid Exam" | "Final Exam";
export type SummaryType = "Responsi" | "Study Club";

export type CourseGroupStatus = "ACTIVE" | "INACTIVE";

export type EducationVideoStatus = "DRAFT" | "PUBLISHED";

export interface EducationSession {
  id: string;
  title: string;
  type: "STUDY_CLUB" | "RESPONSI";
  courseId: string;
  course: { id: string; name: string };
  startsAt: string | null;
}

export interface EducationVideo {
  id: string;
  title: string;
  sessionId: string;
  session: EducationSession;
  youtubeUrl: string;
  youtubeVideoId: string;
  status: EducationVideoStatus;
  createdAt: string;
  updatedAt: string;
}

export interface EducationVideoPayload {
  title: string;
  sessionId: string;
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
  status: CourseGroupStatus;
}

export interface CreateCourseGroupPayload {
  name: string;
  code?: string | null;
  description?: string | null;
  semester?: number | null;
}

export interface UpdateCourseGroupPayload {
  name?: string;
  code?: string | null;
  description?: string | null;
  semester?: number | null;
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
