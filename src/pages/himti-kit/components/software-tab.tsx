import { useState, useMemo } from "react";
import { AppWindow, ExternalLink, FileSpreadsheet, Pencil, Plus, Trash2 } from "lucide-react";
import {
  useCreateHimtiKitSoftware,
  useDeleteHimtiKitSoftware,
  useGetHimtiKitSoftwares,
  useImportHimtiKitSoftwares,
  useUpdateHimtiKitSoftware,
} from "@/api/himti-kit/queries";
import { backendMessage, useNotification } from "@/components/notification";
import { Container, EmptyState, ErrorState, SearchField } from "@/components/Utils";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Skeleton } from "@/components/ui/skeleton";
import type { CreateHimtiKitSoftwareInput, HimtiKitSoftware } from "@/types/himti-kit";
import { KitConfirmDialog } from "./kit-feedback";
import { SoftwareFormDialog } from "./software-form-dialog";
import { SoftwareImportDialog } from "./software-import-dialog";

export function SoftwareTab() {
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const notify = useNotification();
  const [editingSoftware, setEditingSoftware] = useState<HimtiKitSoftware | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<HimtiKitSoftware | null>(null);

  const { data: softwares = [], isLoading, isError, error, isFetching, refetch } = useGetHimtiKitSoftwares();
  const createMutation = useCreateHimtiKitSoftware();
  const updateMutation = useUpdateHimtiKitSoftware();
  const deleteMutation = useDeleteHimtiKitSoftware();
  const importMutation = useImportHimtiKitSoftwares();
  const existingNames = useMemo(() => softwares.map((s) => s.name), [softwares]);

  const filteredSoftwares = useMemo(() => {
    return softwares.filter((item) => {
      return (
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.description.toLowerCase().includes(search.toLowerCase())
      );
    });
  }, [softwares, search]);

  const handleOpenCreate = () => {
    setEditingSoftware(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (software: HimtiKitSoftware) => {
    setEditingSoftware(software);
    setDialogOpen(true);
  };

  const handleSubmit = async (payload: CreateHimtiKitSoftwareInput) => {
    if (editingSoftware) {
      await updateMutation.mutateAsync({ id: editingSoftware.id, ...payload });
      notify(`Updated "${payload.name}".`);
    } else {
      await createMutation.mutateAsync(payload);
      notify(`Added "${payload.name}".`);
    }
  };

  const handleImportSubmit = async (payload: CreateHimtiKitSoftwareInput[]) => {
    const result = await importMutation.mutateAsync(payload);
    const skipped = result.totalSkipped ? `, ${result.totalSkipped} skipped (already exist)` : "";
    notify(`Imported ${result.totalCreated} software entries${skipped}.`, "success");
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    await deleteMutation.mutateAsync(deleteTarget.id);
    notify(`Deleted "${deleteTarget.name}".`);
  };

  return (
    <div className="space-y-6">
      {/* Search & Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:max-w-md">
          <SearchField
            id="software-search"
            label="Search software directory"
            placeholder="Search software by name or description..."
            value={search}
            onChange={setSearch}
            className="relative w-full"
          />
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <Button size="sm" variant="outline" onClick={() => setImportOpen(true)} className="gap-1.5">
            <FileSpreadsheet className="h-4 w-4" />
            <span>Import CSV</span>
          </Button>
          <Button size="sm" onClick={handleOpenCreate} className="gap-1.5">
            <Plus className="h-4 w-4" />
            <span>Add Software</span>
          </Button>
        </div>
      </div>

      {/* Main List Content */}
      <Container className="p-4 sm:p-6">
        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <Skeleton className="h-12 w-12 rounded-lg" />
                  <div className="space-y-1.5 flex-1">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <ErrorState
            title="Could not load the software directory."
            description={backendMessage(error, "Check your connection and try again.")}
            onRetry={refetch}
            isRetrying={isFetching}
          />
        ) : filteredSoftwares.length === 0 ? (
          <EmptyState
            icon={AppWindow}
            title="No software entries found"
            description={
              search
                ? "No software matched your search query."
                : "No software tools have been added yet. Click 'Add Software' to create one."
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredSoftwares.map((software) => (
              <div
                key={software.id}
                className="flex flex-col justify-between overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-all hover:border-primary/40 hover:shadow-md"
              >
                <div className="p-4">
                  {/* Header: Logo and Title */}
                  <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted/30">
                      {software.logoUrl ? (
                        <img
                          src={software.logoUrl}
                          alt={software.name}
                          className="h-full w-full object-contain p-1.5"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = "none";
                          }}
                        />
                      ) : (
                        <AppWindow className="h-6 w-6 text-muted-foreground/60" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 title={software.name} className="truncate text-base font-semibold text-foreground">
                        {software.name}
                      </h3>
                      <a
                        href={software.downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary"
                      >
                        <span className="truncate max-w-[160px]">
                          {software.downloadUrl.replace(/^https?:\/\//, "")}
                        </span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    </div>
                  </div>

                  {/* Description */}
                  <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                    {software.description}
                  </p>
                </div>

                {/* Footer Actions */}
                <div className="flex items-center justify-between border-t border-border bg-muted/10 p-3">
                  <a
                    href={software.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    <span>Visit / Download</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>

                  <div className="flex items-center gap-1">
                    <IconButton label={`Edit ${software.name}`} onClick={() => handleOpenEdit(software)}>
                      <Pencil />
                    </IconButton>
                    <IconButton
                      tone="danger"
                      label={`Delete ${software.name}`}
                      onClick={() => setDeleteTarget(software)}
                    >
                      <Trash2 />
                    </IconButton>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Container>

      {/* Form Modal */}
      <SoftwareFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSubmit={handleSubmit}
        initialData={editingSoftware}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />

      <SoftwareImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        onSubmit={handleImportSubmit}
        existingNames={existingNames}
        isLoading={importMutation.isPending}
      />

      <KitConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete software entry?"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmLabel="Delete Software"
        pendingLabel="Deleting..."
        failure="Could not delete this software entry. Check your connection and try again."
      />
    </div>
  );
}
