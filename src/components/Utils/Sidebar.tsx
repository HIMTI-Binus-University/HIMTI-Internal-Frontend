import { useEffect, useId, useRef } from "react";
import { Tooltip } from "@base-ui/react/tooltip";
import { useGetMe } from "@/api/auth/queries";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useNotification } from "@/components/notification";
import { Skeleton } from "@/components/ui/skeleton";
import { publicRoutes } from "@/config/routes";
import type { Route } from "@/types/route";
import { authClient } from "@/utils/auth-client";
import { signOut } from "@/utils/sign-out";
import {
  Award,
  BadgeCheck,
  BookOpen,
  CalendarDays,
  Vote,
  ChevronDown,
  ChevronLeft,
  CircleUserRound,
  FolderKanban,
  KeyRound,
  Link2,
  LogOut,
  Layers3,
  Users,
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
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isOpen && !isDesktop) closeButtonRef.current?.focus();
  }, [isOpen, isDesktop]);

  const handleSignOut = async () => {
    const error = await signOut();
    if (error) notify(error, "error");
    else navigate("/login");
  };

  const navRoutes = publicRoutes
    .filter(
      (route) =>
        route.isEnabled &&
        route.isProtected &&
        route.group &&
        route.requiredPermission,
    )
    .filter(
      (route) =>
        !route.requiredPermission ||
        meData?.permissions.includes(route.requiredPermission) ||
        route.alternatePermissions?.some((permission) =>
          meData?.permissions.includes(permission),
        ) ||
        route.allowedRoles?.some((role) => meData?.roles.includes(role)),
    );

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
        data-open={isOpen}
        className="dashboard-sidebar fixed left-0 top-0 z-40 h-[100dvh] shrink-0 bg-brand-primary-1 font-sans text-white lg:sticky"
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
        <button
          type="button"
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!isCollapsed}
          aria-controls={id}
          onClick={onToggle}
          className="absolute left-full top-[43px] z-10 hidden size-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-white text-brand-primary-1 shadow-sm transition-colors hover:bg-muted active:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:inline-flex"
        >
          <span className="sidebar-toggle-chevron">
            <ChevronLeft aria-hidden="true" size={16} strokeWidth={2} />
          </span>
        </button>

        <div className="sidebar-body scrollbar-on-dark flex h-full flex-col justify-between gap-8 overflow-y-auto overflow-x-hidden py-5">
          <div className="flex shrink-0 flex-col gap-8">
            <div className="flex items-center justify-between">
              <div className="sidebar-brand flex min-w-0 items-center gap-3 overflow-hidden">
                <img
                  data-himti-brand-target
                  src="/logo-himti.png"
                  alt=""
                  width={40}
                  height={46}
                  className="h-[46px] w-10 shrink-0 object-contain brightness-0 invert"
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
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80 lg:hidden"
                aria-label="Close sidebar"
              >
                <ChevronLeft aria-hidden="true" size={20} strokeWidth={1.75} />
              </button>
            </div>

            <nav
              className="flex flex-col gap-5"
              aria-label="Primary navigation"
            >
              {Object.entries(groupedRoutes).map(([group, routes]) => (
                <div
                  key={group}
                  role="group"
                  aria-label={group}
                  className="flex flex-col gap-1"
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
            </nav>
          </div>

          <div className="flex shrink-0 flex-col">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Account menu"
                  className="sidebar-profile flex w-full items-center gap-3 overflow-hidden rounded-xl bg-white py-2.5 text-left hover:bg-white/95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                >
                  {session?.user?.image ? (
                    <img
                      src={session.user.image}
                      alt=""
                      className="h-9 w-9 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <CircleUserRound
                      aria-hidden="true"
                      className="h-9 w-9 shrink-0 text-brand-primary-1 stroke-[1.5]"
                    />
                  )}

                  <div className="sidebar-label min-w-0 flex-1">
                    {isPending ? (
                      <div className="flex flex-col gap-1">
                        <Skeleton
                          aria-hidden="true"
                          className="h-3 w-16 rounded bg-brand-primary-1/20"
                        />
                        <Skeleton
                          aria-hidden="true"
                          className="h-4 w-24 rounded bg-brand-primary-1/20"
                        />
                      </div>
                    ) : (
                      <>
                        <p className="whitespace-nowrap text-xs leading-4 text-brand-primary-1/70">
                          Logged in as
                        </p>
                        <p className="truncate text-sm font-semibold leading-5 text-brand-primary-1">
                          {session?.user?.name || "User"}
                        </p>
                      </>
                    )}
                  </div>

                  <ChevronDown
                    aria-hidden="true"
                    size={14}
                    strokeWidth={1.75}
                    className="sidebar-label shrink-0 text-brand-primary-1/60"
                  />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                side="top"
                align="start"
                className="min-w-[220px]"
              >
                <DropdownMenuItem
                  onClick={handleSignOut}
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
      </aside>
    </>
  );
};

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
}: MenuItemProps) => {
  const tooltipId = useId();

  return (
    <Tooltip.Root disabled={!showTooltip}>
      <Tooltip.Trigger
        delay={200}
        render={(props, { open }) => (
          <Link
            {...props}
            to={path}
            aria-describedby={open ? tooltipId : undefined}
          />
        )}
        aria-label={label}
        aria-current={active ? "page" : undefined}
        onClick={onClick}
        className={`sidebar-link group flex min-h-11 items-center gap-3 overflow-hidden rounded-lg py-2.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset ${
          active
            ? "bg-white font-semibold text-brand-primary-1 focus-visible:ring-brand-primary-1"
            : "text-white/75 hover:bg-white/10 hover:text-white focus-visible:ring-white/80"
        }`}
      >
        <Icon
          aria-hidden="true"
          size={18}
          strokeWidth={1.75}
          className={`shrink-0 transition-opacity duration-150 ${
            active
              ? ""
              : "opacity-75 group-hover:opacity-100 group-focus-visible:opacity-100"
          }`}
        />
        <span className="sidebar-label">{label}</span>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner side="right" sideOffset={22} className="z-50">
          <Tooltip.Popup
            id={tooltipId}
            role="tooltip"
            className="rounded-md border border-border bg-popover px-2.5 py-1.5 text-xs font-medium text-popover-foreground shadow-md"
          >
            {label}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
};

export default Sidebar;
