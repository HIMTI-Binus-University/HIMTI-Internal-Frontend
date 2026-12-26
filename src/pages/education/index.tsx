import { BookOpen, CalendarDays, ChevronDown, CirclePlay, FileText } from "lucide-react";
import { useRef } from "react";
import type { KeyboardEvent } from "react";
import type { LucideIcon } from "lucide-react";
import { useSearchParams } from "react-router-dom";

import { useGetMe } from "@/api/auth/queries";
import { Container, PageLayout } from "@/components/Utils";
import type { EducationTabId } from "@/types/education";
import CourseGroupsTab from "./course-groups-tab";
import { EducationAnnouncementButton } from "./announcement-modal";
import { EducationRolesButton } from "./roles-modal";
import ResponsiTab from "./responsi-tab";
import { summaryAccess } from "./permissions";
import VideosTab from "./videos-tab";
import StudyClubsTab from "./study-clubs-tab";

type EducationTab = {
  id: EducationTabId;
  label: string;
  icon: LucideIcon;
  description: string;
};

const EDUCATION_TABS: EducationTab[] = [
  {
    id: "summaries",
    label: "Summaries",
    icon: FileText,
    description: "Create, edit, and manage Responsi and Study Club summaries.",
  },
  {
    id: "schedules",
    label: "Schedules",
    icon: CalendarDays,
    description: "Manage Study Club and Responsi schedules.",
  },
  {
    id: "videos",
    label: "Videos",
    icon: CirclePlay,
    description:
      "Publish Responsi and Study Club recordings and connect them to summaries.",
  },
  {
    id: "course-groups",
    label: "Course Groups",
    icon: BookOpen,
    description:
      "Organize courses and connect their summaries, schedules, and videos.",
  },
];

const DEFAULT_TAB = EDUCATION_TABS[0];
const LEGACY_TABS: Record<string, EducationTabId> = {
  responsi: "summaries",
  "study-clubs": "schedules",
};

const PlaceholderTab = ({ tab }: { tab: EducationTab }) => {
  const Icon = tab.icon;

  return (
    <Container className="flex h-full min-h-[320px] flex-col items-center justify-center px-6 py-10 text-center lg:min-h-0">
      <span className="flex size-12 items-center justify-center rounded-xl bg-semantic-info-background text-primary">
        <Icon aria-hidden="true" className="size-6" />
      </span>
      <h2 className="mt-4 text-lg font-semibold leading-7 tracking-tight text-foreground">
        {tab.label}
      </h2>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">
        {tab.description}
      </p>
    </Container>
  );
};

const EducationPage = () => {
  const { data: me } = useGetMe();
  // Everything except summaries is limited to Education managers.
  const { canManage } = summaryAccess(me?.permissions);
  const tabs = canManage ? EDUCATION_TABS : [DEFAULT_TAB];
  const [searchParams, setSearchParams] = useSearchParams();
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const tabParam = searchParams.get("tab") ?? "";
  const requestedTab = LEGACY_TABS[tabParam] ?? tabParam;
  const activeTab =
    tabs.find((tab) => tab.id === requestedTab) ?? DEFAULT_TAB;

  const selectTab = (tab: EducationTab) => {
    if (tab.id === DEFAULT_TAB.id) {
      setSearchParams({}, { replace: true });
      return;
    }

    setSearchParams({ tab: tab.id }, { replace: true });
  };

  const moveTabFocus = (event: KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = EDUCATION_TABS.findIndex(
      (tab) => tab.id === activeTab.id,
    );
    const lastIndex = EDUCATION_TABS.length - 1;
    const nextIndex =
      event.key === "ArrowRight"
        ? (currentIndex + 1) % EDUCATION_TABS.length
        : event.key === "ArrowLeft"
          ? (currentIndex - 1 + EDUCATION_TABS.length) % EDUCATION_TABS.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? lastIndex
              : null;

    if (nextIndex === null) return;

    event.preventDefault();
    const nextTab = EDUCATION_TABS[nextIndex];
    selectTab(nextTab);
    tabRefs.current[nextTab.id]?.focus();
  };

  return (
    <PageLayout
      icon={BookOpen}
      title="Education"
      breadcrumbs={["Education", activeTab.label]}
    >
      <div className="flex flex-col min-w-0 gap-4">
        <section
          aria-labelledby="education-heading"
          className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
        >
          <div>
            <h2
              id="education-heading"
              className="text-ds-h2 font-bold tracking-tight text-foreground"
            >
              Education
            </h2>
            <p className="mt-1 text-sm leading-5 text-muted-foreground max-sm:hidden">
              {canManage
                ? "Manage summaries, schedules, videos, and course groups."
                : "Write, review, and publish summaries."}
            </p>
          </div>
          {canManage && (
            <div className="flex flex-wrap items-center gap-2 lg:shrink-0 max-sm:[&>button]:flex-1 max-sm:[&>button]:px-2">
              <EducationRolesButton />
              <EducationAnnouncementButton />
            </div>
          )}
        </section>

        {canManage && <>
        <div className="md:hidden">
          <label htmlFor="education-section-select" className="sr-only">
            Education section
          </label>
          <div className="relative">
            <select
              id="education-section-select"
              value={activeTab.id}
              onChange={(event) => {
                const tab = EDUCATION_TABS.find(
                  (item) => item.id === event.target.value,
                );
                if (tab) selectTab(tab);
              }}
              className="h-12 w-full appearance-none rounded-xl border border-border bg-card pl-4 pr-10 text-sm font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {EDUCATION_TABS.map((tab) => (
                <option key={tab.id} value={tab.id}>
                  {tab.label}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Education sections"
          onKeyDown={moveTabFocus}
          className="hidden gap-1 rounded-xl border border-border bg-card p-1 md:grid md:grid-cols-4"
        >
          {EDUCATION_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === activeTab.id;

            return (
              <button
                key={tab.id}
                ref={(element) => {
                  tabRefs.current[tab.id] = element;
                }}
                type="button"
                role="tab"
                id={`education-tab-${tab.id}`}
                aria-selected={isActive}
                aria-controls={`education-panel-${tab.id}`}
                tabIndex={isActive ? 0 : -1}
                onClick={() => selectTab(tab)}
                className={`flex min-h-10 items-center justify-center gap-2 rounded-lg px-2 py-2 text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                  isActive
                    ? "bg-semantic-info-background ring-1 ring-inset ring-primary/20 font-semibold text-primary"
                    : "text-foreground hover:bg-muted/60"
                }`}
              >
                <Icon
                  aria-hidden="true"
                  className="size-[18px] shrink-0 stroke-[1.75]"
                />
                {tab.label}
              </button>
            );
          })}
        </div>
        </>}

        <div
          role={canManage ? "tabpanel" : undefined}
          id={`education-panel-${activeTab.id}`}
          aria-labelledby={canManage ? `education-tab-${activeTab.id}` : undefined}
          className="flex min-h-0 flex-1 flex-col"
        >
          {activeTab.id === "summaries" ? (
            <ResponsiTab />
          ) : activeTab.id === "course-groups" ? (
            <CourseGroupsTab />
          ) : activeTab.id === "schedules" ? (
            <StudyClubsTab />
          ) : activeTab.id === "videos" ? (
            <VideosTab />
          ) : (
            <PlaceholderTab tab={activeTab} />
          )}
        </div>
      </div>
    </PageLayout>
  );
};

export default EducationPage;
