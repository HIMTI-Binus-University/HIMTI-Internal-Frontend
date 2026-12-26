import { useGetMe } from "@/api/auth/queries";
import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Eye,
  FileText,
  Pencil,
  Plus,
  Search,
} from "lucide-react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";

import { useGetCourseGroups, useGetResponsies } from "@/api/education/queries";
import { RESPONSI_STATUS_META } from "@/components/education/responsi-status";
import { ResponsiStatusBadge } from "@/components/education/ResponsiStatusBadge";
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
import type {
  ResponsiStatus,
  SummaryType,
} from "@/types/education";
import { academicYears } from "./academic-years";
import { EducationFilters } from "./education-filters";
import { EducationTable, EducationTableAction } from "./education-table";
import { summaryAccess } from "./permissions";
import { useDebounced } from "./use-debounced";

const ALL = "all";
const PAGE_SIZE = 6;

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const timeFormatter = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Jakarta",
});

const uniqueValues = (values: string[]) =>
  Array.from(new Set(values.filter(Boolean))).sort((left, right) =>
    left.localeCompare(right),
  );

const toSelectItems = (values: string[], allLabel: string) => [
  { value: ALL, label: allLabel },
  ...values.map((value) => ({ value, label: value })),
];

const formatLastUpdated = (value: string) => {
  const date = new Date(value);
  if (isNaN(date.getTime())) {
    return { date: "-", time: "-" };
  }

  return {
    date: dateFormatter.format(date),
    time: `${timeFormatter.format(date).replace(":", ".")} WIB`,
  };
};

const Pagination = ({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) => (
  <nav aria-label="Summaries pagination" className="flex items-center gap-1.5 [&>button]:size-10 lg:[&>button]:size-8">
    <Button
      aria-label="Previous page"
      variant="outline"
      size="icon"
      disabled={page <= 1}
      onClick={() => onPageChange(page - 1)}
    >
      <ChevronLeft aria-hidden="true" />
    </Button>
    {/* At most five page numbers, so they fit on a phone. */}
    {Array.from(
      { length: Math.min(5, totalPages) },
      (_, index) => index + Math.max(1, Math.min(page - 2, totalPages - 4)),
    ).map(
      (pageNumber) => (
        <Button
          key={pageNumber}
          aria-current={pageNumber === page ? "page" : undefined}
          aria-label={`Page ${pageNumber}`}
          variant={pageNumber === page ? "default" : "outline"}
          size="icon"
          onClick={() => onPageChange(pageNumber)}
        >
          {pageNumber}
        </Button>
      ),
    )}
    <Button
      aria-label="Next page"
      variant="outline"
      size="icon"
      disabled={page >= totalPages}
      onClick={() => onPageChange(page + 1)}
    >
      <ChevronRight aria-hidden="true" />
    </Button>
  </nav>
);

const ResponsiTab = () => {
  const { data: me } = useGetMe();
  const { canCreate, canEditAssigned } = summaryAccess(me?.permissions);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { data: dbCourses = [] } = useGetCourseGroups();

  const urlCourse = searchParams.get("course");
  const urlId = searchParams.get("id");
  const urlAction = searchParams.get("action");

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounced(search);
  const [courseFilter, setCourseFilter] = useState(urlCourse || ALL);
  const [periodFilter, setPeriodFilter] = useState(ALL);
  const [examTypeFilter, setExamTypeFilter] = useState(ALL);
  const [statusFilter, setStatusFilter] = useState(ALL);
  const [summaryTypeFilter, setSummaryTypeFilter] = useState<
    SummaryType | typeof ALL
  >(ALL);
  const [page, setPage] = useState(1);

  const queryParams = useMemo(
    () => ({
      search: debouncedSearch.trim() || undefined,
      summaryType: summaryTypeFilter !== ALL ? summaryTypeFilter : undefined,
      course: courseFilter !== ALL ? courseFilter : undefined,
      academicPeriod: periodFilter !== ALL ? periodFilter : undefined,
      examType: examTypeFilter !== ALL ? examTypeFilter : undefined,
      status:
        statusFilter !== ALL ? (statusFilter as ResponsiStatus) : undefined,
      page,
      limit: PAGE_SIZE,
    }),
    [
      debouncedSearch,
      courseFilter,
      periodFilter,
      examTypeFilter,
      statusFilter,
      summaryTypeFilter,
      page,
    ],
  );

  const {
    data: responsiResponse,
    isLoading,
    isError,
    refetch,
  } = useGetResponsies(queryParams);

  const courseOptions = uniqueValues([
    ...dbCourses.map((course) => course.name),
    ...(courseFilter !== ALL ? [courseFilter] : []),
  ]);
  const periodOptions = academicYears([
    ...(responsiResponse?.data ?? []).map((row) => row.academicPeriod),
    ...(periodFilter !== ALL ? [periodFilter] : []),
  ]);

  const courseItems = toSelectItems(courseOptions, "All Courses");
  const summaryTypeItems = toSelectItems(
    ["Responsi", "Study Club"],
    "All Types",
  );
  const periodItems = toSelectItems(periodOptions, "All Periods");
  const examTypeItems = toSelectItems(
    ["Mid Exam", "Final Exam"],
    "All Exam Types",
  );
  const statusItems = toSelectItems(
    ["DRAFT", "UNDER_REVIEW", "PUBLISHED", "ARCHIVED"],
    "All Status",
  ).map((item) => ({
    ...item,
    label:
      item.value === ALL
        ? item.label
        : RESPONSI_STATUS_META[item.value as ResponsiStatus]?.label ||
          item.value,
  }));

  const visibleRows = responsiResponse?.data ?? [];
  const totalResults = responsiResponse?.pagination.total ?? 0;
  const totalPages = Math.max(1, responsiResponse?.pagination.totalPages ?? 1);
  const currentPage = Math.min(page, totalPages);
  const firstRow = totalResults === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const lastRow = Math.min(currentPage * PAGE_SIZE, totalResults);

  useEffect(() => {
    if (responsiResponse && page > totalPages) setPage(totalPages);
  }, [responsiResponse, page, totalPages]);

  const resetFilters = () => {
    setSearch("");
    setCourseFilter(ALL);
    setPeriodFilter(ALL);
    setExamTypeFilter(ALL);
    setStatusFilter(ALL);
    setSummaryTypeFilter(ALL);
    setPage(1);
    if (searchParams.has("course")) {
      const next = new URLSearchParams(searchParams);
      next.delete("course");
      setSearchParams(next, { replace: true });
    }
  };

  const hasFilters = Boolean(search.trim()) ||
    [summaryTypeFilter, courseFilter, periodFilter, examTypeFilter, statusFilter]
      .some((value) => value !== ALL);

  const editorUrl = (id: string, preview = false) => {
    const params = new URLSearchParams();
    if (courseFilter !== ALL) params.set("course", courseFilter);
    if (id === "new" && summaryTypeFilter !== ALL) params.set("type", summaryTypeFilter);
    if (preview) params.set("preview", "1");
    return `/education/summaries/${encodeURIComponent(id)}${params.size ? `?${params}` : ""}`;
  };

  if (urlId || urlAction === "create")
    return <Navigate to={editorUrl(urlId || "new")} replace />;

  return (
    <Container className="flex min-h-0 min-w-0 flex-1 flex-col gap-y-4 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-ds-h4 font-semibold tracking-tight text-foreground">
            Summaries
          </h2>
          <p className="mt-1 text-sm leading-5 text-muted-foreground max-sm:hidden">
            Create, edit, and manage Responsi and Study Club summaries.
          </p>
        </div>
        {canCreate && (
          <Button size="sm" className="shrink-0 max-lg:h-11" asChild>
            <Link to={editorUrl("new")}><Plus /> Create summary</Link>
          </Button>
        )}
      </div>

      <EducationFilters
        className="sm:grid-cols-3 xl:grid-cols-[repeat(5,minmax(0,1fr))_auto] min-[1600px]:grid-cols-[minmax(0,1fr)_140px_160px_150px_164px_144px_auto]"
        activeCount={
          [summaryTypeFilter, courseFilter, periodFilter, examTypeFilter, statusFilter]
            .filter((value) => value !== ALL).length
        }
        onReset={resetFilters}
        search={
        <div className="relative sm:col-span-full min-[1600px]:col-span-1">
          <label className="sr-only" htmlFor="responsi-search">
            Search summaries
          </label>
          <Search
            aria-hidden="true"
            className="absolute left-3 top-1/2 size-4 -translate-y-1/2 stroke-[1.75] text-muted-foreground"
          />
          <Input
            id="responsi-search"
            type="text"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search summaries..."
            className="h-11 pl-9 lg:h-10"
          />
        </div>
        }
      >
        <Select
          items={summaryTypeItems}
          value={summaryTypeFilter}
          onValueChange={(value) => {
            setSummaryTypeFilter(
              value === "Responsi" || value === "Study Club" ? value : ALL,
            );
            setPage(1);
          }}
        >
          <SelectTrigger
            aria-label="Filter by summary type"
            className="h-11 w-full lg:h-10"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {summaryTypeItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          items={courseItems}
          value={courseFilter}
          onValueChange={(value) => {
            setCourseFilter(value ?? ALL);
            setPage(1);
          }}
        >
          <SelectTrigger aria-label="Filter by course" className="h-11 w-full lg:h-10">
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
          items={periodItems}
          value={periodFilter}
          onValueChange={(value) => {
            setPeriodFilter(value ?? ALL);
            setPage(1);
          }}
        >
          <SelectTrigger
            aria-label="Filter by academic period"
            className="h-11 w-full lg:h-10"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {periodItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          items={examTypeItems}
          value={examTypeFilter}
          onValueChange={(value) => {
            setExamTypeFilter(value ?? ALL);
            setPage(1);
          }}
        >
          <SelectTrigger
            aria-label="Filter by exam type"
            className="h-11 w-full lg:h-10"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {examTypeItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          items={statusItems}
          value={statusFilter}
          onValueChange={(value) => {
            setStatusFilter(value ?? ALL);
            setPage(1);
          }}
        >
          <SelectTrigger aria-label="Filter by status" className="h-11 w-full lg:h-10">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {statusItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

      </EducationFilters>
      <EducationTable
        caption="Responsi and Study Club summaries"
        columns={["Title", "Course", "Period", "PIC", "Status", "Actions"]}
        minWidth="min-w-[860px]"
        dense
        state={
          isLoading ? (
            <p role="status">Loading summaries...</p>
          ) : isError ? (
            <>
              <p role="alert">Could not load summaries.</p>
              <EducationTableAction onClick={() => void refetch()}>Retry</EducationTableAction>
            </>
          ) : !visibleRows.length ? (
            hasFilters ? (
              <>
                <p>No summaries match these filters.</p>
                <EducationTableAction onClick={resetFilters}>Reset filters</EducationTableAction>
              </>
            ) : (
              <p>No summaries yet.</p>
            )
          ) : null
        }
      >
              {!isLoading && !isError && visibleRows.map((row) => {
                  const updatedAt = formatLastUpdated(row.lastUpdated);

                  return (
                    <tr
                      key={row.id}
                       className="cursor-pointer"
                       onClick={() => navigate(editorUrl(row.id))}
                    >
                       <td className="min-w-48">
                        <div className="flex items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-semantic-info-background text-primary">
                            <FileText aria-hidden="true" className="size-4" />
                          </span>
                           <Link
                             to={editorUrl(row.id)}
                              className="flex min-h-11 items-center break-words text-left text-sm font-semibold text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                             onClick={(event) => event.stopPropagation()}
                          >
                            {row.title}
                           </Link>
                        </div>
                      </td>
                       <td className="min-w-28 text-muted-foreground">
                        {row.course}
                      </td>
                       <td className="whitespace-nowrap leading-5 text-muted-foreground">
                        <span className="block">{row.academicPeriod}</span>
                        <span className="block text-xs">{row.examType}</span>
                      </td>
                       <td className="min-w-28 leading-5 text-muted-foreground">
                        <span className="education-table-label">PIC: </span>
                        {row.pic}
                      </td>
                       <td className="whitespace-nowrap">
                        <ResponsiStatusBadge status={row.status} />
                        <span className="mt-1.5 block text-xs leading-5 text-muted-foreground">
                          Updated {updatedAt.date}, {updatedAt.time}
                        </span>
                      </td>
                       <td>
                         <div className="flex items-center gap-2">
                           <EducationTableAction
                             aria-label={`Preview ${row.title}`}
                            onClick={(event) => {
                              event.stopPropagation();
                               navigate(editorUrl(row.id, true));
                            }}
                          >
                             <Eye aria-hidden="true" />
                           </EducationTableAction>
                           <EducationTableAction
                             aria-label={`${canEditAssigned ? "Edit" : "Open"} ${row.title}`}
                            onClick={(event) => {
                              event.stopPropagation();
                               navigate(editorUrl(row.id));
                            }}
                          >
                             {canEditAssigned ? <Pencil aria-hidden="true" /> : <ClipboardCheck aria-hidden="true" />}
                           </EducationTableAction>
                        </div>
                      </td>
                    </tr>
                  );
                })}
      </EducationTable>

      {totalResults > 0 && <div className="flex flex-none flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          Showing {firstRow}-{lastRow} of {totalResults} results
        </p>
        <Pagination
          page={currentPage}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      </div>}
    </Container>
  );
};

export default ResponsiTab;
