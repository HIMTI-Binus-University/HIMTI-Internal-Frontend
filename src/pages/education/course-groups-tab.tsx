import { useMemo, useState, type FormEvent } from "react";
import {
  BookOpen,
  CalendarDays,
  CirclePlay,
  FileText,
  Pencil,
  Plus,
  Search,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";

import {
  useCreateCourseGroup,
  useGetCourseGroups,
  useUpdateCourseGroup,
} from "@/api/education/queries";
import { backendMessage, useNotification } from "@/components/notification";
import { Container } from "@/components/Utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  COURSE_ICON_NAMES,
  type CourseGroup,
  type CourseIconName,
} from "@/types/education";
import { COURSE_ICON_MAP } from "./course-icons";
import { EducationTable, EducationTableAction } from "./education-table";

const DEFAULT_SYLLABUS_SUMMARIES: Record<string, string> = {
  "Algorithm & Programming":
    "Fundamental concepts of algorithm design, flowcharting, pseudocode, and procedural programming in C/C++, covering variables, control structures, functions, pointers, arrays, and file handling.",
  Calculus:
    "Differential and integral calculus, limits, continuity, derivatives, optimization problems, and integration techniques with applications in computational science.",
  "Database Systems":
    "Relational database concepts, entity-relationship modeling, relational algebra, SQL querying and DDL/DML, normalization up to BCNF, indexing, and transaction management.",
  "Computer Architecture":
    "Von Neumann architecture, instruction set architecture (ISA), processor datapath and control unit, memory hierarchy and cache, pipelining, and I/O subsystems.",
  "Operating Systems":
    "Operating system concepts, process and thread management, CPU scheduling, synchronization primitives (mutex, semaphores), deadlock handling, virtual memory, and file systems.",
  "Computer Networks":
    "OSI and TCP/IP network architectures, physical and data link protocols, IP addressing and subnetting, routing protocols, transport protocols (TCP/UDP), and socket programming.",
  "Data Structures":
    "Abstract data types, dynamic memory allocation, linked lists, stacks, queues, trees, binary search trees, heaps, hash tables, and graph representations with complexity analysis.",
  "Program Design Methods":
    "Structured programming methodologies, modular program design, algorithm efficiency, defensive coding, testing, and problem decomposition techniques.",
  "Discrete Mathematics":
    "Set theory, mathematical logic, relations and functions, combinatorics, graph theory, Boolean algebra, and tree structures essential for computing.",
  "Linear Algebra":
    "Systems of linear equations, matrices, determinants, vector spaces, eigenvalues, eigenvectors, and linear transformations applied to computer graphics and data analysis.",
  "Object Oriented Programming":
    "Object-oriented paradigm using Java, encapsulation, inheritance, polymorphism, abstract classes, interfaces, exception handling, design patterns, and GUI programming.",
  "Design and Analysis of Algorithms":
    "Advanced algorithm design paradigms including divide-and-conquer, greedy algorithms, dynamic programming, network flow, and computational complexity (P vs NP).",
  "Software Engineering":
    "Software lifecycle models, Agile/Scrum methodologies, requirements engineering, UML modeling, architectural patterns, software testing, and quality assurance.",
  "Web Programming":
    "Modern web application development covering full-stack architecture, frontend frameworks, RESTful API design, server-side development, authentication, and web security.",
  "Artificial Intelligence":
    "Search algorithms, heuristic search, knowledge representation, expert systems, probabilistic reasoning, introduction to machine learning, and neural networks.",
  "Human and Computer Interaction":
    "User-centered design principles, usability heuristics, user research, wireframing, interactive prototyping, and usability evaluation of digital interfaces.",
};

const CourseGroupsTab = () => {
  const notify = useNotification();
  const {
    data: courses = [],
    isLoading,
    isError,
    refetch,
  } = useGetCourseGroups();

  const createMutation = useCreateCourseGroup();
  const updateMutation = useUpdateCourseGroup();
  const isSaving = createMutation.isPending || updateMutation.isPending;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseGroup | null>(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [semester, setSemester] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState<CourseIconName | null>(null);

  const selectedCourse =
    courses.find((course) => course.id === selectedId) ?? courses[0];
  const courseSummary = selectedCourse
    ? selectedCourse.description ||
      DEFAULT_SYLLABUS_SUMMARIES[selectedCourse.name] ||
      "Overview of topics and core competencies covered in this course from the Binus Computer Science syllabus."
    : "";

  const filteredCourses = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return courses;

    return courses.filter((course) =>
      [course.name, course.code ?? ""].some((value) =>
        value.toLowerCase().includes(keyword),
      ),
    );
  }, [courses, search]);

  const openAddCourse = () => {
    setEditingCourse(null);
    setName("");
    setCode("");
    setSemester("");
    setDescription("");
    setIcon(null);
    setDialogOpen(true);
  };

  const openEditCourse = (course: CourseGroup) => {
    setEditingCourse(course);
    setName(course.name);
    setCode(course.code ?? "");
    setSemester(course.semester?.toString() ?? "");
    setDescription(course.description ?? "");
    setIcon(course.icon ?? null);
    setDialogOpen(true);
  };

  const saveCourse = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName || isSaving) return;

    const courseSemester = semester ? Number(semester) : null;
    if (courseSemester !== null &&
        (!Number.isInteger(courseSemester) || courseSemester < 1 || courseSemester > 2147483647)) {
      notify("Enter a positive whole number for the semester.", "error");
      return;
    }

    try {
      if (editingCourse) {
        await updateMutation.mutateAsync({
          id: editingCourse.id,
          name: trimmedName,
          code: code.trim() || null,
          description: description.trim() || null,
          ...((icon !== null || editingCourse.icon != null) && { icon }),
          ...((semester || editingCourse.semester != null) && { semester: courseSemester }),
        });
        notify("Course updated successfully.", "success");
      } else {
        const created = await createMutation.mutateAsync({
          name: trimmedName,
          code: code.trim() || null,
          description: description.trim() || null,
          ...(icon !== null && { icon }),
          ...(semester && { semester: courseSemester }),
        });
        setSelectedId(created.id);
        notify("Course added successfully.", "success");
      }

      setSearch("");
      setDialogOpen(false);
    } catch (cause) {
      notify(
        backendMessage(cause, "Could not save course. Please try again."),
        "error",
      );
    }
  };

  return (
    <Container className="flex min-h-0 flex-1 flex-col p-4 sm:p-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-ds-h4 font-semibold tracking-tight text-foreground">
          Course Groups
        </h2>
        <p className="text-base text-muted-foreground">
          Academic syllabus courses from Binus CS curriculum and associated
          learning resources.
        </p>
      </div>

      <div className="mt-4 grid min-h-0 min-w-0 flex-1 gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="flex min-h-0 min-w-0 flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            <label className="sr-only" htmlFor="course-group-search">
              Search courses
            </label>
            <div className="relative min-w-40 flex-1">
              <Search
                aria-hidden="true"
                className="absolute left-3 top-1/2 size-4 -translate-y-1/2 stroke-[1.75] text-muted-foreground"
              />
              <Input
                id="course-group-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search courses..."
                className="pl-9"
              />
            </div>
            <Button
              variant="outline"
              onClick={openAddCourse}
            >
              <Plus />
              Add course
            </Button>
          </div>

          <EducationTable
            caption="Course groups"
            minWidth="min-w-[360px]"
            columns={["Course", "Code", "Actions"]}
            state={
              isLoading ? (
                <p role="status">Loading courses...</p>
              ) : isError ? (
                <>
                  <p role="alert">Could not load courses.</p>
                  <EducationTableAction onClick={() => void refetch()}>
                    Retry
                  </EducationTableAction>
                </>
              ) : !filteredCourses.length ? (
                <p>{courses.length ? "No courses match this search." : "No courses yet. Add a course to get started."}</p>
              ) : null
            }
          >
            {!isError && filteredCourses.map((course) => (
              <tr key={course.id} className={course.id === selectedCourse?.id ? "bg-muted/40" : undefined}>
                <td className="min-w-40">
                  <button
                    type="button"
                    className="min-h-11 break-words text-left font-semibold underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-ring"
                    aria-current={course.id === selectedCourse?.id ? "true" : undefined}
                    onClick={() => setSelectedId(course.id)}
                  >
                    {course.name}
                  </button>
                </td>
                <td className="text-muted-foreground">{course.code || "No code"}</td>
                <td>
                  <EducationTableAction onClick={() => openEditCourse(course)} aria-label={`Edit ${course.name}`}>
                    <Pencil aria-hidden="true" />
                  </EducationTableAction>
                </td>
              </tr>
            ))}
          </EducationTable>
        </div>

        <section className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-border">
          {isLoading ? (
            <div className="flex flex-1 items-center justify-center p-6 text-center">
              <p className="text-sm text-muted-foreground">Loading course...</p>
            </div>
          ) : isError ? (
            <div className="flex flex-1 items-center justify-center p-6 text-center">
              <p className="text-sm text-muted-foreground">
                Could not load course groups.
              </p>
            </div>
          ) : selectedCourse ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border p-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-semibold leading-7 tracking-tight text-foreground">
                      {selectedCourse.name}
                    </h3>
                    <span className="rounded-md bg-semantic-info-background px-2 py-0.5 text-xs font-semibold text-primary">
                      {selectedCourse.code || "No code"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Academic Year 2026/2027 · Binus Computer Science Syllabus
                  </p>
                </div>
              </div>

              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
                {/* Brief Summary Section */}
                <section
                  aria-labelledby="course-summary-heading"
                  className="rounded-xl border border-border bg-card p-4"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                    <div className="flex items-center gap-2">
                      <BookOpen
                        aria-hidden="true"
                        className="size-4 text-primary"
                      />
                      <h4
                        id="course-summary-heading"
                        className="text-sm font-semibold text-foreground"
                      >
                        Brief Summary
                      </h4>
                    </div>
                    <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                      Binus CS Syllabus
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-muted-foreground">
                    {courseSummary}
                  </p>
                </section>

                {/* Associated Resources Section */}
                <section
                  aria-labelledby="course-resources-heading"
                  className="space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h4
                      id="course-resources-heading"
                      className="text-sm font-semibold text-foreground"
                    >
                      Associated Resources
                    </h4>
                    <span className="text-xs text-muted-foreground">
                      Managed in dedicated feature tabs
                    </span>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1 2xl:grid-cols-3">
                    {/* Responsi Card */}
                    <div className="flex flex-col justify-between rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Summaries
                          </span>
                          <FileText
                            aria-hidden="true"
                            className="size-4 text-primary"
                          />
                        </div>
                        <p className="mt-3 text-2xl font-bold tracking-tight text-foreground">
                          {selectedCourse.counts?.summaries ?? "Unavailable"}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Summaries available
                        </p>
                      </div>
                      <div className="mt-4 border-t border-border pt-3">
                        <Button
                          variant="default"
                          size="sm"
                          className="w-full justify-center text-xs font-semibold"
                          asChild
                        >
                          <Link
                            to={`/education?tab=summaries&course=${encodeURIComponent(selectedCourse.name)}`}
                          >
                            Open Summaries &rarr;
                          </Link>
                        </Button>
                      </div>
                    </div>

                    {/* Study Clubs Card */}
                    <div className="flex flex-col justify-between rounded-xl border border-border bg-card p-4">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Schedules
                          </span>
                          <CalendarDays
                            aria-hidden="true"
                            className="size-4 text-muted-foreground"
                          />
                        </div>
                        <p className="mt-3 text-2xl font-bold tracking-tight text-foreground">
                          {selectedCourse.counts?.schedules ?? "Unavailable"}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Study Club and Responsi sessions
                        </p>
                      </div>
                      <div className="mt-4 border-t border-border pt-3">
                        <Button
                          variant="default"
                          size="sm"
                          className="w-full justify-center text-xs font-semibold"
                          asChild
                        >
                          <Link
                            to={`/education?tab=schedules&schedule=all&course=${encodeURIComponent(selectedCourse.name)}`}
                          >
                            View Schedules &rarr;
                          </Link>
                        </Button>
                      </div>
                    </div>

                    {/* Videos Card */}
                    <div className="flex flex-col justify-between rounded-xl border border-border bg-card p-4">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Videos
                          </span>
                          <CirclePlay
                            aria-hidden="true"
                            className="size-4 text-muted-foreground"
                          />
                        </div>
                        <p className="mt-3 text-2xl font-bold tracking-tight text-foreground">
                          {selectedCourse.counts?.videos ?? "Unavailable"}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Recorded tutorials
                        </p>
                      </div>
                      <div className="mt-4 border-t border-border pt-3">
                        <Button
                          variant="default"
                          size="sm"
                          className="w-full justify-center text-xs font-semibold"
                          asChild
                        >
                          <Link to={`/education?tab=videos&courseId=${encodeURIComponent(selectedCourse.id)}`}>
                            View Videos &rarr;
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-6 text-center">
              <p className="text-sm text-muted-foreground">
                Add a course to start connecting resources.
              </p>
            </div>
          )}
        </section>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingCourse ? "Edit course" : "Add course"}
            </DialogTitle>
            <DialogDescription>
              {editingCourse
                ? "Update the course name, syllabus code, or brief summary."
                : "Add a course group to organize summaries, schedules, and videos."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={saveCourse} className="space-y-4">
            <div>
              <Label htmlFor="course-name" className="mb-1.5">
                Course name
              </Label>
              <Input
                id="course-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Algorithm & Programming"
                required
              />
            </div>

            <div>
              <Label htmlFor="course-code" className="mb-1.5">
                Course code
              </Label>
              <Input
                id="course-code"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                placeholder="e.g. COMP6047001"
              />
            </div>

            <div>
              <Label htmlFor="course-semester" className="mb-1.5">
                Curriculum semester
              </Label>
              <Input
                id="course-semester"
                type="number"
                min={1}
                max={2147483647}
                step={1}
                value={semester}
                onChange={(event) => setSemester(event.target.value)}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                A course code and semester are required for the public site.
              </p>
            </div>

            <div>
              <Label htmlFor="course-description" className="mb-1.5">
                Brief summary / Syllabus overview
              </Label>
              <textarea
                id="course-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Overview of topics and concepts covered in this course..."
                className="flex min-h-[100px] w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:bg-muted"
              />
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-foreground">
                Course icon
              </legend>
              <p className="text-xs text-muted-foreground">
                Choose Auto to detect an icon from the course name, or pick one
                of the 30 supported icons.
              </p>
              <div
                role="group"
                aria-label="Course icon picker"
                className="grid max-h-52 grid-cols-4 gap-2 overflow-y-auto rounded-lg border border-border p-2 sm:grid-cols-6"
              >
                <button
                  type="button"
                  aria-pressed={icon === null}
                  onClick={() => setIcon(null)}
                  className={`flex flex-col items-center justify-center gap-1 rounded-md border p-2 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    icon === null
                      ? "border-primary bg-semantic-info-background font-semibold text-primary"
                      : "border-transparent hover:bg-muted/60"
                  }`}
                >
                  <Sparkles aria-hidden="true" className="size-4" />
                  <span className="truncate">Auto</span>
                </button>
                {COURSE_ICON_NAMES.map((iconName) => {
                  const IconComponent = COURSE_ICON_MAP[iconName];
                  const isSelected = icon === iconName;
                  return (
                    <button
                      key={iconName}
                      type="button"
                      aria-label={iconName}
                      aria-pressed={isSelected}
                      title={iconName}
                      onClick={() => setIcon(iconName)}
                      className={`flex flex-col items-center justify-center gap-1 rounded-md border p-2 text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        isSelected
                          ? "border-primary bg-semantic-info-background font-semibold text-primary"
                          : "border-transparent hover:bg-muted/60"
                      }`}
                    >
                      <IconComponent aria-hidden="true" className="size-4" />
                      <span className="w-full truncate text-center">
                        {iconName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving || !name.trim()}>
                {isSaving
                  ? "Saving..."
                  : editingCourse
                    ? "Save changes"
                    : "Add course"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </Container>
  );
};

export default CourseGroupsTab;
