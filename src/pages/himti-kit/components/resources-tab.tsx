import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, ExternalLink, FileSpreadsheet, Filter, GraduationCap, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import {
  useCreateHimtiKitResource,
  useDeleteHimtiKitResource,
  useGetHimtiKitResources,
  useImportHimtiKitResources,
  useUpdateHimtiKitResource,
} from "@/api/himti-kit/queries";
import { backendMessage, useNotification } from "@/components/notification";
import { Container, EmptyState, ErrorState, SearchField } from "@/components/Utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BINUS_IT_MAJORS,
  MAJOR_SHORT_LABELS,
  type CreateHimtiKitResourceInput,
  type HimtiKitResource,
} from "@/types/himti-kit";
import { KitConfirmDialog } from "./kit-feedback";
import { ResourceFormDialog } from "./resource-form-dialog";
import { ResourceImportDialog } from "./resource-import-dialog";

const ALL_MAJOR_COUNT = BINUS_IT_MAJORS.length - 1;

const COVER_BADGE =
  "border border-border/80 bg-background/90 text-xs font-semibold text-foreground backdrop-blur";

/** Cover with its majors. Without an image it is a slim strip on phones. */
function ResourceCover({ resource }: { resource: HimtiKitResource }) {
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  const { majors, coverImageUrl } = resource;
  const hasImage = !!coverImageUrl && coverImageUrl !== brokenUrl;

  return (
    <div
      className={`relative w-full bg-muted/30 sm:h-36 ${
        hasImage ? "h-36" : "flex min-h-12 items-center justify-between gap-3 px-3 py-2 sm:justify-center"
      }`}
    >
      {hasImage ? (
        <img
          src={coverImageUrl}
          alt=""
          className="h-full w-full object-cover"
          onError={() => setBrokenUrl(coverImageUrl)}
        />
      ) : (
        <BookOpen
          aria-hidden="true"
          className="h-6 w-6 shrink-0 text-muted-foreground/40 sm:h-10 sm:w-10"
        />
      )}
      <div
        className={`flex flex-wrap justify-end gap-1 sm:absolute sm:right-3 sm:top-3 sm:max-w-[calc(100%-1.5rem)] ${
          hasImage ? "absolute right-3 top-3 max-w-[calc(100%-1.5rem)]" : ""
        }`}
        title={majors.join(", ")}
      >
        {majors.length >= ALL_MAJOR_COUNT ? (
          <Badge className={COVER_BADGE}>All Majors</Badge>
        ) : majors.length === 0 ? (
          <Badge className={COVER_BADGE}>General IT</Badge>
        ) : (
          <>
            {majors.slice(0, 3).map((major) => (
              <Badge key={major} className={`max-w-[160px] truncate ${COVER_BADGE}`}>
                {MAJOR_SHORT_LABELS[major] || major}
              </Badge>
            ))}
            {majors.length > 3 && <Badge className={COVER_BADGE}>+{majors.length - 3}</Badge>}
          </>
        )}
      </div>
    </div>
  );
}

export function ResourcesTab() {
  const [search, setSearch] = useState("");
  const [selectedMajor, setSelectedMajor] = useState<string>("ALL");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const notify = useNotification();
  const [editingResource, setEditingResource] = useState<HimtiKitResource | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<HimtiKitResource | null>(null);

  const { data: resources = [], isLoading, isError, error, isFetching, refetch } = useGetHimtiKitResources();
  const createMutation = useCreateHimtiKitResource();
  const updateMutation = useUpdateHimtiKitResource();
  const deleteMutation = useDeleteHimtiKitResource();
  const importMutation = useImportHimtiKitResources();
  const existingTitles = useMemo(() => resources.map((r) => r.title), [resources]);

  const filterOptions = ["ALL", ...BINUS_IT_MAJORS.filter((m) => m !== "All Majors")];

  // Dynamic counts per major
  const majorCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: resources.length };
    for (const r of resources) {
      for (const major of r.majors) {
        counts[major] = (counts[major] || 0) + 1;
      }
    }
    return counts;
  }, [resources]);

  const filteredResources = useMemo(() => {
    return resources.filter((item) => {
      const matchSearch =
        item.title.toLowerCase().includes(search.toLowerCase()) ||
        (item.description && item.description.toLowerCase().includes(search.toLowerCase()));
      const matchMajor = selectedMajor === "ALL" || item.majors.includes(selectedMajor);
      return matchSearch && matchMajor;
    });
  }, [resources, search, selectedMajor]);

  const handleOpenCreate = () => {
    setEditingResource(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (resource: HimtiKitResource) => {
    setEditingResource(resource);
    setDialogOpen(true);
  };

  const handleSubmit = async (payload: CreateHimtiKitResourceInput) => {
    if (editingResource) {
      await updateMutation.mutateAsync({ id: editingResource.id, ...payload });
      notify(`Updated "${payload.title}".`);
    } else {
      await createMutation.mutateAsync(payload);
      notify(`Added "${payload.title}".`);
    }
  };

  const handleImportSubmit = async (payload: CreateHimtiKitResourceInput[]) => {
    const result = await importMutation.mutateAsync(payload);
    const skipped = result.totalSkipped ? `, ${result.totalSkipped} skipped (already exist)` : "";
    notify(`Imported ${result.totalCreated} learning materials${skipped}.`, "success");
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    await deleteMutation.mutateAsync(deleteTarget.id);
    notify(`Deleted "${deleteTarget.title}".`);
  };

  // After a reset the selected chip is the first one, so scroll back to it.
  const filterRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (selectedMajor === "ALL") filterRef.current?.scrollTo?.({ left: 0 });
  }, [selectedMajor]);

  return (
    <div className="space-y-6">
      {/* Search and Controls Header */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Search Box */}
          <div className="w-full sm:max-w-md">
            <SearchField
              id="resource-search"
              label="Search learning materials"
              placeholder="Search by title, topic, or description..."
              value={search}
              onChange={setSearch}
              className="relative w-full"
            />
          </div>

          <div className="flex items-center gap-2.5">
            {!isLoading && !isError && (
              <Badge variant="secondary" className="px-3 py-1.5 text-xs font-semibold gap-1.5 hidden sm:inline-flex">
                <BookOpen className="h-3.5 w-3.5 text-primary" />
                <span>{resources.length} Materials</span>
              </Badge>
            )}

            <Button size="sm" variant="outline" onClick={() => setImportOpen(true)} className="gap-1.5 shrink-0">
              <FileSpreadsheet className="h-4 w-4" />
              <span>Import CSV</span>
            </Button>

            {/* Add Material Button */}
            <Button size="sm" onClick={handleOpenCreate} className="gap-1.5 shrink-0">
              <Plus className="h-4 w-4" />
              <span>Add Material</span>
            </Button>
          </div>
        </div>

        {/* Unified Major Filter Navigation with Live Counters */}
        {/* One scrolling row on phones: the faded edge shows there is more. */}
        {!isError && (
          <div
            ref={filterRef}
            role="group"
            aria-label="Filter by major"
            className="flex w-full items-center gap-1.5 overflow-x-auto py-0.5 pl-0.5 pr-7 text-xs [mask-image:linear-gradient(to_right,black_calc(100%-1.75rem),transparent)] [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:pr-0 sm:[mask-image:none] [&::-webkit-scrollbar]:hidden"
          >
            {filterOptions.map((opt) => {
              const label = MAJOR_SHORT_LABELS[opt] || opt;
              const count = majorCounts[opt] || 0;
              const isSelected = selectedMajor === opt;

              return (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedMajor(opt)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    isSelected
                      ? "bg-primary text-primary-foreground shadow-sm ring-1 ring-primary"
                      : "border border-border bg-card text-muted-foreground hover:border-primary/40 hover:bg-muted/40 hover:text-foreground"
                  }`}
                  title={opt === "ALL" ? "All Majors" : opt}
                >
                  {opt === "ALL" && <GraduationCap className="h-3.5 w-3.5" />}
                  <span>{label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold transition-colors ${
                      isSelected
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Active Filter Sub-indicator */}
        {!isError && (selectedMajor !== "ALL" || search.trim()) && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-border/80 bg-muted/20 px-3 py-2 text-xs">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Filter className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span>
                Filtered by:{" "}
                <strong className="text-foreground">
                  {selectedMajor === "ALL" ? "All Majors" : selectedMajor}
                </strong>
                {search && (
                  <>
                    {" "}
                    • Search: <strong className="text-foreground">&quot;{search}&quot;</strong>
                  </>
                )}
                {" "}({filteredResources.length} {filteredResources.length === 1 ? "material" : "materials"} found)
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedMajor("ALL");
                setSearch("");
              }}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[11px] font-medium text-primary hover:underline"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset filter</span>
            </button>
          </div>
        )}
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
                <Skeleton className="h-32 w-full rounded-lg" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-8 w-full" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <ErrorState
            title="Could not load the learning materials."
            description={backendMessage(error, "Check your connection and try again.")}
            onRetry={refetch}
            isRetrying={isFetching}
          />
        ) : filteredResources.length === 0 ? (
          <div className="space-y-4 py-6 text-center">
            <EmptyState
              icon={BookOpen}
              title={
                selectedMajor !== "ALL"
                  ? `No materials found for ${selectedMajor}`
                  : "No learning materials found"
              }
              description={
                search
                  ? `No materials matching "${search}". Try clearing your search.`
                  : selectedMajor !== "ALL"
                  ? `There are no materials uploaded yet for this major. You can be the first to upload one!`
                  : "No learning materials have been uploaded yet. Click 'Add Material' to create one."
              }
            />

            {selectedMajor !== "ALL" && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button size="sm" variant="outline" onClick={() => setSelectedMajor("ALL")}>
                  View All Majors
                </Button>
                <Button size="sm" onClick={handleOpenCreate}>
                  <Plus className="mr-1.5 h-3.5 w-3.5" />
                  Add for {MAJOR_SHORT_LABELS[selectedMajor] || selectedMajor}
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredResources.map((resource) => (
              <div
                key={resource.id}
                className="flex flex-col justify-between overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-all hover:border-primary/40 hover:shadow-md"
              >
                <div>
                  {/* Cover Preview & Major Tags */}
                  <ResourceCover resource={resource} />

                  {/* Body Content */}
                  <div className="p-4">
                    <h3 className="line-clamp-2 text-base font-semibold text-foreground">
                      {resource.title}
                    </h3>
                    {resource.description && (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {resource.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="flex items-center justify-between border-t border-border bg-muted/10 p-3">
                  <a
                    href={resource.resourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    <span>Download / Open Link</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>

                  <div className="flex items-center gap-1">
                    <IconButton label={`Edit ${resource.title}`} onClick={() => handleOpenEdit(resource)}>
                      <Pencil />
                    </IconButton>
                    <IconButton
                      tone="danger"
                      label={`Delete ${resource.title}`}
                      onClick={() => setDeleteTarget(resource)}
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
      <ResourceFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSubmit={handleSubmit}
        initialData={editingResource}
        defaultMajor={selectedMajor}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />

      <ResourceImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        onSubmit={handleImportSubmit}
        existingTitles={existingTitles}
        isLoading={importMutation.isPending}
      />

      <KitConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete learning material?"
        description={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete Material"
        pendingLabel="Deleting..."
        failure="Could not delete this material. Check your connection and try again."
      />
    </div>
  );
}
