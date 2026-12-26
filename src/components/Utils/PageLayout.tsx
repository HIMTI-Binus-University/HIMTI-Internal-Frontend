import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { ArrowLeft, ChevronRight, Menu } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

import { publicRoutes } from "@/config/routes";
import { gsap, useGSAP } from "@/lib/motion";

import Sidebar from "./Sidebar";
import "./sidebar.css";

const sidebarPreference = "himti-internal.sidebar-collapsed";
const desktopQuery = "(min-width: 1024px)";

const readSidebarPreference = () => {
  try {
    return window.localStorage.getItem(sidebarPreference) === "true";
  } catch {
    return false;
  }
};

interface PageLayoutProps {
  icon: LucideIcon;
  title: string;
  breadcrumbs?: string[];
  backTo?: string;
  actions?: ReactNode;
  children: ReactNode;
  fullHeight?: boolean;
}

const PageLayout = ({
  icon: _Icon,
  title,
  breadcrumbs: customBreadcrumbs,
  backTo,
  actions,
  children,
  fullHeight = false,
}: PageLayoutProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(readSidebarPreference);
  const [isDesktop, setIsDesktop] = useState(
    () => window.matchMedia(desktopQuery).matches,
  );
  const sidebarId = useId();
  const location = useLocation();
  const navigate = useNavigate();
  const breadcrumbs =
    customBreadcrumbs ?? getBreadcrumbs(location.pathname, title);
  const parentPath =
    getBreadcrumbParentPath(location.pathname) ??
    backTo ??
    getSectionPath(location.pathname);

  const layoutRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const mobileToggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const media = window.matchMedia(desktopQuery);
    const handleChange = () => {
      setIsDesktop(media.matches);
      if (media.matches) setSidebarOpen(false);
    };
    handleChange();
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);

  const toggleSidebar = () => {
    const collapsed = !sidebarCollapsed;
    setSidebarCollapsed(collapsed);
    try {
      window.localStorage.setItem(sidebarPreference, String(collapsed));
    } catch {
      // The toggle still works when storage is unavailable.
    }
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
    if (sidebarOpen && !isDesktop) mobileToggleRef.current?.focus();
  };

  useGSAP(
    () => {
      const targets = [headerRef.current, contentRef.current].filter(Boolean);
      const media = gsap.matchMedia();

      media.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          targets,
          { autoAlpha: 0, y: 10 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.5,
            ease: "power3.out",
            stagger: 0.04,
            clearProps: "transform,opacity,visibility",
          },
        );
      });
      media.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(targets, { clearProps: "transform,opacity,visibility" });
      });

      return () => media.revert();
    },
    { scope: layoutRef },
  );
  return (
    <div
      ref={layoutRef}
      data-sidebar-collapsed={sidebarCollapsed}
      className={`dashboard-layout flex w-full min-w-0 max-w-full overflow-x-clip bg-background ${
        fullHeight
          ? "min-h-screen lg:h-[100dvh] lg:overflow-hidden"
          : "min-h-screen"
      }`}
    >
      <Sidebar
        id={sidebarId}
        isOpen={sidebarOpen}
        isCollapsed={sidebarCollapsed}
        isDesktop={isDesktop}
        onClose={closeSidebar}
        onToggle={toggleSidebar}
      />

      <main
        className={`w-full min-w-0 max-w-full flex-1 px-4 py-4 font-sans sm:p-6 ${
          fullHeight ? "lg:flex lg:min-h-0 lg:flex-col" : ""
        }`}
      >
        <header
          ref={headerRef}
          className="relative mb-6 flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card/70 px-3 py-2 text-card-foreground sm:px-4"
        >
          <div className="flex min-w-0 flex-1 basis-60 items-center gap-2">
            <button
              type="button"
              aria-label="Go back"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40"
              disabled={!parentPath}
              onClick={() => parentPath && navigate(parentPath)}
            >
              <ArrowLeft aria-hidden="true" className="h-5 w-5 stroke-[1.75]" />
            </button>

            <button
              ref={mobileToggleRef}
              type="button"
              aria-label="Open navigation"
              aria-controls={sidebarId}
              aria-expanded={sidebarOpen}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu aria-hidden="true" className="h-5 w-5 stroke-[1.75]" />
            </button>

            <img
              data-himti-brand-target
              src="/logo-himti.png"
              width={32}
              height={32}
              alt=""
              className="size-8 shrink-0 object-contain lg:hidden"
            />

            <div className="min-w-0">
              <nav aria-label="Breadcrumb">
                <ol className="flex min-w-0 items-center gap-1 text-sm leading-5 max-sm:flex-col max-sm:items-start max-sm:gap-0">
                  {breadcrumbs.map((crumb, index) => {
                    const isCurrent = index === breadcrumbs.length - 1;
                    // Phones stack the last two levels, so neither is squeezed.
                    const isPhoneHidden = index < breadcrumbs.length - 2;

                    return (
                      <li
                        key={`${crumb}-${index}`}
                        className={`flex min-w-0 max-w-full items-center gap-1 ${
                          isPhoneHidden ? "max-sm:hidden" : ""
                        }`}
                      >
                        {index > 0 && (
                          <ChevronRight
                            aria-hidden="true"
                            className="h-4 w-4 shrink-0 text-muted-foreground/70 stroke-[1.75] max-sm:hidden"
                          />
                        )}
                        {isCurrent ? (
                          <h1 className="min-w-0 text-sm font-semibold text-foreground max-sm:line-clamp-2 max-sm:[overflow-wrap:anywhere] sm:truncate">
                            {crumb}
                          </h1>
                        ) : (
                          <span className="min-w-0 truncate text-muted-foreground max-sm:text-xs">
                            {crumb}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </nav>
            </div>
          </div>

          {actions && <div className="shrink-0">{actions}</div>}
        </header>

        <div
          ref={contentRef}
          className={`flex min-w-0 max-w-full flex-col gap-6 ${
            fullHeight ? "lg:min-h-0 lg:flex-1" : ""
          }`}
        >
          {children}
        </div>
      </main>
    </div>
  );
};

const findSection = (pathname: string) =>
  publicRoutes
    .filter((route) => route.group)
    .sort((a, b) => b.path.length - a.path.length)
    .find(
      (route) =>
        pathname === route.path || pathname.startsWith(`${route.path}/`),
    );

const getSectionPath = (pathname: string) => {
  const section = findSection(pathname);
  return section && pathname !== section.path ? section.path : undefined;
};

const getBreadcrumbs = (pathname: string, title: string) => {
  const matchedRoute = findSection(pathname);

  if (!matchedRoute) return [title];

  const breadcrumbs = [matchedRoute.group, matchedRoute.title].filter(Boolean);
  if (pathname !== matchedRoute.path && title !== matchedRoute.title) {
    breadcrumbs.push(title);
  }

  return breadcrumbs;
};

const getBreadcrumbParentPath = (pathname: string) => {
  const parts = pathname.split("/").filter(Boolean);
  if (parts[0] !== "events" || parts.length < 2) return;

  if (parts[1] === "new" || parts.length === 2) return "/events";
  if (parts[2] === "edit") return `/events/${parts[1]}`;
  if (parts[2] !== "subevents") return "/events";
  if (parts[3] === "new") return `/events/${parts[1]}`;
  if (["forms", "registrations"].includes(parts[4]) && parts.length > 5) {
    return `/${parts.slice(0, 5).join("/")}`;
  }

  return `/events/${parts[1]}`;
};

export default PageLayout;
