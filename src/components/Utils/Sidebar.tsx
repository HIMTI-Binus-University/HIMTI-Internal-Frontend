import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Tooltip } from "@base-ui/react/tooltip";
import { useGetMe } from "@/api/auth/queries";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useNotification } from "@/components/notification";
import { Skeleton } from "@/components/ui/skeleton";
import { getAccessibleInternalRoutes } from "@/config/routes";
import type { Route } from "@/types/route";
import { authClient } from "@/utils/auth-client";
import { signOut } from "@/utils/sign-out";
import {
  Award,
  BadgeCheck,
  BookOpen,
  CalendarDays,
  Vote,
  ChevronUp,
  CircleUserRound,
  FolderKanban,
  KeyRound,
  Link2,
  LogOut,
  Layers3,
  PanelLeftClose,
  PanelLeftOpen,
  Users,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";

type SidebarProps = {
  id: string;
  isOpen: boolean;
  isCollapsed: boolean;
  isDesktop: boolean;
  onClose: () => void;
  onToggle: () => void;
};

const routeIconMap: Record<string, LucideIcon> = {
  "router-url-shortener": Link2,
  "router-himti-kit": FolderKanban,
  "router-events": CalendarDays,
  "router-event-groups": Layers3,
  "router-elections": Vote,
  "router-education": BookOpen,
  "router-batches": Layers3,
  "router-certificate-generator": Award,
  "router-rbac-permissions": KeyRound,
  "router-rbac-roles": BadgeCheck,
  "router-rbac-users": Users,
};

// Every page mounts its own sidebar, so these carry over from the last one.
let lastNavScroll = 0;
let wasNavFocused = false;

const Sidebar = ({
  id,
  isOpen,
  isCollapsed,
  isDesktop,
  onClose,
  onToggle,
}: SidebarProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { data: session, isPending } = authClient.useSession();
  const { data: meData } = useGetMe(!!session);
  const notify = useNotification();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (isOpen && !isDesktop) closeButtonRef.current?.focus();
  }, [isOpen, isDesktop]);

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;

    nav.scrollTop = lastNavScroll;
    const activeLink = nav.querySelector<HTMLElement>("[aria-current='page']");
    if (activeLink) {
      const view = nav.getBoundingClientRect();
      const link = activeLink.getBoundingClientRect();
      // Leaves part of the next link in view, so the list reads as scrollable.
      const margin = 40;
      if (link.top < view.top + margin) {
        nav.scrollTop -= view.top + margin - link.top;
      } else if (link.bottom > view.bottom - margin) {
        nav.scrollTop += link.bottom - view.bottom + margin;
      }
      if (wasNavFocused) activeLink.focus({ preventScroll: true });
    }

    return () => {
      wasNavFocused = nav.contains(document.activeElement);
    };
  }, []);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    const error = await signOut();
    setIsSigningOut(false);
    if (error) notify(error, "error");
    else navigate("/login");
  };

  const navRoutes = getAccessibleInternalRoutes(
    meData?.permissions ?? [],
    meData?.roles,
  );
  const userName = session?.user?.name || "User";

  const groupedRoutes = navRoutes.reduce<Record<string, Route[]>>(
    (groups, route) => {
      const group = route.group ?? "Other";
      if (!groups[group]) groups[group] = [];
      groups[group].push(route);
      return groups;
    },
    {},
  );

  return (
    <>
      <button
        type="button"
        aria-label="Close navigation"
        aria-hidden="true"
        tabIndex={-1}
        data-open={isOpen}
        onClick={onClose}
        className="sidebar-overlay fixed inset-0 z-30 bg-slate-950/45 lg:hidden"
      />

      <aside
        id={id}
        aria-label="HIMTI Internal Tools sidebar"
        {...(isOpen && !isDesktop
          ? { role: "dialog", "aria-modal": true }
          : {})}
        data-open={isOpen}
        className="dashboard-sidebar fixed left-0 top-0 z-40 h-[100dvh] shrink-0 bg-brand-primary-1 font-sans text-white"
        onKeyDown={(event) => {
          if (
            event.key === "Escape" &&
            !event.defaultPrevented &&
            isOpen &&
            !isDesktop
          ) {
            onClose();
          }
        }}
      >
        <Tooltip.Provider delay={200}>
          <div className="flex h-full flex-col overflow-hidden">
            <div className="sidebar-header flex shrink-0 items-center justify-between">
              <div className="sidebar-brand flex min-w-0 items-center gap-3 overflow-hidden">
                <img
                  data-himti-brand-target
                  src="/logo-himti.png"
                  alt=""
                  width={36}
                  height={42}
                  className="h-[42px] w-9 shrink-0 object-contain brightness-0 invert"
                />
                <div className="sidebar-label flex flex-col">
                  <span className="text-base font-bold leading-5">
                    HIMTI BINUS
                  </span>
                  <span className="text-sm font-medium leading-5 text-white/70">
                    Internal Tools
                  </span>
                </div>
              </div>
              <SidebarTooltip
                label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                disabled={!isDesktop}
              >
                <Tooltip.Trigger
                  aria-label={
                    isCollapsed ? "Expand sidebar" : "Collapse sidebar"
                  }
                  aria-expanded={!isCollapsed}
                  aria-controls={id}
                  onClick={onToggle}
                  className={`sidebar-toggle group inline-flex size-11 items-center justify-center rounded-lg max-lg:hidden ${idleRowClass}`}
                >
                  {isCollapsed ? (
                    <PanelLeftOpen {...rowIconProps} />
                  ) : (
                    <PanelLeftClose {...rowIconProps} />
                  )}
                </Tooltip.Trigger>
              </SidebarTooltip>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80 lg:hidden"
                aria-label="Close navigation"
              >
                <X aria-hidden="true" size={20} strokeWidth={1.75} />
              </button>
            </div>

            <nav
              ref={navRef}
              className="sidebar-nav min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain"
              aria-label="Primary navigation"
              onScroll={(event) => {
                lastNavScroll = event.currentTarget.scrollTop;
              }}
            >
              <div className="sidebar-nav-list flex flex-col">
                {Object.entries(groupedRoutes).map(([group, routes]) => (
                  <div
                    key={group}
                    role="group"
                    aria-label={group}
                    className="sidebar-nav-group flex flex-col"
                  >
                    <div className="sidebar-group-heading mb-1 overflow-hidden px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-white/55">
                      <p className="sidebar-label">{group}</p>
                    </div>
                    {routes.map((route) => {
                      const Icon = routeIconMap[route.key];
                      return (
                        <MenuItem
                          key={route.key}
                          icon={Icon}
                          label={route.title}
                          path={route.path}
                          active={
                            location.pathname === route.path ||
                            location.pathname.startsWith(`${route.path}/`)
                          }
                          onClick={onClose}
                          showTooltip={isDesktop && isCollapsed}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </nav>

            <div className="sidebar-footer flex shrink-0 flex-col border-t border-white/20">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label={
                      isSigningOut ? "Signing out" : `Account menu, ${userName}`
                    }
                    className="sidebar-profile flex w-full items-center gap-3 overflow-hidden rounded-xl bg-white py-2.5 text-left text-brand-primary-1 hover:bg-brand-secondary-3 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-brand-primary-2"
                  >
                    <Avatar className="size-9">
                      <AvatarImage
                        src={session?.user?.image ?? undefined}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="object-cover"
                      />
                      <AvatarFallback className="bg-transparent">
                        <CircleUserRound
                          aria-hidden="true"
                          className="size-9 stroke-[1.5]"
                        />
                      </AvatarFallback>
                    </Avatar>

                    <div className="sidebar-label min-w-0 flex-1">
                      {isPending ? (
                        <Skeleton
                          aria-hidden="true"
                          className="h-4 w-24 rounded bg-brand-primary-1/20"
                        />
                      ) : (
                        <p className="truncate text-sm font-semibold leading-5">
                          {isSigningOut ? "Signing out..." : userName}
                        </p>
                      )}
                    </div>

                    <ChevronUp
                      aria-hidden="true"
                      size={16}
                      strokeWidth={1.75}
                      className="sidebar-label shrink-0 text-brand-primary-1/70"
                    />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  side="top"
                  align="start"
                  collisionPadding={8}
                  className="w-[var(--radix-dropdown-menu-trigger-width)] min-w-[232px]"
                >
                  <DropdownMenuLabel className="px-2.5 [overflow-wrap:anywhere]">
                    {userName}
                    <span className="block text-xs font-normal leading-5 text-muted-foreground">
                      {session?.user?.email}
                    </span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-border" />
                  <DropdownMenuItem
                    onClick={handleSignOut}
                    disabled={isSigningOut}
                    className="cursor-pointer gap-3 text-semantic-danger focus:bg-semantic-danger-background focus:text-semantic-danger"
                  >
                    <LogOut aria-hidden="true" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <div className="sidebar-copyright overflow-hidden">
                <p className="sidebar-label px-1 pt-4 text-xs font-normal leading-5 text-white/50">
                  © KOMTIG HIMTI BINUS 2026/2027
                </p>
              </div>
            </div>
          </div>
        </Tooltip.Provider>
      </aside>
    </>
  );
};

const rowClass =
  "sidebar-link group flex min-h-11 items-center gap-3 overflow-hidden rounded-lg py-2.5 text-sm font-medium";
const idleRowClass =
  "text-white/75 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80";
const rowIconProps = {
  "aria-hidden": true,
  size: 18,
  strokeWidth: 1.75,
  className:
    "shrink-0 opacity-75 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 group-aria-[current=page]:opacity-100",
} as const;

interface SidebarTooltipProps {
  label: string;
  disabled: boolean;
  children: ReactNode;
}

const SidebarTooltip = ({ label, disabled, children }: SidebarTooltipProps) => (
  <Tooltip.Root disabled={disabled}>
    {children}
    <Tooltip.Portal>
      <Tooltip.Positioner side="right" sideOffset={22} className="z-50">
        <Tooltip.Popup className="motion-popover origin-[var(--transform-origin)] rounded-md border border-border bg-popover px-2.5 py-1.5 text-xs font-medium text-popover-foreground shadow-md">
          {label}
        </Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
);

interface MenuItemProps {
  icon: LucideIcon;
  label: string;
  path: string;
  active?: boolean;
  onClick?: () => void;
  showTooltip: boolean;
}

const MenuItem = ({
  icon: Icon,
  label,
  path,
  active = false,
  onClick,
  showTooltip,
}: MenuItemProps) => (
  <SidebarTooltip label={label} disabled={!showTooltip}>
    <Tooltip.Trigger
      render={<Link to={path} />}
      aria-label={label}
      aria-current={active ? "page" : undefined}
      onClick={onClick}
      className={`${rowClass} ${
        active
          ? "bg-white font-semibold text-brand-primary-1 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-brand-primary-2"
          : idleRowClass
      }`}
    >
      <Icon {...rowIconProps} />
      <span className="sidebar-label">{label}</span>
    </Tooltip.Trigger>
  </SidebarTooltip>
);

export default Sidebar;
