import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { AppWindow, BookOpen, FolderKanban, Palette, UserCheck } from "lucide-react";
import { clearLegacyKitStorage } from "@/api/himti-kit/queries";
import { PageLayout } from "@/components/Utils";
import { gsap, useGSAP } from "@/lib/motion";
import type { HimtiKitAppearanceConfig } from "@/types/himti-kit";
import { AppearanceTab } from "./components/appearance-tab";
import { AttendeesTab } from "./components/attendees-tab";
import { ResourcesTab } from "./components/resources-tab";
import { SoftwareTab } from "./components/software-tab";

const TABS = [
  { id: "resources", label: "Learning Materials", icon: BookOpen },
  { id: "software", label: "Software Directory", icon: AppWindow },
  { id: "attendees", label: "TECHNO Attendees", icon: UserCheck },
  { id: "appearance", label: "Website Appearance", icon: Palette },
] as const;

type TabType = (typeof TABS)[number]["id"];

const KEY_STEPS: Record<string, (index: number) => number> = {
  ArrowRight: (index) => (index + 1) % TABS.length,
  ArrowLeft: (index) => (index - 1 + TABS.length) % TABS.length,
  Home: () => 0,
  End: () => TABS.length - 1,
};

export default function HimtiKitDashboardPage() {
  const [activeTab, setActiveTab] = useState<TabType>("resources");
  // Kept here so unsaved appearance changes survive a look at another tab.
  const [appearanceDraft, setAppearanceDraft] = useState<HimtiKitAppearanceConfig | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(clearLegacyKitStorage, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-tab-content]", {
          autoAlpha: 0,
          y: 8,
          duration: 0.35,
          ease: "power2.out",
        });
      });
      return () => mm.revert();
    },
    { dependencies: [activeTab] }
  );

  const moveTabFocus = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = KEY_STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    const next = step(TABS.findIndex((tab) => tab.id === activeTab));
    setActiveTab(TABS[next].id);
    event.currentTarget.querySelectorAll<HTMLButtonElement>("[role=tab]")[next]?.focus();
  };

  return (
    <PageLayout
      icon={FolderKanban}
      title="HIMTI KIT"
      description="Manage learning materials, software, TECHNO attendees, and the site's look."
    >
      <div ref={containerRef} className="space-y-6">
        {/* Two by two on phones, so every tab is visible */}
        <div
          role="tablist"
          aria-label="HIMTI KIT sections"
          onKeyDown={moveTabFocus}
          className="grid grid-cols-2 border-b border-border sm:flex sm:flex-wrap sm:gap-2 sm:pb-1"
        >
          {TABS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                id={`kit-tab-${id}`}
                aria-selected={isActive}
                aria-controls="kit-tab-panel"
                tabIndex={isActive ? 0 : -1}
                onClick={() => setActiveTab(id)}
                className={`inline-flex min-w-0 items-center gap-2 border-b-2 px-2 py-2.5 text-left text-[13px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-4 sm:text-sm ${
                  isActive
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"
                }`}
              >
                <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div
          data-tab-content
          key={activeTab}
          role="tabpanel"
          id="kit-tab-panel"
          aria-labelledby={`kit-tab-${activeTab}`}
        >
          {activeTab === "resources" && <ResourcesTab />}
          {activeTab === "software" && <SoftwareTab />}
          {activeTab === "attendees" && <AttendeesTab />}
          {activeTab === "appearance" && (
            <AppearanceTab draft={appearanceDraft} onDraftChange={setAppearanceDraft} />
          )}
        </div>
      </div>
    </PageLayout>
  );
}
