import { BriefcaseBusiness, FolderPlus, UserRound } from "lucide-react";

import { useCreateWorkspace } from "@/api/link-workspaces/queries";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { LinkWorkspace } from "@/types/link-workspace";
import { usePressOnce, useReturnFocus } from "@/hooks/url-shortener";
import { linkErrorMessage } from "@/utils/url-shortener";
import { useState } from "react";
import { scrollableDialog } from "./layout-classes";

export function WorkspaceSwitcher({
  value,
  workspaces,
  isLoading,
  isError,
  onRetry,
  onChange,
}: {
  value: string;
  workspaces: LinkWorkspace[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => unknown;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const createWorkspace = useCreateWorkspace();
  const returnFocus = useReturnFocus();
  const pressOnce = usePressOnce(createWorkspace.isPending);

  const close = () => {
    if (createWorkspace.isPending) return;
    createWorkspace.reset();
    setOpen(false);
  };

  const submit = () => {
    createWorkspace.mutate(
      { name: name.trim(), description: description.trim() || null },
      {
        onSuccess: (workspace) => {
          onChange(workspace.id);
          setName("");
          setDescription("");
          setOpen(false);
        },
      },
    );
  };

  return (
    <>
      <Select
        value={value}
        onValueChange={(next) => next && onChange(next)}
        onOpenChange={(next) => {
          if (next && isError) onRetry();
        }}
      >
        <SelectTrigger
          aria-label="Select link workspace"
          className="h-9 bg-card max-sm:min-w-0 max-sm:flex-1 sm:w-[min(15rem,45vw)]"
        >
          <SelectValue>
            {value === "personal"
              ? "Personal"
              : (workspaces.find((workspace) => workspace.id === value)?.name ??
                "Workspace")}
          </SelectValue>
        </SelectTrigger>
        <SelectContent className="max-w-[min(26rem,calc(100vw-2rem))]">
          <SelectItem value="personal">
            <span className="flex items-center gap-2">
              <UserRound className="h-4 w-4" /> Personal
            </span>
          </SelectItem>
          {workspaces.map((workspace) => (
            <SelectItem key={workspace.id} value={workspace.id}>
              <span className="flex items-center gap-2">
                <BriefcaseBusiness className="h-4 w-4 shrink-0" />
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  {workspace.name}
                </span>
              </span>
            </SelectItem>
          ))}
          {isLoading ? (
            <p className="px-3 py-2 text-sm text-muted-foreground">
              Loading workspaces...
            </p>
          ) : (
            isError && (
              <p
                role="alert"
                className="px-3 py-2 text-sm text-semantic-danger"
              >
                Workspaces could not be loaded. Open this list again to retry.
              </p>
            )
          )}
        </SelectContent>
      </Select>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="max-sm:flex-none"
        disabled={isLoading}
        onClick={() => setOpen(true)}
      >
        <FolderPlus /> <span className="max-sm:sr-only">Create workspace</span>
      </Button>

      <Dialog open={open} onOpenChange={(next) => !next && close()}>
        <DialogContent
          {...returnFocus}
          className={`${scrollableDialog} sm:max-w-[460px]`}
        >
          <DialogHeader>
            <DialogTitle>Create workspace</DialogTitle>
            <DialogDescription>
              Group links and collaborate with owners, editors, and viewers.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (name.trim()) pressOnce(submit);
            }}
          >
            <div>
              <Label htmlFor="workspace-name" className="mb-2">
                Name
              </Label>
              <Input
                id="workspace-name"
                required
                maxLength={255}
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  createWorkspace.reset();
                }}
                placeholder="Marketing links"
              />
            </div>
            <div>
              <Label htmlFor="workspace-description" className="mb-2">
                Description{" "}
                <span className="text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="workspace-description"
                maxLength={5000}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Links shared by the marketing team"
              />
            </div>
            {createWorkspace.isError && (
              <p role="alert" className="text-sm text-semantic-danger">
                {linkErrorMessage(
                  createWorkspace.error,
                  "Could not create the workspace. Try again.",
                )}
              </p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={createWorkspace.isPending}
                onClick={close}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={!name.trim() || createWorkspace.isPending}
              >
                {createWorkspace.isPending ? "Creating..." : "Create workspace"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
