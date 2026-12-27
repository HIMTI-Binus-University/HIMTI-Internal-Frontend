import "./education-dialog.css";
import { useMemo, useState, type FormEvent } from "react";
import {
  CalendarDays,
  ChevronRight,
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
import { Container, ContainerHeader } from "@/components/Utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DialogPresence } from "@/components/ui/presence";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  COURSE_ICON_NAMES,
  type CourseGroup,
  type CourseGroupListResponse,
  type CourseIconName,
} from "@/types/education";
import { currentAcademicYear } from "./academic-years";
import { COURSE_ICON_MAP, courseIconLabel } from "./course-icons";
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

const CourseDetails = ({
  course,
  onEdit,
}: {
  course: CourseGroupListResponse["data"][number];
  onEdit: () => void;
}) => (
  <DialogContent className="education-dialog max-w-lg">
    <DialogHeader className="education-heading">
      <DialogTitle className="pr-0">{course.name}</DialogTitle>
      <DialogDescription>
        {course.code || "No code"} · Academic Year {currentAcademicYear()}
      </DialogDescription>
    </DialogHeader>

    <div className="education-body space-y-5">
      <section aria-labelledby="course-summary-heading">
        <h3
          id="course-summary-heading"
          className="text-sm font-semibold text-foreground"
        >
          Brief Summary
        </h3>
        <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
          {course.description ||
            DEFAULT_SYLLABUS_SUMMARIES[course.name] ||
            "Overview of topics and core competencies covered in this course from the Binus Computer Science syllabus."}
        </p>
      </section>

      <section aria-labelledby="course-resources-heading">
        <h3
          id="course-resources-heading"
          className="text-sm font-semibold text-foreground"
        >
          Associated Resources
        </h3>
        <div className="mt-2 divide-y divide-border overflow-hidden rounded-lg border border-border">
          {([
            ["summaries", "Open Summaries", FileText, `summaries&course=${encodeURIComponent(course.name)}`],
            ["schedules", "View Schedules", CalendarDays, `schedules&schedule=all&course=${encodeURIComponent(course.name)}`],
            ["videos", "View Videos", CirclePlay, `videos&courseId=${encodeURIComponent(course.id)}`],
          ] as const).map(([key, label, Icon, query]) => (
            <Link
              key={key}
              to={`/education?tab=${query}`}
              className="flex min-h-12 items-center gap-3 px-3 text-sm font-medium transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <Icon aria-hidden="true" className="size-4 text-primary" />
              <span className="flex-1">{label}</span>
              <span className="text-xs tabular-nums text-muted-foreground">
                {course.counts?.[key] ?? "Unavailable"}
              </span>
              <ChevronRight aria-hidden="true" className="size-4 text-muted-foreground" />
            </Link>
          ))}
        </div>
      </section>

      <div className="education-actions">
        <DialogClose asChild>
          <Button variant="outline">Close</Button>
        </DialogClose>
        <Button variant="edit" onClick={onEdit}>
          <Pencil />
          Edit course
        </Button>
      </div>
    </div>
  </DialogContent>
);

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

  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseGroup | null>(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState<CourseIconName | null>(null);

  const detailsCourse = courses.find((course) => course.id === detailsId);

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
    setDescription("");
    setIcon(null);
    setDialogOpen(true);
  };

  const openEditCourse = (course: CourseGroup) => {
    setEditingCourse(course);
    setName(course.name);
    setCode(course.code ?? "");
    setDescription(course.description ?? "");
    setIcon(course.icon ?? null);
    setDialogOpen(true);
  };

  const saveCourse = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName || isSaving) return;

    try {
      if (editingCourse) {
        await updateMutation.mutateAsync({
          id: editingCourse.id,
          name: trimmedName,
          code: code.trim() || null,
          description: description.trim() || null,
          ...((icon !== null || editingCourse.icon != null) && { icon }),
        });
        notify("Course updated successfully.", "success");
      } else {
        await createMutation.mutateAsync({
          name: trimmedName,
          code: code.trim() || null,
          description: description.trim() || null,
          ...(icon !== null && { icon }),
        });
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
    <Container className="flex min-h-0 min-w-0 flex-1 flex-col gap-y-4 p-4 sm:p-5">
      <ContainerHeader
        description="Academic syllabus courses from Binus CS curriculum and associated learning resources."
        actions={
          <Button className="h-11 shrink-0 lg:h-9" size="sm" onClick={openAddCourse}>
            <Plus />
            Add course
          </Button>
        }
      >
        Course Groups
      </ContainerHeader>

      <div className="relative">
        <label className="sr-only" htmlFor="course-group-search">
          Search courses
        </label>
        <Search
          aria-hidden="true"
          className="absolute left-3 top-1/2 size-4 -translate-y-1/2 stroke-[1.75] text-muted-foreground"
        />
        <Input
          id="course-group-search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search courses..."
          className="h-11 pl-9 lg:h-10"
        />
      </div>

      <EducationTable
        caption="Course groups"
        dense
        minWidth=""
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
          <tr
            key={course.id}
            className="cursor-pointer"
            onClick={() => setDetailsId(course.id)}
          >
            <td>
              <button
                type="button"
                aria-haspopup="dialog"
                className="min-h-11 break-words text-left font-semibold underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-ring"
                onClick={(event) => {
                  event.stopPropagation();
                  setDetailsId(course.id);
                }}
              >
                {course.name}
              </button>
            </td>
            <td className="text-muted-foreground">{course.code || "No code"}</td>
            <td>
              <EducationTableAction
                variant="edit"
                onClick={(event) => {
                  event.stopPropagation();
                  openEditCourse(course);
                }}
                aria-label={`Edit ${course.name}`}
              >
                <Pencil aria-hidden="true" />
              </EducationTableAction>
            </td>
          </tr>
        ))}
      </EducationTable>

      <DialogPresence>
        {detailsCourse && (
          <Dialog open onOpenChange={(open) => !open && setDetailsId(null)}>
            <CourseDetails
              course={detailsCourse}
              onEdit={() => {
                setDetailsId(null);
                openEditCourse(detailsCourse);
              }}
            />
          </Dialog>
        )}
      </DialogPresence>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="education-dialog max-w-2xl">
          <DialogHeader className="education-heading">
            <DialogTitle>
              {editingCourse ? "Edit course" : "Add course"}
            </DialogTitle>
            <DialogDescription>
              {editingCourse
                ? "Update the course name, syllabus code, or brief summary."
                : "Add a course group to organize summaries, schedules, and videos."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={saveCourse} className="education-body space-y-4">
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
              <p className="mt-2 text-xs text-muted-foreground">
                A course needs a name and code to appear on the public site.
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
                className="flex min-h-36 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:bg-muted"
              />
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-foreground">
                Course icon
              </legend>
              <p className="text-xs text-muted-foreground">
                {icon ? `Selected: ${courseIconLabel(icon)}` : "Auto selects an icon from the course name."}
              </p>
              <div
                role="group"
                aria-label="Course icon picker"
                className="grid grid-cols-5 gap-1.5 sm:grid-cols-10"
              >
                <button
                  type="button"
                  aria-pressed={icon === null}
                  onClick={() => setIcon(null)}
                  className={`col-span-full flex h-10 items-center justify-center gap-2 rounded-lg border text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    icon === null
                      ? "border-primary ring-1 ring-inset ring-primary bg-semantic-info-background font-semibold text-primary"
                      : "border-border hover:border-primary/50 hover:bg-muted"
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
                      title={courseIconLabel(iconName)}
                      onClick={() => setIcon(iconName)}
                      className={`flex h-11 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        isSelected
                          ? "border-primary ring-1 ring-inset ring-primary bg-semantic-info-background font-semibold text-primary"
                          : "border-border hover:border-primary/50 hover:bg-muted"
                      }`}
                    >
                      <IconComponent aria-hidden="true" className="size-5" />
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="education-actions">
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
