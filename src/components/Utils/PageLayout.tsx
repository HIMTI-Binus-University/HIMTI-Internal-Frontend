import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { ArrowLeft, ChevronRight, Menu } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useLocation, useNavigate, useNavigationType } from "react-router-dom";

import { publicRoutes } from "@/config/routes";
import { gsap, useGSAP } from "@/lib/motion";

import PageHeader from "./PageHeader";
import Sidebar from "./Sidebar";
import "./sidebar.css";
import { useDrawerSwipe } from "./useDrawerSwipe";

const sidebarPreference = "himti-internal.sidebar-collapsed";
const desktopQuery = "(min-width: 1024px)";

const readSidebarPreference = () => {
  try {
    return window.localStorage.getItem(sidebarPreference) === "true";
  } catch {
    return false;
  }
};

let hasLeftAPage = false;

interface PageLayoutProps {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  /** Status beside the title. */
  badge?: ReactNode;
  /** An avatar or similar, before the title. */
  leading?: ReactNode;
  breadcrumbs?: string[];
  backTo?: string;
  actions?: ReactNode;
  /** Off when the page places its own PageHeader. */
  heading?: boolean;
  children: ReactNode;
  fullHeight?: boolean;
}

const PageLayout = ({
  icon: _Icon,
  title,
  description,
  badge,
  leading,
  breadcrumbs: customBreadcrumbs,
  backTo,
  actions,
  heading = true,
  children,
  fullHeight = false,
}: PageLayoutProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(readSidebarPreference);
  const [isDesktop, setIsDesktop] = useState(
    () => window.matchMedia(desktopQuery).matches,
  );
  const sidebarId = useId();
  const mainId = useId();
  const isDrawerOpen = sidebarOpen && !isDesktop;
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const breadcrumbs =
    customBreadcrumbs ?? getBreadcrumbs(location.pathname, title);
  const parentPath =
    getBreadcrumbParentPath(location.pathname) ??
    backTo ??
    getSectionPath(location.pathname);
  // Phones name the page that Back leads to, when it is the one in the trail.
  const parentPage = parentPath?.split("?")[0];
  const parentLabel =
    parentPage && findSection(parentPage)?.path === parentPage
      ? breadcrumbs[breadcrumbs.length - 2]
      : undefined;

  const layoutRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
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

  const closeSidebar = () => setSidebarOpen(false);
  useDrawerSwipe({
    layoutRef,
    mainRef,
    enabled: !isDesktop,
    isOpen: sidebarOpen,
    onOpenChange: setSidebarOpen,
  });

  useEffect(() => {
    if (!isDrawerOpen) return;
    const toggle = mobileToggleRef.current;
    const { style } = document.documentElement;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;
    style.overflow = "hidden";
    style.paddingRight = `${scrollbarWidth}px`;
    return () => {
      style.overflow = "";
      style.paddingRight = "";
      toggle?.focus();
    };
  }, [isDrawerOpen]);

  // A new page starts at the top. Back and forward keep the browser's position.
  useLayoutEffect(() => {
    if (navigationType !== "POP") window.scrollTo(0, 0);
    // Only on arrival: query changes on the same page must not scroll.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switching pages removes the focused element, so move focus to the new page
  // unless the sidebar or the page has already placed it.
  useEffect(() => {
    if (hasLeftAPage && document.activeElement === document.body) {
      mainRef.current?.focus({ preventScroll: true });
    }
    return () => {
      hasLeftAPage = true;
    };
  }, []);

  useGSAP(
    () => {
      const media = gsap.matchMedia();

      media.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          contentRef.current,
          { autoAlpha: 0, y: 6 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.2,
            ease: "power3.out",
            clearProps: "transform,opacity,visibility",
          },
        );
      });
      media.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(contentRef.current, { clearProps: "transform,opacity,visibility" });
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
      <a
        href={`#${mainId}`}
        onClick={(event) => {
          event.preventDefault();
          mainRef.current?.focus();
        }}
        className="sr-only rounded-lg bg-card text-sm font-semibold text-primary shadow-md outline-none ring-2 ring-ring max-lg:hidden lg:focus:not-sr-only lg:focus:fixed lg:focus:left-4 lg:focus:top-4 lg:focus:z-50 lg:focus:px-4 lg:focus:py-3"
      >
        Skip to content
      </a>

      <Sidebar
        id={sidebarId}
        isOpen={sidebarOpen}
        isCollapsed={sidebarCollapsed}
        isDesktop={isDesktop}
        onClose={closeSidebar}
        onToggle={toggleSidebar}
      />

      <main
        ref={mainRef}
        id={mainId}
        tabIndex={-1}
        {...(isDrawerOpen ? { inert: "" } : {})}
        className={`w-full min-w-0 max-w-full flex-1 px-4 py-4 font-sans outline-none sm:p-6 ${
          fullHeight ? "lg:flex lg:min-h-0 lg:flex-col" : ""
        }`}
      >
        <div className="page-top flex shrink-0 items-center gap-1 text-card-foreground lg:min-h-14 lg:gap-2 lg:rounded-xl lg:border lg:border-border lg:bg-card lg:px-4 lg:py-2">
          <button
            type="button"
            aria-label="Go back"
            className={`page-back-button h-11 min-w-0 gap-1.5 text-sm font-semibold text-foreground disabled:pointer-events-none disabled:opacity-40 max-lg:disabled:hidden max-sm:pr-3 sm:w-11 sm:text-muted-foreground sm:hover:text-foreground lg:size-10 ${barButtonClass}`}
            disabled={!parentPath}
            onClick={() => parentPath && navigate(parentPath)}
          >
            <ArrowLeft
              aria-hidden="true"
              className="size-5 shrink-0 stroke-[1.75]"
            />
            <span aria-hidden="true" className="truncate sm:hidden">
              {parentLabel ?? "Back"}
            </span>
          </button>

          {!parentPath && (
            <div className="flex min-w-0 items-center gap-2.5 sm:hidden">
              <img
                src="/logo-himti.png"
                alt=""
                width={24}
                height={28}
                className="h-7 w-6 shrink-0 object-contain"
              />
              <span className="truncate text-sm font-semibold">
                HIMTI Internal Tools
              </span>
            </div>
          )}

          <nav aria-label="Breadcrumb" className="min-w-0 max-sm:sr-only">
            <ol className="flex min-w-0 items-center gap-1 text-sm leading-5">
              {breadcrumbs.map((crumb, index) => {
                const isCurrent = index === breadcrumbs.length - 1;

                return (
                  <li
                    key={`${crumb}-${index}`}
                    className="flex min-w-0 max-w-full items-center gap-1"
                  >
                    {index > 0 && (
                      <ChevronRight
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 stroke-[1.75] text-muted-foreground/70"
                      />
                    )}
                    <span
                      aria-current={isCurrent ? "page" : undefined}
                      className={`min-w-0 truncate ${
                        isCurrent
                          ? "font-semibold text-foreground"
                          : "text-muted-foreground"
                      }`}
                    >
                      {crumb}
                    </span>
                  </li>
                );
              })}
            </ol>
          </nav>

          <button
            ref={mobileToggleRef}
            type="button"
            aria-label="Open navigation"
            aria-controls={sidebarId}
            aria-expanded={sidebarOpen}
            className={`page-menu-button ml-auto size-11 text-foreground lg:hidden ${barButtonClass}`}
            onClick={() => setSidebarOpen(true)}
          >
            <Menu aria-hidden="true" className="size-[22px] stroke-[1.75]" />
          </button>
        </div>

        <div
          ref={contentRef}
          className={`flex min-w-0 max-w-full flex-col gap-6 ${
            fullHeight ? "lg:min-h-0 lg:flex-1" : ""
          }`}
        >
          {heading && (
            <PageHeader
              title={title}
              description={description}
              badge={badge}
              leading={leading}
              actions={actions}
            />
          )}
          {children}
        </div>
      </main>
    </div>
  );
};

const barButtonClass =
  "inline-flex shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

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
