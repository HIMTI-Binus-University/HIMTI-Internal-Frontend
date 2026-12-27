import { Crown, Search, Trash2, UserPlus, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import {
  useAddWorkspaceMember,
  useRemoveWorkspaceMember,
  useUpdateWorkspaceMember,
  useWorkspaceMembers,
} from "@/api/link-workspaces/queries";
import { useGetUsers } from "@/api/rbac/queries";
import { Button } from "@/components/ui/button";
import { useNotification } from "@/components/notification";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { LinkWorkspace, WorkspaceRole } from "@/types/link-workspace";
import { usePressOnce, useReturnFocus } from "@/hooks/url-shortener";
import { linkErrorMessage } from "@/utils/url-shortener";
import { ConfirmDialog } from "./confirm-dialog";
import { scrollableDialog } from "./layout-classes";
import { LoadError } from "./load-error";

export function WorkspaceMembers({
  workspace,
  canManage,
  canSearchUsers,
  currentUserId,
}: {
  workspace: LinkWorkspace;
  canManage: boolean;
  canSearchUsers: boolean;
  currentUserId?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [userId, setUserId] = useState("");
  const [role, setRole] = useState<Exclude<WorkspaceRole, "OWNER">>("VIEWER");
  const [ownershipTarget, setOwnershipTarget] = useState<
    (typeof workspace.members)[number] | null
  >(null);
  const [removing, setRemoving] = useState<
    (typeof workspace.members)[number] | null
  >(null);
  const notify = useNotification();
  const members = useWorkspaceMembers(workspace.id, canManage);
  const users = useGetUsers(
    {
      page: 1,
      limit: 20,
      search: debouncedSearch || undefined,
      status: "ACTIVE",
    },
    canManage && canSearchUsers && open,
  );
  const addMember = useAddWorkspaceMember(workspace.id);
  const returnFocus = useReturnFocus();
  const pressOnce = usePressOnce(addMember.isPending);
  const updateMember = useUpdateWorkspaceMember(workspace.id);
  const removeMember = useRemoveWorkspaceMember(workspace.id);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedSearch(search.trim()),
      300,
    );
    return () => window.clearTimeout(timer);
  }, [search]);

  const existingUserIds = useMemo(
    () =>
      new Set(
        (members.data ?? workspace.members).map((member) => member.userId),
      ),
    [members.data, workspace.members],
  );
  const candidates =
    users.data?.data.filter((user) => !existingUserIds.has(user.id)) ?? [];
  const displayedMembers = members.data ?? workspace.members;
  const currentOwner = displayedMembers.find(
    (member) => member.role === "OWNER",
  );

  const openAdd = () => {
    addMember.reset();
    setSearch("");
    setUserId("");
    setRole("VIEWER");
    setOpen(true);
  };

  const submit = () => {
    addMember.mutate(
      { userId, role },
      {
        onSuccess: () => {
          setOpen(false);
          notify("Member added.");
        },
      },
    );
  };

  return (
    <section className="min-w-0 max-w-full rounded-xl border border-border bg-card p-5 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold leading-7 tracking-tight">
            <Users className="h-4 w-4 text-primary" /> Members
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {displayedMembers.length} collaborator
            {displayedMembers.length === 1 ? "" : "s"}
          </p>
        </div>
        {canManage && canSearchUsers && (
          <Button size="sm" variant="outline" onClick={openAdd}>
            <UserPlus /> Add
          </Button>
        )}
      </div>

      {updateMember.isError && !ownershipTarget && (
        <p role="alert" className="mb-2 text-sm text-semantic-danger">
          {linkErrorMessage(
            updateMember.error,
            "The role could not be changed. Please try again.",
          )}
        </p>
      )}

      {canManage && members.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading members...</p>
      ) : canManage && members.isError && !members.data ? (
        <LoadError
          message="Members could not be loaded."
          isRetrying={members.isFetching}
          onRetry={members.refetch}
        />
      ) : (
        <ul className="divide-y divide-border">
          {displayedMembers.map((member) => (
            <li
              key={member.userId}
              className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 py-3"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                {member.user.name.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1 basis-40 [overflow-wrap:anywhere]">
                <p className="text-sm font-semibold">{member.user.name}</p>
                <p className="text-xs text-muted-foreground">
                  {member.user.email}
                </p>
              </div>
              {!canManage ||
              member.userId === currentUserId ||
              member.role === "OWNER" ? (
                <span className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                  {member.role === "OWNER" && (
                    <Crown className="h-3 w-3 text-amber-700" />
                  )}
                  {member.role[0] + member.role.slice(1).toLowerCase()}
                </span>
              ) : (
                <div className="flex items-center gap-1 max-sm:ml-12 xl:ml-12">
                  <Select
                    value={member.role}
                    disabled={updateMember.isPending}
                    onValueChange={(next) => {
                      const nextRole = next as WorkspaceRole;
                      if (!nextRole || nextRole === member.role) return;
                      if (nextRole === "OWNER") {
                        updateMember.reset();
                        setOwnershipTarget(member);
                        return;
                      }
                      updateMember.mutate({
                        userId: member.userId,
                        role: nextRole,
                      });
                    }}
                  >
                    <SelectTrigger
                      aria-label={`Role for ${member.user.name}`}
                      className="h-8 w-24 px-2 text-xs"
                    >
                      <SelectValue>
                        {member.role[0] + member.role.slice(1).toLowerCase()}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="OWNER">Owner</SelectItem>
                      <SelectItem value="EDITOR">Editor</SelectItem>
                      <SelectItem value="VIEWER">Viewer</SelectItem>
                    </SelectContent>
                  </Select>
                  <IconButton
                    label={`Remove ${member.user.name}`}
                    tone="danger"
                    onClick={() => {
                      removeMember.reset();
                      setRemoving(member);
                    }}
                  >
                    <Trash2 />
                  </IconButton>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {canManage && !canSearchUsers && (
        <p className="mt-3 text-xs text-muted-foreground">
          Adding members requires user-directory access (manage_users).
        </p>
      )}

      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!addMember.isPending) setOpen(next);
        }}
      >
        <DialogContent
          {...returnFocus}
          className={`${scrollableDialog} sm:max-w-[520px]`}
        >
          <DialogHeader>
            <DialogTitle>Add member</DialogTitle>
            <DialogDescription>
              Select an active HIMTI Internal user and assign a workspace role.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (userId) pressOnce(submit);
            }}
          >
            <div>
              <Label htmlFor="member-search" className="mb-2">
                Find active user
              </Label>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="member-search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setUserId("");
                  }}
                  className="pl-9"
                  placeholder="Search by name or email"
                />
              </div>
              <div className="mt-2 max-h-44 overflow-y-auto rounded-lg border border-border">
                {users.isLoading ? (
                  <p className="p-3 text-sm text-muted-foreground">
                    Searching users...
                  </p>
                ) : users.isError ? (
                  <p role="alert" className="p-3 text-sm text-semantic-danger">
                    Users could not be loaded. Change the search or reopen this
                    form to try again.
                  </p>
                ) : candidates.length ? (
                  candidates.map((user) => (
                    <button
                      key={user.id}
                      type="button"
                      aria-pressed={userId === user.id}
                      onClick={() => setUserId(user.id)}
                      className={`flex w-full items-center justify-between gap-3 border-b border-border p-3 text-left text-sm last:border-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${userId === user.id ? "bg-primary/10 text-primary" : "hover:bg-muted"}`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">
                          {user.name}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {user.email}
                        </span>
                      </span>
                      {userId === user.id && (
                        <span className="text-xs font-bold">Selected</span>
                      )}
                    </button>
                  ))
                ) : (
                  <p className="p-3 text-sm text-muted-foreground">
                    No eligible active users found.
                  </p>
                )}
              </div>
            </div>
            <div>
              <Label id="member-role-label" className="mb-2">
                Role
              </Label>
              <div
                role="radiogroup"
                aria-labelledby="member-role-label"
                className="grid gap-2 sm:grid-cols-2"
              >
                {(
                  [
                    {
                      value: "EDITOR",
                      label: "Editor",
                      description: "Can create and manage links",
                    },
                    {
                      value: "VIEWER",
                      label: "Viewer",
                      description: "Can view, copy, and open links",
                    },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={role === option.value}
                    onClick={() => setRole(option.value)}
                    className={`rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      role === option.value
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-input bg-card text-foreground hover:bg-muted"
                    }`}
                  >
                    <span className="block text-sm font-semibold">
                      {option.label}
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {option.description}
                    </span>
                  </button>
                ))}
              </div>
            </div>
            {addMember.isError && (
              <p role="alert" className="text-sm text-semantic-danger">
                {linkErrorMessage(
                  addMember.error,
                  "This person could not be added. Please try again.",
                  "This person is already a member.",
                )}
              </p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={addMember.isPending}
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={!userId || addMember.isPending}>
                {addMember.isPending ? "Adding..." : "Add member"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!removing}
        title="Remove member?"
        description={`${removing?.user.name} will no longer be able to see or manage the links in this workspace.`}
        confirmLabel="Remove"
        pendingLabel="Removing..."
        variant="delete"
        isPending={removeMember.isPending}
        error={
          removeMember.isError
            ? linkErrorMessage(
                removeMember.error,
                "This member could not be removed. Please try again.",
              )
            : null
        }
        onConfirm={() =>
          removing &&
          removeMember.mutate(removing.userId, {
            onSuccess: () => {
              setRemoving(null);
              notify("Member removed.");
            },
          })
        }
        onClose={() => setRemoving(null)}
      />

      <ConfirmDialog
        open={!!ownershipTarget}
        title="Transfer workspace ownership?"
        description={`${ownershipTarget?.user.name} will become the only owner. This transfer changes ${currentOwner?.user.name ?? "the current owner"}'s role to Editor, and gives only the new owner workspace and member management access.`}
        confirmLabel="Transfer ownership"
        pendingLabel="Transferring..."
        isPending={updateMember.isPending}
        error={
          updateMember.isError
            ? linkErrorMessage(
                updateMember.error,
                "Ownership could not be transferred. Please try again.",
              )
            : null
        }
        onConfirm={() =>
          ownershipTarget &&
          updateMember.mutate(
            { userId: ownershipTarget.userId, role: "OWNER" },
            {
              onSuccess: () => {
                setOwnershipTarget(null);
                notify("Ownership transferred.");
              },
            },
          )
        }
        onClose={() => {
          updateMember.reset();
          setOwnershipTarget(null);
        }}
      />
    </section>
  );
}
