import { formatCampus } from "./study-clubs";
import { isAxiosError } from "axios";
import { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Eye,
  MapPin,
  Pencil,
  Plus,
  Search,
} from "lucide-react";
import { useSearchParams } from "react-router-dom";

import { useGetCourseGroups } from "@/api/education/queries";
import {
  useCreateStudyClub,
  useGetStudyClubs,
  useUpdateStudyClub,
} from "@/api/study-clubs/queries";
import { Container } from "@/components/Utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import StudyClubPanel from "./study-club-panel";
import { EducationFilters } from "./education-filters";
import { EducationTable, EducationTableAction } from "./education-table";
import {
  formatSessionDate,
  formatSessionTime,
  sessionStatus,
  type StudyClubSession,
  type StudyClubPayload,
} from "./study-clubs";
import { useDebounced } from "./use-debounced";

const PAGE_SIZE = 6;

export default function StudyClubsTab() {
  const [params, setParams] = useSearchParams();
  const {
    data: courses = [],
    isLoading: coursesLoading,
    isError: coursesError,
    refetch: refetchCourses,
  } = useGetCourseGroups();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounced(search);
  const courseFilter = params.get("course") ?? "all";
  const [period, setPeriod] = useState<"upcoming" | "past" | "all">(
    params.get("schedule") === "all" ? "all" : "upcoming",
  );
  const [type, setType] = useState<"all" | StudyClubSession["type"]>("all");
  const [page, setPage] = useState(1);
  const [now, setNow] = useState(Date.now);
  const [panel, setPanel] = useState<{
    session: StudyClubSession | null;
    preview: boolean;
  } | null>(null);
  const [feedback, setFeedback] = useState("");
  const createRef = useRef<HTMLButtonElement>(null);

  const {
    data: response,
    isLoading: sessionsLoading,
    isError: sessionsError,
    error: sessionsLoadError,
    refetch: refetchSessions,
  } = useGetStudyClubs({
    search: debouncedSearch.trim() || undefined,
    course: courseFilter !== "all" ? courseFilter : undefined,
    type: type !== "all" ? type : undefined,
    schedule: period,
    page,
    limit: PAGE_SIZE,
  });
  const createMutation = useCreateStudyClub();
  const updateMutation = useUpdateStudyClub();
  const visible = [...(response?.data ?? [])].sort(
    (left, right) => Date.parse(left.startsAt) - Date.parse(right.startsAt),
  );
  const total = response?.pagination.total ?? 0;
  const totalPages = response?.pagination.totalPages ?? 1;
  const currentPage = Math.min(page, totalPages);
  const hasFilters = Boolean(
    search.trim() ||
    courseFilter !== "all" ||
    type !== "all" ||
    period !== "upcoming",
  );
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (response && page > totalPages) setPage(totalPages);
  }, [response, page, totalPages]);

  const courseOptions = Array.from(
    new Set([
      ...courses.map((course) => course.name),
      ...visible.map((session) => session.course),
      ...(courseFilter !== "all" ? [courseFilter] : []),
    ]),
  ).sort();
  const courseItems = [
    { value: "all", label: "All Courses" },
    ...courseOptions.map((course) => ({ value: course, label: course })),
  ];
  const typeItems = [
    { value: "all", label: "All Session Types" },
    { value: "Study Club", label: "Study Club" },
    { value: "Responsi", label: "Responsi" },
  ];
  const scheduleItems = [
    { value: "upcoming", label: "Upcoming & Ongoing" },
    { value: "past", label: "Past Sessions" },
    { value: "all", label: "All Sessions" },
  ];
  const reset = () => {
    setSearch("");
    setPeriod("upcoming");
    setType("all");
    setPage(1);
    const next = new URLSearchParams(params);
    next.delete("course");
    next.delete("schedule");
    setParams(next, { replace: true });
  };
  const closePanel = () => {
    setPanel(null);
    requestAnimationFrame(() => createRef.current?.focus());
  };
  const save = async (payload: StudyClubPayload) => {
    const session = panel?.session
      ? await updateMutation.mutateAsync({ id: panel.session.id, payload })
      : await createMutation.mutateAsync(payload);
    setNow(Date.now());
    reset();
    setPeriod(sessionStatus(session) === "Past" ? "past" : "upcoming");
    setFeedback("Session saved successfully.");
    closePanel();
  };
  const loading = coursesLoading || sessionsLoading;
  const isError = coursesError || sessionsError;

  if (isAxiosError(sessionsLoadError) && sessionsLoadError.response?.status === 403) {
    return (
      <Container className="p-4 sm:p-5">
        <p role="alert" className="text-sm text-muted-foreground">
          You don’t have permission to access Education schedules.
        </p>
      </Container>
    );
  }

  return (
    <Container className="flex min-h-0 min-w-0 flex-1 flex-col gap-y-4 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-ds-h4 font-semibold tracking-tight text-foreground">
            Schedules
          </h2>
          <p className="mt-1 text-sm leading-5 text-muted-foreground max-sm:hidden">
            Manage Study Club and Responsi schedules.
          </p>
        </div>
        <Button
          ref={createRef}
          size="sm"
          className="h-11 shrink-0 lg:h-9"
          disabled={
            loading ||
            isError ||
            !courses.some((course) => course.status === "ACTIVE")
          }
          onClick={() => {
            setFeedback("");
            setPanel({ session: null, preview: false });
          }}
        >
          <Plus aria-hidden="true" />
          Create session
        </Button>
      </div>
      <p
        role="status"
        className={feedback ? "mt-3 text-sm text-primary" : "sr-only"}
      >
        {feedback}
      </p>
      <EducationFilters
        className="sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)_176px_200px_auto]"
        activeCount={
          [courseFilter !== "all", type !== "all", period !== "upcoming"].filter(Boolean).length
        }
        onReset={reset}
        search={
        <div className="relative sm:col-span-full xl:col-span-1">
          <label className="sr-only" htmlFor="session-search">
            Search sessions
          </label>
          <Search
            aria-hidden="true"
            className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="session-search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            className="h-11 pl-9 lg:h-10"
            placeholder="Search sessions..."
          />
        </div>
        }
      >
        <Select
          items={courseItems}
          value={courseFilter}
          onValueChange={(value) => {
            const next = new URLSearchParams(params);
            if (!value || value === "all") next.delete("course");
            else next.set("course", value);
            setParams(next, { replace: true });
            setPage(1);
          }}
        >
          <SelectTrigger aria-label="Filter by course" className="h-11 lg:h-10">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {courseItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          items={typeItems}
          value={type}
          onValueChange={(value) => {
            setType(
              value === "Study Club" || value === "Responsi" ? value : "all",
            );
            setPage(1);
          }}
        >
          <SelectTrigger
            aria-label="Filter by session type"
            className="h-11 lg:h-10"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {typeItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          items={scheduleItems}
          value={period}
          onValueChange={(value) => {
            setPeriod(value === "past" || value === "all" ? value : "upcoming");
            setPage(1);
          }}
        >
          <SelectTrigger
            aria-label="Filter by schedule"
            className="h-11 lg:h-10"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {scheduleItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </EducationFilters>
      <EducationTable
        caption="Study Club and Responsi sessions. All schedule times are in WIB."
        columns={["Session", "Course", "Schedule (WIB)", "Location", "Status", "Actions"]}
        state={loading ? (
          <p role="status">Loading courses and sessions...</p>
        ) : isError ? (
          <div className="mx-auto max-w-lg">
            <p role="alert" className="text-sm text-destructive">
              Could not load courses or sessions. Check the connection and try
              again.
            </p>
            <Button
              variant="outline"
              className="mt-4 min-h-11"
              onClick={() => {
                void refetchSessions();
                void refetchCourses();
              }}
            >
              Retry
            </Button>
          </div>
        ) : !visible.length ? (
          <div className="flex flex-col items-center">
            <CalendarDays
              aria-hidden="true"
              className="mb-4 size-9 text-primary"
            />
            <h3 className="text-base font-semibold">
              {hasFilters
                ? "No sessions match these filters"
                : "Your next session starts here"}
            </h3>
            <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
              {hasFilters
                ? "Try another course, schedule, or search term."
                : courses.some((course) => course.status === "ACTIVE")
                  ? "Create a Study Club or Responsi session and keep the course, time, and meeting details together."
                  : "Add an active course in Course Groups before scheduling a session."}
            </p>
            {hasFilters && (
              <Button
                variant="outline"
                className="mt-4 min-h-11"
                onClick={reset}
              >
                Reset filters
              </Button>
            )}
          </div>
        ) : null}
      >
              {!loading && !isError && visible.map((session) => {
                const status = sessionStatus(session, now);
                return (
                  <tr key={session.id}>
                    <td className="min-w-64">
                      <div className="flex items-center gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-semantic-info-background text-primary">
                          <CalendarDays aria-hidden="true" className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <button
                            aria-label={session.title}
                            className="min-h-11 break-words text-left text-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            onClick={() => setPanel({ session, preview: true })}
                          >
                            {session.title}
                            <span className="mt-1 block text-xs font-normal text-muted-foreground">
                              {session.type}
                              {session.lecturer ? ` · Tutor: ${session.lecturer}` : ""}
                            </span>
                          </button>
                        </div>
                      </div>
                    </td>
                    <td className="min-w-40 text-muted-foreground">
                      <span className="break-words">{session.course}</span>
                    </td>
                    <td className="whitespace-nowrap tabular-nums">
                      <span className="block">
                        {formatSessionDate(session.startsAt)}
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {formatSessionTime(session.startsAt)} -{" "}
                        {formatSessionTime(session.endsAt)} WIB
                      </span>
                      {formatSessionDate(session.startsAt) !==
                        formatSessionDate(session.endsAt) && (
                        <span className="block text-xs text-muted-foreground">
                          Ends {formatSessionDate(session.endsAt)}
                        </span>
                      )}
                    </td>
                    <td className="min-w-40 text-muted-foreground">
                      <span className="flex items-start gap-1.5">
                        <MapPin
                          aria-hidden="true"
                          className="mt-0.5 size-4 shrink-0"
                        />
                        <span className="break-words">
                          {formatCampus(session.location) || "Online meeting"}
                        </span>
                      </span>
                      {session.capacity && (
                        <span className="mt-1 block text-xs">
                          Capacity: {session.capacity}
                        </span>
                      )}
                    </td>
                    <td>
                      <span
                        className={`inline-flex rounded-md px-2 py-1 text-xs font-medium ${status === "Past" ? "bg-muted text-muted-foreground" : "bg-semantic-info-background text-primary"}`}
                      >
                        {status}
                      </span>
                    </td>
                    <td>
                      <div className="flex gap-2">
                        <EducationTableAction
                          aria-label={`Preview ${session.title}`}
                          onClick={() => setPanel({ session, preview: true })}
                        >
                          <Eye aria-hidden="true" />
                        </EducationTableAction>
                        <EducationTableAction
                          aria-label={`Edit ${session.title}`}
                          onClick={() => setPanel({ session, preview: false })}
                        >
                          <Pencil aria-hidden="true" />
                        </EducationTableAction>
                      </div>
                    </td>
                  </tr>
                );
              })}
      </EducationTable>
      {total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              Showing {(currentPage - 1) * PAGE_SIZE + 1}-
              {Math.min(currentPage * PAGE_SIZE, total)} of {total} sessions
            </p>
          </div>
          <nav
            aria-label="Schedules pagination"
            className="flex items-center gap-2"
          >
            <Button
              variant="outline"
              size="icon"
              className="size-11"
              aria-label="Previous sessions page"
              disabled={currentPage <= 1}
              onClick={() => setPage(currentPage - 1)}
            >
              <ChevronLeft aria-hidden="true" />
            </Button>
            <span className="text-sm tabular-nums">
              {currentPage} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="size-11"
              aria-label="Next sessions page"
              disabled={currentPage >= totalPages}
              onClick={() => setPage(currentPage + 1)}
            >
              <ChevronRight aria-hidden="true" />
            </Button>
          </nav>
        </div>
      )}

      {panel && (
        <StudyClubPanel
          key={`${panel.session?.id ?? "new"}-${panel.preview}`}
          session={panel.session}
          preview={panel.preview}
          courses={courses.filter((course) => course.status === "ACTIVE")}
          initialCourse={
            courses.find((course) => course.name === courseFilter)?.id ?? ""
          }
          onClose={closePanel}
          onEdit={() => setPanel({ ...panel, preview: false })}
          onSave={save}
        />
      )}
    </Container>
  );
}
