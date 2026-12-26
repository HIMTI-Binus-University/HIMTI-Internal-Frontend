import { useState } from "react";

import { backendMessage, useNotification } from "@/components/notification";
import { PageLayout, Container, ContainerHeader, EmptyState, ErrorState } from "@/components/Utils";
import { Button } from "@/components/ui/button";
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
import { KeyRound, Pencil, Plus, Trash2 } from "lucide-react";

import { useGetPermissions } from "@/api/rbac/queries";
import {
  useCreatePermission,
  useDeletePermission,
  useUpdatePermission,
} from "@/hooks/rbac/permissions";
import type { Permission } from "@/types/rbac";

const RbacPermissionsPage = () => {
  // Create form state
  const [newName, setNewName] = useState("");
  const [createError, setCreateError] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  // Edit dialog state
  const [editTarget, setEditTarget] = useState<Permission | null>(null);
  const [editName, setEditName] = useState("");
  const [editError, setEditError] = useState("");

  // Delete dialog state
  const [deactivateTarget, setDeactivateTarget] = useState<Permission | null>(null);
  const [deactivateError, setDeactivateError] = useState("");

  const {
    data: permissions = [],
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useGetPermissions();
  const notify = useNotification();
  const createPermission = useCreatePermission();
  const updatePermission = useUpdatePermission();
  const deletePermission = useDeletePermission();

  const handleCreate = () => {
    if (!newName.trim()) {
      setCreateError("Permission name is required");
      return;
    }
    createPermission.mutate(
      { name: newName.trim() },
      {
        onSuccess: () => {
          notify("Permission added.");
          setNewName("");
          setCreateError("");
          setCreateOpen(false);
        },
        onError: (error) =>
          setCreateError(
            backendMessage(error, "The permission could not be added. Try again."),
          ),
      },
    );
  };

  const openEditDialog = (permission: Permission) => {
    setEditTarget(permission);
    setEditName(permission.name);
    setEditError("");
  };

  const handleSaveEdit = () => {
    if (!editTarget) return;
    if (!editName.trim()) {
      setEditError("Permission name is required");
      return;
    }
    updatePermission.mutate(
      { id: editTarget.id, name: editName.trim() },
      {
        onSuccess: () => {
          notify("Permission saved.");
          setEditTarget(null);
        },
        onError: (error) =>
          setEditError(
            backendMessage(error, "The permission could not be saved. Try again."),
          ),
      },
    );
  };

  const handleDeactivate = () => {
    if (!deactivateTarget) return;
    setDeactivateError("");
    deletePermission.mutate(
      { id: deactivateTarget.id },
      {
        onSuccess: () => {
          notify("Permission deleted.");
          setDeactivateTarget(null);
        },
        onError: (error) =>
          setDeactivateError(
            backendMessage(error, "The permission could not be deleted. Try again."),
          ),
      },
    );
  };

  return (
    <PageLayout
      icon={KeyRound}
       title="Permissions"
       actions={
        <Button
          size="sm"
          onClick={() => {
            setCreateError("");
            setCreateOpen(true);
          }}
        >
          <Plus />
          <span className="max-sm:sr-only">Add permission</span>
        </Button>
      }
    >
        {/* Permissions list */}
        <Container>
          <ContainerHeader className="mb-1">Permissions</ContainerHeader>
          <p className="mb-5 text-sm text-muted-foreground">
            Control access to internal tools and resources.
          </p>

          {isLoading && (
            <p className="text-sm text-muted-foreground">
              Loading permissions...
            </p>
          )}

          {isError && (
            <ErrorState
              title="Permissions could not be loaded."
              onRetry={() => void refetch()}
              isRetrying={isFetching}
            />
          )}

          {!isLoading && !isError && permissions.length === 0 && (
            <EmptyState
              icon={KeyRound}
              title="No permissions found"
              description="Create permissions to control access to internal tools."
            />
          )}

          {permissions.length > 0 && (
          <div className="-mx-5 -mb-5 divide-y divide-border border-t border-border">
            {permissions.map((permission) => (
              <div key={permission.id} className="flex min-h-14 items-center justify-between gap-4 px-5 py-3 transition-colors hover:bg-muted/35">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-sm font-semibold [overflow-wrap:anywhere] text-foreground">
                      {permission.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant="edit"
                      size="sm"
                      className="max-sm:size-10 max-sm:px-0"
                      aria-label={`Edit ${permission.name}`}
                      onClick={() => openEditDialog(permission)}
                    >
                      <Pencil />
                      <span className="max-sm:hidden">Edit</span>
                    </Button>
                    <Button
                      variant="delete"
                      size="sm"
                      className="max-sm:size-10 max-sm:px-0"
                      aria-label={`Delete ${permission.name}`}
                      onClick={() => {
                        setDeactivateError("");
                        setDeactivateTarget(permission);
                      }}
                      disabled={permission.status === "INACTIVE"}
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
            <DialogTitle>Add permission</DialogTitle>
            <DialogDescription>
              Create a permission that can be assigned to roles.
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
              <Label htmlFor="newPermissionName" className="mb-2">
                Permission name
              </Label>
              <Input
                id="newPermissionName"
                type="text"
                placeholder="manage_everything"
                maxLength={255}
                value={newName}
                onChange={(event) => {
                  setNewName(event.target.value);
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
              <Button type="submit" disabled={createPermission.isPending}>
                {createPermission.isPending ? "Adding..." : "Add permission"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editTarget} onOpenChange={(open) => !open && setEditTarget(null)}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Edit Permission</DialogTitle>
          </DialogHeader>

          <form
            className="flex flex-col gap-6"
            onSubmit={(event) => {
              event.preventDefault();
              handleSaveEdit();
            }}
          >
            <div>
              <Label htmlFor="editPermissionName" className="mb-2">
                Permission Name
              </Label>
              <Input
                id="editPermissionName"
                value={editName}
                maxLength={255}
                onChange={(e) => {
                  setEditName(e.target.value);
                  setEditError("");
                }}
                className={editError ? "border-semantic-danger" : ""}
              />
              {editError && (
                <p role="alert" className="mt-2 text-sm text-semantic-danger">
                  {editError}
                </p>
              )}
            </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => setEditTarget(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={updatePermission.isPending}
            >
              {updatePermission.isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog
        open={!!deactivateTarget}
        onOpenChange={(open) =>
          !open && !deletePermission.isPending && setDeactivateTarget(null)
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Permission</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-semibold [overflow-wrap:anywhere]">{deactivateTarget?.name}</span>?
              Roles that have this permission will lose access to the associated
              feature.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {deactivateError && (
            <p role="alert" className="rounded-lg border border-semantic-danger-border bg-semantic-danger-background px-3 py-2 text-sm text-semantic-danger [overflow-wrap:anywhere]">
              {deactivateError}
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletePermission.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                // Stay open until the server answers, so a refusal can be shown.
                event.preventDefault();
                handleDeactivate();
              }}
              disabled={deletePermission.isPending}
              variant="delete"
            >
              {deletePermission.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageLayout>
  );
};

export default RbacPermissionsPage;
