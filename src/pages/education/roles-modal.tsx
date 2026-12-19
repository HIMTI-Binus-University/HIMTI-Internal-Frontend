import "./education-dialog.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Search, ShieldCheck } from "lucide-react";

import { useGetMe } from "@/api/auth/queries";
import {
  useGetEducationRoles,
  useGetResponsiEditorCandidates,
  useGrantEducationRole,
  useRevokeEducationRole,
} from "@/api/education/queries";
import { useGetUsers } from "@/api/rbac/queries";
import { backendMessage, useNotification } from "@/components/notification";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { EducationRoleName, EducationRoleUser } from "@/types/education";

const ROLE_NAMES: EducationRoleName[] = [
  "Responsi Editor",
  "Responsi Publisher",
];

const ROLE_FILTERS: { value: "all" | EducationRoleName; label: string }[] = [
  { value: "all", label: "All Roles" },
  { value: "Responsi Editor", label: "Responsi Editor" },
  { value: "Responsi Publisher", label: "Responsi Publisher" },
];

const PAGE_LIMIT = 10;

type PickerCandidate = {
  id: string;
  name: string;
  email?: string;
  nim?: string | null;
};

export function EducationRolesButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-10 gap-2"
        onClick={() => setOpen(true)}
      >
        <ShieldCheck aria-hidden="true" className="size-4" />
        Responsi Roles
      </Button>
      {open && <EducationRolesModal onClose={() => setOpen(false)} />}
    </>
  );
}

export function EducationRolesModal({ onClose }: { onClose: () => void }) {
  const notify = useNotification();
  const { data: me } = useGetMe();
  const canSearchUsers = Boolean(me?.permissions?.includes("manage_users"));

  const pickerInputRef = useRef<HTMLInputElement>(null);
  const [pickerInput, setPickerInput] = useState("");
  const [pickerSearch, setPickerSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | EducationRoleName>("all");
  const [listSearchInput, setListSearchInput] = useState("");
  const [listSearch, setListSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [localUsers, setLocalUsers] = useState<Record<string, EducationRoleUser>>(
    {},
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setPickerSearch(pickerInput.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [pickerInput]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setListSearch(listSearchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [listSearchInput]);

  const rolesQuery = useGetEducationRoles({
    search: listSearch || undefined,
    role: roleFilter === "all" ? undefined : roleFilter,
    page,
    limit: PAGE_LIMIT,
  });

  const usersQuery = useGetUsers(
    {
      page: 1,
      limit: 20,
      status: "ACTIVE",
      search: pickerSearch || undefined,
    },
    canSearchUsers && pickerSearch.length > 0,
  );
  const candidatesQuery = useGetResponsiEditorCandidates(
    canSearchUsers ? "" : pickerSearch,
  );

  const pickerSource = canSearchUsers ? usersQuery : candidatesQuery;
  const pickerResults: PickerCandidate[] = useMemo(() => {
    if (!pickerSearch) return [];
    const raw = canSearchUsers ? usersQuery.data?.data : candidatesQuery.data;
    return raw ?? [];
  }, [canSearchUsers, candidatesQuery.data, pickerSearch, usersQuery.data]);

  const pickerWaiting =
    pickerInput.trim() !== pickerSearch ||
    (pickerSearch.length > 0 && pickerSource.isFetching);

  const grantMutation = useGrantEducationRole();
  const revokeMutation = useRevokeEducationRole();

  const serverUsers = useMemo(
    () => rolesQuery.data?.data ?? [],
    [rolesQuery.data?.data],
  );

  const mergedAssignedUsers = useMemo(() => {
    const byId = new Map<string, EducationRoleUser>();
    for (const user of serverUsers) {
      byId.set(user.id, localUsers[user.id] ?? user);
    }
    for (const [id, user] of Object.entries(localUsers)) {
      if (!byId.has(id) && user.roles.length > 0) {
        const matchesRole =
          roleFilter === "all" || user.roles.includes(roleFilter);
        const query = listSearch.toLowerCase();
        const matchesSearch =
          !query ||
          user.name.toLowerCase().includes(query) ||
          (user.email?.toLowerCase().includes(query) ?? false) ||
          (user.nim?.toLowerCase().includes(query) ?? false);
        if (matchesRole && matchesSearch) {
          byId.set(id, user);
        }
      }
    }
    return Array.from(byId.values()).filter((user) => {
      if (user.roles.length === 0) return false;
      if (roleFilter !== "all" && !user.roles.includes(roleFilter)) return false;
      return true;
    });
  }, [listSearch, localUsers, roleFilter, serverUsers]);

  const getUserRoles = (userId: string): EducationRoleName[] => {
    if (localUsers[userId]) return localUsers[userId].roles;
    const found = serverUsers.find((user) => user.id === userId);
    return found?.roles ?? [];
  };

  const toggleRole = async (
    user: PickerCandidate,
    roleName: EducationRoleName,
    nextChecked: boolean,
  ) => {
    const key = `${user.id}:${roleName}`;
    if (pendingKey) return;

    setPendingKey(key);
    setActionError("");

    try {
      const result = nextChecked
        ? await grantMutation.mutateAsync({ userId: user.id, roleName })
        : await revokeMutation.mutateAsync({ userId: user.id, roleName });

      const currentRoles = getUserRoles(user.id);
      const nextRoles =
        result?.roles ??
        (nextChecked
          ? Array.from(new Set([...currentRoles, roleName]))
          : currentRoles.filter((role) => role !== roleName));

      setLocalUsers((prev) => ({
        ...prev,
        [user.id]: {
          id: user.id,
          name: user.name,
          email: user.email,
          nim: user.nim,
          roles: nextRoles,
        },
      }));

      notify(
        nextChecked
          ? `Granted ${roleName} to ${user.name}.`
          : `Revoked ${roleName} from ${user.name}.`,
        "success",
      );
    } catch (cause) {
      setActionError(
        backendMessage(
          cause,
          `Failed to ${nextChecked ? "grant" : "revoke"} ${roleName}.`,
        ),
      );
    } finally {
      setPendingKey(null);
    }
  };

  const pagination = rolesQuery.data?.pagination;
  const isBusy = pendingKey !== null;

  return (
    <Dialog open onOpenChange={(open) => !open && !isBusy && onClose()}>
      <DialogContent
        className="education-dialog max-w-2xl"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          pickerInputRef.current?.focus();
        }}
      >
        <DialogHeader className="education-heading">
          <DialogTitle>Responsi Roles</DialogTitle>
          <DialogDescription>
            Assign or revoke Responsi Editor and Responsi Publisher roles. Both
            roles can be stacked on the same user and toggled independently.
          </DialogDescription>
        </DialogHeader>

        <div className="education-body space-y-5">
          <section aria-label="Add user to roles" className="space-y-2">
            <label
              htmlFor="education-role-user-search"
              className="block text-sm font-medium text-foreground"
            >
              {canSearchUsers
                ? "Add user by name or email"
                : "Add user by name"}
            </label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                ref={pickerInputRef}
                id="education-role-user-search"
                className="pl-9"
                placeholder={
                  canSearchUsers
                    ? "Search active users by name or email"
                    : "Enter at least two characters"
                }
                value={pickerInput}
                onChange={(event) => setPickerInput(event.target.value)}
                maxLength={100}
              />
            </div>

            {pickerWaiting && (
              <p role="status" className="text-sm text-muted-foreground">
                Searching...
              </p>
            )}
            {pickerSearch.length > 0 && pickerSource.isError && (
              <p role="alert" className="text-sm text-destructive">
                Search failed. Try again.
              </p>
            )}
            {!pickerWaiting &&
              pickerSearch.length > 0 &&
              !pickerSource.isError &&
              pickerResults.length === 0 && (
                <p role="status" className="text-sm text-muted-foreground">
                  No matching active users found.
                </p>
              )}

            {!pickerWaiting && pickerResults.length > 0 && (
              <ul
                aria-label="User search results"
                className="max-h-56 divide-y rounded-lg border border-border bg-muted/20 overflow-y-auto"
              >
                {pickerResults.map((person) => {
                  const activeRoles = getUserRoles(person.id);
                  return (
                    <li
                      key={person.id}
                      className="flex flex-col gap-2 px-3 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">
                          {person.name}
                        </p>
                        {person.email && (
                          <p className="truncate text-xs text-muted-foreground">
                            {person.email}
                          </p>
                        )}
                      </div>
                      <div className="grid shrink-0 gap-2 min-[400px]:grid-cols-2">
                        {ROLE_NAMES.map((roleName) => {
                          const checked = activeRoles.includes(roleName);
                          const shortLabel =
                            roleName === "Responsi Editor"
                              ? "Editor"
                              : "Publisher";
                          return (
                            <label
                              key={roleName}
                              className="flex items-center gap-2 rounded-md bg-muted/60 px-2.5 py-2 text-xs font-medium text-foreground"
                            >
                              <Switch
                                aria-label={`Assign ${roleName} to ${person.name}`}
                                checked={checked}
                                disabled={isBusy}
                                onCheckedChange={(next) =>
                                  void toggleRole(person, roleName, next)
                                }
                              />
                              <span>{shortLabel}</span>
                            </label>
                          );
                        })}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {actionError && (
            <p role="alert" className="text-sm text-destructive">
              {actionError}
            </p>
          )}

          <section aria-label="Assigned role holders" className="space-y-3 border-t border-border pt-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <h3 className="text-sm font-semibold text-foreground">
                Assigned Users
              </h3>
              <div
                role="group"
                aria-label="Filter by role"
                className="flex flex-wrap gap-1.5"
              >
                {ROLE_FILTERS.map((filter) => {
                  const active = roleFilter === filter.value;
                  return (
                    <Button
                      key={filter.value}
                      type="button"
                      size="sm"
                      variant={active ? "default" : "outline"}
                      aria-pressed={active}
                      onClick={() => {
                        setRoleFilter(filter.value);
                        setPage(1);
                      }}
                    >
                      {filter.label}
                    </Button>
                  );
                })}
              </div>
            </div>

            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                aria-label="Filter assigned users"
                className="pl-9"
                placeholder="Filter assigned users by name or email"
                value={listSearchInput}
                onChange={(event) => setListSearchInput(event.target.value)}
                maxLength={100}
              />
            </div>

            {rolesQuery.isLoading ? (
              <p role="status" className="py-4 text-sm text-muted-foreground">
                Loading role assignments...
              </p>
            ) : rolesQuery.isError ? (
              <div role="alert" className="space-y-2 py-4">
                <p className="text-sm text-destructive">
                  Could not load role assignments.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void rolesQuery.refetch()}
                >
                  Retry
                </Button>
              </div>
            ) : mergedAssignedUsers.length === 0 ? (
              <p
                role="status"
                className="rounded-lg border border-dashed border-border py-6 text-center text-sm text-muted-foreground"
              >
                No users currently hold these roles.
              </p>
            ) : (
              <ul
                aria-label="Assigned users"
                className="divide-y rounded-lg border border-border"
              >
                {mergedAssignedUsers.map((person) => (
                  <li
                    key={person.id}
                    className="flex flex-col gap-3 px-3.5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {person.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {[person.email, person.nim].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <div className="grid shrink-0 gap-2 min-[400px]:grid-cols-2">
                      {ROLE_NAMES.map((roleName) => {
                        const checked = person.roles.includes(roleName);
                        const shortLabel =
                          roleName === "Responsi Editor"
                            ? "Editor"
                            : "Publisher";
                        return (
                          <label
                            key={roleName}
                            className="flex items-center gap-2 rounded-md bg-muted/60 px-2.5 py-2 text-xs font-medium text-foreground"
                          >
                            <Switch
                              aria-label={`${roleName} for ${person.name}`}
                              checked={checked}
                              disabled={isBusy}
                              onCheckedChange={(next) =>
                                void toggleRole(person, roleName, next)
                              }
                            />
                            <span>{shortLabel}</span>
                          </label>
                        );
                      })}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {pagination && pagination.totalPages > 1 && (
              <div className="flex items-center justify-between pt-1 text-xs text-muted-foreground">
                <span>
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={page <= 1}
                    aria-label="Previous page"
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                  >
                    <ChevronLeft aria-hidden="true" className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={page >= pagination.totalPages}
                    aria-label="Next page"
                    onClick={() =>
                      setPage((current) =>
                        Math.min(pagination.totalPages, current + 1),
                      )
                    }
                  >
                    <ChevronRight aria-hidden="true" className="size-4" />
                  </Button>
                </div>
              </div>
            )}
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
