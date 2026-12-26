import { isAxiosError } from "axios";
import { FileText } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";

import { useGetCourseGroups, useGetResponsi } from "@/api/education/queries";
import { Container, PageLayout } from "@/components/Utils";
import { Button } from "@/components/ui/button";
import type { ResponsiSummary } from "@/types/education";
import { academicYears, currentAcademicYear } from "./academic-years";
import ResponsiWorkspace from "./responsi-workspace";

export default function SummaryEditorPage() {
  const { id = "" } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const isNew = id === "new";
  const { data: courses = [], isLoading: coursesLoading } = useGetCourseGroups();
  const detail = useGetResponsi(isNew ? undefined : id);
  const course = params.get("course");
  const listUrl = course
    ? `/education?tab=summaries&course=${encodeURIComponent(course)}`
    : "/education?tab=summaries";
  const summary: ResponsiSummary | undefined = isNew
    ? {
        id: "draft-new",
        title: "Untitled summary",
        summaryType: params.get("type") === "Study Club" ? "Study Club" : "Responsi",
        course: course || courses[0]?.name || "",
        academicPeriod: currentAcademicYear(),
        examType: "Mid Exam",
        pic: "Unassigned",
        status: "DRAFT",
        lastUpdated: new Date().toISOString(),
      }
    : detail.data;
  const loading = isNew ? coursesLoading : detail.isLoading;
  const notFound = isAxiosError(detail.error) && detail.error.response?.status === 404;
  const courseOptions = [...new Set([
    ...courses.map((group) => group.name),
    ...(summary?.course ? [summary.course] : []),
  ])].sort();
  const periodOptions = academicYears(summary ? [summary.academicPeriod] : []);

  return (
    <PageLayout
      icon={FileText}
      title={isNew ? "Create summary" : "Summary editor"}
      breadcrumbs={["Summaries", isNew ? "Create" : "Editor"]}
      backTo={listUrl}
      fullHeight
    >
      {loading ? (
        <Container><p role="status" className="p-10 text-center text-sm text-muted-foreground">Loading summary editor...</p></Container>
      ) : summary ? (
        <ResponsiWorkspace
          key={summary.id}
          summary={summary}
          initialContent={detail.data?.content}
          initialApproval={detail.data?.approvedById}
          initialCollaborationRevision={detail.data?.collaborationRevision}
          editorIds={detail.data?.editorIds}
          editors={detail.data?.editors}
          initialPreview={!isNew && params.get("preview") === "1"}
          courseOptions={courseOptions}
          periodOptions={periodOptions}
          onClose={() => navigate(listUrl, { replace: true })}
          onSaved={(saved) => {
            if (isNew) {
              const search = course ? `?course=${encodeURIComponent(course)}` : "";
              navigate(`/education/summaries/${encodeURIComponent(saved.id)}${search}`, { replace: true });
            }
          }}
        />
      ) : (
        <Container className="flex flex-wrap items-center justify-center gap-3 p-8">
          <p role="alert" className="w-full text-center text-sm text-destructive">{notFound ? "Summary not found." : "Could not load the summary."}</p>
          {!notFound && (
            <Button variant="outline" onClick={() => void detail.refetch()}>Retry</Button>
          )}
          <Button asChild variant="outline"><Link to={listUrl}>Back to summaries</Link></Button>
        </Container>
      )}
    </PageLayout>
  );
}
