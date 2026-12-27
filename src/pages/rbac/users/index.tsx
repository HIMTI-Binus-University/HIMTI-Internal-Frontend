import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import {
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Download,
  Search,
  Users,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";

import {
  exportUsers,
  useGetRegistrationOptions,
  useGetUsers,
} from "@/api/rbac/queries";
import {
  Container,
  EmptyState,
  ErrorState,
  FilterMenu,
  PageLayout,
  PaginationFooter,
} from "@/components/Utils";
import "@/components/Utils/card-table.css";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { backendMessage, useNotification } from "@/components/notification";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { withByteOrderMark } from "@/utils/csv-text";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  InstitutionType,
  MemberType,
  RbacUserListItem,
  RbacUserListParams,
  UserStatus,
} from "@/types/rbac";

const PAGE_SIZE = 20;
const SEARCH_DELAY = 350;
const ALL = "all";
const DEFAULT_SORT = "createdAt:desc";
const filterKeys = [
  "status",
  "memberType",
  "institutionType",
  "regionId",
  "verification",
  "completed",
] as const;

const UsersPage = () => {
  const [params, setParams] = useSearchParams();
  const [exporting, setExporting] = useState(false);
  const notify = useNotification();
  const appliedSearch = params.get("search") ?? "";
  const [search, setSearch] = useState(appliedSearch);

  const filters: RbacUserListParams = {
    page: Number(params.get("page")) || 1,
    limit: PAGE_SIZE,
    search: params.get("search") || undefined,
    sort: params.get("sort") || undefined,
    status: (params.get("status") as UserStatus) || undefined,
    memberType: (params.get("memberType") as MemberType) || undefined,
    institutionType:
      (params.get("institutionType") as InstitutionType) || undefined,
    regionId: params.get("regionId") || undefined,
    verification: booleanParam(params.get("verification")),
    completed: booleanParam(params.get("completed")),
  };

  const { data, error, isLoading, isError, isFetching, isPlaceholderData, refetch } =
    useGetUsers(filters, true, { keepPrevious: true });
  const { data: options } = useGetRegistrationOptions();
  const users = data?.data ?? [];
  const meta = data?.meta;
  const activeFilters = [...filterKeys, "sort"].filter((key) =>
    params.has(key),
  ).length;
  const hasFilters =
    !!params.get("search") || filterKeys.some((key) => params.has(key));

  // Follow the address, for example after Back or Clear filters.
  useEffect(() => setSearch(appliedSearch), [appliedSearch]);

  useEffect(() => {
    if (search === appliedSearch) return;
    const timer = window.setTimeout(() => {
      setParams((current) => {
        const next = new URLSearchParams(current);
        if (search) next.set("search", search);
        else next.delete("search");
        next.delete("page");
        return next;
      });
    }, SEARCH_DELAY);
    return () => window.clearTimeout(timer);
  }, [appliedSearch, search, setParams]);

  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value && value !== ALL) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setParams(next);
  };

  const resetFilters = () => {
    const search = params.get("search");
    setParams(search ? { search } : {});
  };

  const clearFilters = () => {
    const next = new URLSearchParams();
    const sort = params.get("sort");
    if (sort) next.set("sort", sort);
    setSearch("");
    setParams(next);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const exportFilters = { ...filters };
      delete exportFilters.page;
      delete exportFilters.limit;
      const response = await exportUsers(exportFilters);
      const disposition = response.headers["content-disposition"];
      const filename = disposition?.match(/filename="?([^";]+)"?/i)?.[1];
      const url = URL.createObjectURL(await withByteOrderMark(response.data));
      const link = document.createElement("a");
      link.href = url;
      link.download = filename || "users.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      notify("Filtered users exported.");
    } catch (exportError) {
      notify(
        backendMessage(exportError, "Users could not be exported. Try again."),
        "error",
      );
    } finally {
      setExporting(false);
    }
  };

  const totalRecords = meta?.totalRecords ?? 0;
  const pageStart = totalRecords ? ((meta?.page ?? 1) - 1) * PAGE_SIZE + 1 : 0;
  const pageEnd = Math.min((meta?.page ?? 1) * PAGE_SIZE, totalRecords);

  return (
    <PageLayout
      icon={Users}
      title="Users"
      description="View and manage workspace members."
       actions={
        <Button size="sm" onClick={handleExport} disabled={exporting}>
          <Download />
          {exporting ? "Exporting..." : "Export CSV"}
        </Button>
      }
    >
       <Container padding="none" className="overflow-hidden">
        <div className="space-y-4 p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <Label className="sr-only" htmlFor="user-search">
                Search
              </Label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted-foreground/70"
              />
              <Input
                id="user-search"
                className="h-11 pl-10 placeholder:text-muted-foreground/55 lg:h-10"
                type="search"
                placeholder="Search by name, email, NIM, or phone"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <FilterMenu
              activeCount={activeFilters}
              onReset={resetFilters}
              className="h-11 lg:h-10"
            >
              <FilterSelect
                id="user-sort"
                label="Sort"
                value={params.get("sort") ?? DEFAULT_SORT}
                onChange={(value) =>
                  updateFilter("sort", value === DEFAULT_SORT ? "" : value)
                }
                options={[
                  { value: DEFAULT_SORT, label: "Newest first" },
                  { value: "createdAt:asc", label: "Oldest first" },
                  { value: "name:asc", label: "Name A-Z" },
                  { value: "name:desc", label: "Name Z-A" },
                ]}
                includeAll={false}
              />
              <FilterSelect
                id="user-status"
                label="Status"
                allLabel="All statuses"
                value={params.get("status") ?? ALL}
                onChange={(value) => updateFilter("status", value)}
                options={enumOptions(["ACTIVE", "INACTIVE", "SUSPENDED"])}
              />
              <FilterSelect
                id="member-type"
                label="Member type"
                allLabel="All member types"
                value={params.get("memberType") ?? ALL}
                onChange={(value) => updateFilter("memberType", value)}
                options={enumOptions(["STUDENT", "LECTURER", "OTHER"])}
              />
              <FilterSelect
                id="institution-type"
                label="Institution"
                allLabel="All institutions"
                value={params.get("institutionType") ?? ALL}
                onChange={(value) => updateFilter("institutionType", value)}
                options={enumOptions(["BINUS", "NON_BINUS"])}
              />
              <FilterSelect
                id="binus-region"
                label="BINUS region"
                allLabel="All BINUS regions"
                value={params.get("regionId") ?? ALL}
                onChange={(value) => updateFilter("regionId", value)}
                options={
                  options?.binusRegions.map((region) => ({
                    value: region.id,
                    label: region.shortName || region.name,
                  })) ?? []
                }
              />
              <FilterSelect
                id="outlook-verification"
                label="Outlook verification"
                allLabel="Verified and unverified"
                value={params.get("verification") ?? ALL}
                onChange={(value) => updateFilter("verification", value)}
                options={[
                  { value: "true", label: "Verified" },
                  { value: "false", label: "Unverified" },
                ]}
              />
              <FilterSelect
                id="registration-status"
                label="Registration"
                allLabel="Completed and incomplete"
                value={params.get("completed") ?? ALL}
                onChange={(value) => updateFilter("completed", value)}
                options={[
                  { value: "true", label: "Completed" },
                  { value: "false", label: "Incomplete" },
                ]}
              />
            </FilterMenu>
          </div>

          <div className="flex min-h-9 items-center justify-between gap-3">
            <p role="status" className="text-sm font-semibold text-foreground">
              {isLoading
                ? "Loading users..."
                : isPlaceholderData
                ? "Updating users..."
                : isError
                ? "Users not loaded"
                : `${totalRecords} ${hasFilters ? "matching " : ""}${totalRecords === 1 ? "user" : "users"}`}
            </p>
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            )}
          </div>
        </div>

        {!isLoading && !isError && users.length > 0 && (
          <div
            className={`card-table card-table-compact transition-opacity ${isPlaceholderData ? "opacity-60" : ""}`}
            style={{ "--card-field-span": 3 } as CSSProperties}
            aria-busy={isPlaceholderData}
          >
            <table className="w-full text-left text-sm">
              <caption className="sr-only">
                Users matching the current search and filters
              </caption>
              <thead className="border-y border-border bg-muted/45 text-xs font-semibold text-muted-foreground">
                <tr>
                  <th scope="col" className="py-3 pl-5 pr-4">User</th>
                  <th scope="col" className="px-4 py-3">Membership</th>
                  <th scope="col" className="px-4 py-3">Account state</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  <th scope="col" className="px-4 py-3">Roles</th>
                  <th scope="col" className="w-14 py-3 pr-4">
                    <span className="sr-only">Details</span>
                  </th>
                </tr>
              </thead>
              <tbody className="card-table-divided">
                {users.map((user) => (
                  <UserRow key={user.id} user={user} />
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div aria-live="polite">
          {isLoading && (
            <p className="p-6 text-sm text-muted-foreground">Loading users...</p>
          )}
          {isError && (
            <ErrorState
              title="Users could not be loaded."
              description={backendMessage(error, "Check your connection.")}
              onRetry={() => void refetch()}
              isRetrying={isFetching}
            />
          )}
          {!isLoading && !isError && !users.length && (
            <div className="p-4">
              <EmptyState
                icon={Users}
                title="No users found"
                description={
                  hasFilters
                    ? "Try adjusting your search or filters."
                    : "Users will appear here after they register."
                }
              />
            </div>
          )}
        </div>

        {meta && meta.totalPages > 1 && (
          <div className="border-t border-border p-4">
            <PaginationFooter
              label={`Showing ${pageStart}-${pageEnd} of ${totalRecords} users`}
              page={meta.page}
              totalPages={meta.totalPages}
              onPageChange={(nextPage) => updateFilter("page", String(nextPage))}
            />
          </div>
        )}
      </Container>
    </PageLayout>
  );
};

const UserRow = ({ user }: { user: RbacUserListItem }) => {
  const verification = getVerification(user);

  return (
    <tr className="relative transition-colors hover:bg-muted/35 focus-within:bg-muted/35">
      <th scope="row" data-cell="title" className="py-3 pl-5 pr-4 font-normal">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar className="h-9 w-9 border border-semantic-info-border">
            {user.image && <AvatarImage src={user.image} alt="" />}
            <AvatarFallback className="bg-semantic-info-background text-xs font-semibold text-semantic-info">
              {initials(user.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="font-semibold text-foreground [overflow-wrap:anywhere]">
              {user.name}
            </p>
            <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">
              {user.email}
            </p>
          </div>
        </div>
      </th>
      <td data-cell="field" data-label="Membership" className="px-4 py-3">
        <p className="text-foreground">
          {user.memberType ? formatEnum(user.memberType) : "Not set"}
        </p>
        <p className="text-xs text-muted-foreground">
          {membershipContext(user)}
        </p>
      </td>
      <td data-cell="field" data-label="Account state" className="px-4 py-3">
        <AccountCheck
          passed={Boolean(user.registrationCompletedAt)}
          label={user.registrationCompletedAt ? "Registered" : "Incomplete"}
        />
        <AccountCheck passed={verification.verified} label={verification.label} />
      </td>
      <td data-cell="field" data-label="Status" className="px-4 py-3">
        <Badge variant={statusVariant(user.status)}>{formatEnum(user.status)}</Badge>
      </td>
      <td data-cell="field" data-label="Roles" className="px-4 py-3">
        {user.roles.length ? (
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="line-clamp-2 min-w-0 max-w-44 [overflow-wrap:anywhere]">
              {user.roles[0].roleName}
            </span>
            {user.roles.length > 1 && (
              <Badge
                variant="neutral"
                title={user.roles.map((role) => role.roleName).join(", ")}
              >
                +{user.roles.length - 1}
              </Badge>
            )}
          </div>
        ) : (
          <span className="text-muted-foreground">No role</span>
        )}
      </td>
      <td data-cell="actions" className="py-3 pr-4 text-right">
        {/* The link covers the row, so the whole row opens the user. */}
        <Link
          to={`/rbac/users/${user.id}`}
          aria-label={`View details for ${user.name}`}
          className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground after:absolute after:inset-0 after:rounded-[inherit] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring"
        >
          <ChevronRight aria-hidden="true" className="size-5 stroke-[1.75]" />
        </Link>
      </td>
    </tr>
  );
};

const AccountCheck = ({ passed, label }: { passed: boolean; label: string }) => {
  const Icon = passed ? CircleCheck : CircleAlert;

  return (
    <p
      className={`flex items-center gap-1.5 whitespace-nowrap text-xs leading-5 ${
        passed ? "text-muted-foreground" : "font-semibold text-semantic-warning"
      }`}
    >
      <Icon
        aria-hidden="true"
        className={`size-3.5 shrink-0 ${passed ? "text-semantic-success" : ""}`}
      />
      {label}
    </p>
  );
};

const FilterSelect = ({
  id,
  label,
  allLabel = "All",
  value,
  options,
  onChange,
  className,
  includeAll = true,
}: {
  id: string;
  label: string;
  allLabel?: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  className?: string;
  includeAll?: boolean;
}) => (
  <div className={className}>
    <Label className="mb-1.5 text-xs" htmlFor={id}>
      {label}
    </Label>
    <Select
      items={[
        ...(includeAll ? [{ value: ALL, label: allLabel }] : []),
        ...options,
      ]}
      value={value}
      onValueChange={(next) => next && onChange(next)}
    >
      <SelectTrigger id={id}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {includeAll && <SelectItem value={ALL}>{allLabel}</SelectItem>}
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  </div>
);

const getVerification = (user: RbacUserListItem) => {
  if (user.institutionType === "BINUS") {
    if (!user.outlookEmail) return { verified: false, label: "Outlook missing" };
    return {
      verified: user.outlookEmailVerified,
      label: user.outlookEmailVerified ? "Outlook verified" : "Outlook unverified",
    };
  }
  return {
    verified: user.emailVerified,
    label: user.emailVerified ? "Email verified" : "Email unverified",
  };
};

const membershipContext = (user: RbacUserListItem) => {
  if (!user.institutionType) return "Institution not set";
  if (user.institutionType === "BINUS") {
    return ["BINUS", user.region?.shortName || user.region?.name]
      .filter(Boolean)
      .join(" · ");
  }
  return user.universityName || "Non-BINUS";
};

const statusVariant = (status: UserStatus) =>
  status === "ACTIVE" ? "success" : status === "SUSPENDED" ? "danger" : "neutral";

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

const booleanParam = (value: string | null) =>
  value === "true" ? true : value === "false" ? false : undefined;

const formatEnum = (value: string) => {
  if (value === "BINUS") return "BINUS";
  if (value === "NON_BINUS") return "Non-BINUS";
  return value
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
};

const enumOptions = (values: readonly string[]) =>
  values.map((value) => ({ value, label: formatEnum(value) }));

export default UsersPage;
