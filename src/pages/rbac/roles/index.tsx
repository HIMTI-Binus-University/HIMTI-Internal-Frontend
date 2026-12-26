import { useState } from "react";

import { backendMessage, useNotification } from "@/components/notification";
import { PageLayout, Container, ContainerHeader, EmptyState, ErrorState } from "@/components/Utils";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { BadgeCheck, Pencil, Plus, Trash2 } from "lucide-react";

import {
  useGetPermissions,
  useGetRoles,
  useSaveRolePermissions,
} from "@/api/rbac/queries";
import {
  useCreateRole,
  useDeleteRole,
  useUpdateRole,
} from "@/hooks/rbac/roles";
import type { Role } from "@/types/rbac";

const RbacRolesPage = () => {
  // Create form state
  const [newRoleName, setNewRoleName] = useState("");
  const [createError, setCreateError] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  // Edit dialog state
  const [editTarget, setEditTarget] = useState<Role | null>(null);
  const [editRoleName, setEditRoleName] = useState("");
  const [editError, setEditError] = useState("");
  const [savedPermissionIds, setSavedPermissionIds] = useState<Set<string>>(new Set());
  const [draftPermissionIds, setDraftPermissionIds] = useState<Set<string>>(new Set());

  // Delete dialog state
  const [deactivateTarget, setDeactivateTarget] = useState<Role | null>(null);
  const [deactivateError, setDeactivateError] = useState("");

  const {
    data: roles = [],
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useGetRoles();
  const permissionsQuery = useGetPermissions();
  const allPermissions = permissionsQuery.data ?? [];
  const notify = useNotification();

  const createRole = useCreateRole();
  const updateRole = useUpdateRole();
  const deleteRole = useDeleteRole();
  const savePermissions = useSaveRolePermissions();
  const isSaving = updateRole.isPending || savePermissions.isPending;

  const handleCreate = () => {
    if (!newRoleName.trim()) {
      setCreateError("Role name is required");
      return;
    }
    createRole.mutate(
      { roleName: newRoleName.trim() },
      {
        onSuccess: () => {
          notify("Role added.");
          setNewRoleName("");
          setCreateError("");
          setCreateOpen(false);
        },
        onError: (error) =>
          setCreateError(
            backendMessage(error, "The role could not be added. Try again."),
          ),
      },
    );
  };

  const openEditDialog = (role: Role) => {
    setEditTarget(role);
    setEditRoleName(role.roleName);
    setEditError("");
    const permissionIds = new Set(role.permissions?.map(({ id }) => id));
    setSavedPermissionIds(permissionIds);
    setDraftPermissionIds(permissionIds);
  };

  const handleSaveEdit = async () => {
    if (!editTarget || isSaving) return;
    const roleName = editRoleName.trim();
    if (!roleName) {
      setEditError("Role name is required");
      return;
    }
    setEditError("");

    const isRenamed = roleName !== editTarget.roleName;
    if (isRenamed) {
      try {
        await updateRole.mutateAsync({ id: editTarget.id, roleName });
        setEditTarget({ ...editTarget, roleName });
      } catch (error) {
        setEditError(
          `Nothing was saved. ${backendMessage(error, "The role name could not be changed. Try again.")}`,
        );
        return;
      }
    }

    const changes = allPermissions
      .filter(({ id }) => draftPermissionIds.has(id) !== savedPermissionIds.has(id))
      .map((permission) => ({
        permission,
        assign: draftPermissionIds.has(permission.id),
      }));
    if (changes.length) {
      const { saved, failed } = await savePermissions.mutateAsync({
        roleId: editTarget.id,
        changes,
      });
      // Saving again then only repeats the changes that failed.
      setSavedPermissionIds((current) => {
        const next = new Set(current);
        for (const { permission, assign } of saved) {
          if (assign) next.add(permission.id);
          else next.delete(permission.id);
        }
        return next;
      });
      if (failed.length) {
        const reasons = new Set(
          failed.map(({ error }) =>
            backendMessage(error, "The server did not accept the change."),
          ),
        );
        const savedNames = [
          ...(isRenamed ? ["role name"] : []),
          ...saved.map(({ permission }) => permission.name),
        ];
        setEditError(
          [
            `Not saved: ${failed.map(({ permission }) => permission.name).join(", ")}.`,
            `Reason: ${[...reasons].join("; ")}`,
            savedNames.length
              ? `Saved: ${savedNames.join(", ")}.`
              : "No changes were saved.",
          ].join("\n"),
        );
        return;
      }
    }

    notify("Role saved.");
    setEditTarget(null);
  };

  const togglePermission = (permissionId: string) =>
    setDraftPermissionIds((current) => {
      const next = new Set(current);
      if (!next.delete(permissionId)) next.add(permissionId);
      return next;
    });

  const handleDeactivate = () => {
    if (!deactivateTarget) return;
    setDeactivateError("");
    deleteRole.mutate(
      { id: deactivateTarget.id },
      {
        onSuccess: () => {
          notify("Role deleted.");
          setDeactivateTarget(null);
        },
        onError: (error) =>
          setDeactivateError(
            backendMessage(error, "The role could not be deleted. Try again."),
          ),
      },
    );
  };

  return (
    <PageLayout
      icon={BadgeCheck}
       title="Roles"
       actions={
        <Button
          size="sm"
          onClick={() => {
            setCreateError("");
            setCreateOpen(true);
          }}
        >
          <Plus />
          <span className="max-sm:sr-only">Add role</span>
        </Button>
      }
    >
        {/* Roles list */}
        <Container>
          <ContainerHeader className="mb-1">Roles</ContainerHeader>
          <p className="mb-5 text-sm text-muted-foreground">
            Define reusable access groups for workspace members.
          </p>

          {isLoading && (
            <p className="text-sm text-muted-foreground">
              Loading roles...
            </p>
          )}

          {isError && (
            <ErrorState
              title="Roles could not be loaded."
              onRetry={() => void refetch()}
              isRetrying={isFetching}
            />
          )}

          {!isLoading && !isError && roles.length === 0 && (
            <EmptyState
              icon={BadgeCheck}
              title="No roles found"
              description="Create a role to group permissions for members."
            />
          )}

          {roles.length > 0 && (
          <div className="-mx-5 -mb-5 divide-y divide-border border-t border-border">
            {roles.map((role) => (
            <div key={role.id} className="flex min-h-14 items-start justify-between sm:items-center gap-4 px-5 py-3 transition-colors hover:bg-muted/35">
                <div className="flex flex-col gap-2 min-w-0">
                  <div className="flex items-center gap-3 max-sm:min-h-10">
                    <span className="text-sm font-semibold [overflow-wrap:anywhere] text-foreground">
                      {role.roleName}
                    </span>
                  </div>

                  {(role.permissions?.length ?? 0) > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {role.permissions?.map((permission) => (
                        <span
                          key={permission.id}
                          className="rounded-md border border-semantic-info-border bg-semantic-info-background px-2 py-0.5 text-xs font-medium text-semantic-info"
                        >
                          {permission.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="edit"
                    size="sm"
                    className="max-sm:size-10 max-sm:px-0"
                    aria-label={`Edit ${role.roleName}`}
                    onClick={() => openEditDialog(role)}
                  >
                    <Pencil />
                    <span className="max-sm:hidden">Edit</span>
                  </Button>
                  <Button
                    variant="delete"
                    size="sm"
                    className="max-sm:size-10 max-sm:px-0"
                    aria-label={`Delete ${role.roleName}`}
                    onClick={() => {
                      setDeactivateError("");
                      setDeactivateTarget(role);
                    }}
                    disabled={role.status === "INACTIVE"}
                  >
                    <Trash2 />
                    <span className="max-sm:hidden">Delete</span>
                  </Button>
                </div>
            </div>
          ))}
          </div>
          )}
        </Container>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Add role</DialogTitle>
            <DialogDescription>
              Create the role, then assign its permissions from Edit.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              handleCreate();
            }}
          >
            <div>
              <Label htmlFor="newRoleName" className="mb-2">
                Role name
              </Label>
              <Input
                id="newRoleName"
                type="text"
                placeholder="Registration Team"
                maxLength={255}
                value={newRoleName}
                onChange={(event) => {
                  setNewRoleName(event.target.value);
                  setCreateError("");
                }}
                className={createError ? "border-semantic-danger" : ""}
              />
              {createError && (
                <p role="alert" className="mt-2 text-sm text-semantic-danger">
                  {createError}
                </p>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createRole.isPending}>
                {createRole.isPending ? "Adding..." : "Add role"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog
        open={!!editTarget}
        onOpenChange={(open) => !open && !isSaving && setEditTarget(null)}
      >
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Edit Role</DialogTitle>
            <DialogDescription>
              Changes apply to everyone with this role when you press Save.
            </DialogDescription>
          </DialogHeader>

          <form
            className="flex flex-col gap-5"
            onSubmit={(event) => {
              event.preventDefault();
              void handleSaveEdit();
            }}
          >
            <div>
              <Label htmlFor="editRoleName" className="mb-2">
                Role Name
              </Label>
              <Input
                id="editRoleName"
                value={editRoleName}
                maxLength={255}
                disabled={isSaving}
                onChange={(e) => {
                  setEditRoleName(e.target.value);
                  setEditError("");
                }}
              />
            </div>

            <fieldset className="min-w-0">
              <legend className="mb-3 text-sm font-semibold leading-5 text-foreground">
                Permissions
              </legend>
              {permissionsQuery.isError ? (
                <ErrorState
                  title="Permissions could not be loaded."
                  onRetry={() => void permissionsQuery.refetch()}
                  isRetrying={permissionsQuery.isFetching}
                />
              ) : permissionsQuery.isLoading ? (
                <p className="text-sm text-muted-foreground">
                  Loading permissions...
                </p>
              ) : allPermissions.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No permissions available.
                </p>
              ) : (
                <div className="relative flex max-h-52 flex-col gap-1 overflow-y-auto rounded-lg border border-border p-2">
                  {allPermissions.map((permission) => {
                    return (
                      <label
                        key={permission.id}
                        className={`flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted ${isSaving ? "opacity-50" : ""}`}
                      >
                        <Checkbox
                          checked={draftPermissionIds.has(permission.id)}
                          disabled={isSaving}
                          onCheckedChange={() => togglePermission(permission.id)}
                        />
                        <span className="min-w-0 text-sm text-foreground [overflow-wrap:anywhere]">
                          {permission.name}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </fieldset>

          {editError && (
            <p role="alert" className="rounded-lg border border-semantic-danger-border bg-semantic-danger-background whitespace-pre-line px-3 py-2 text-sm text-semantic-danger [overflow-wrap:anywhere]">
              {editError}
            </p>
          )}
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => setEditTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
            >
              {isSaving ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog
        open={!!deactivateTarget}
        onOpenChange={(open) =>
          !open && !deleteRole.isPending && setDeactivateTarget(null)
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Role</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-semibold">{deactivateTarget?.roleName}</span>?
              Users assigned to this role will lose their associated permissions.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {deactivateError && (
            <p role="alert" className="rounded-lg border border-semantic-danger-border bg-semantic-danger-background px-3 py-2 text-sm text-semantic-danger [overflow-wrap:anywhere]">
              {deactivateError}
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteRole.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                // Stay open until the server answers, so a refusal can be shown.
                event.preventDefault();
                handleDeactivate();
              }}
              disabled={deleteRole.isPending}
              variant="delete"
            >
              {deleteRole.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageLayout>
  );
};

export default RbacRolesPage;
