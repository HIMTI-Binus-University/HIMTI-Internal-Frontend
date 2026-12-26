import { useState, useMemo } from "react";
import { Plus, Trash2, UserCheck, UsersRound } from "lucide-react";
import {
  useAddHimtiKitAttendees,
  useDeleteHimtiKitAttendee,
  useGetHimtiKitAttendees,
} from "@/api/himti-kit/queries";
import { backendMessage, useNotification } from "@/components/notification";
import { Container, EmptyState, ErrorState, SearchField } from "@/components/Utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Skeleton } from "@/components/ui/skeleton";
import type { CreateHimtiKitAttendeeInput, HimtiKitAttendee } from "@/types/himti-kit";
import { AttendeeImportDialog } from "./attendee-import-dialog";
import { KitConfirmDialog } from "./kit-feedback";

const dateAdded = (value?: string) =>
  value
    ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value))
    : "Initial Setup";

export function AttendeesTab() {
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<HimtiKitAttendee | null>(null);
  const notify = useNotification();

  const { data: attendees = [], isLoading, isError, error, isFetching, refetch } = useGetHimtiKitAttendees();
  const addMutation = useAddHimtiKitAttendees();
  const deleteMutation = useDeleteHimtiKitAttendee();

  const filteredAttendees = useMemo(() => {
    if (!search.trim()) return attendees;
    const q = search.toLowerCase().trim();
    return attendees.filter(
      (item) => item.name.toLowerCase().includes(q) || item.nim.toLowerCase().includes(q)
    );
  }, [attendees, search]);

  const handleImportSubmit = async (payload: CreateHimtiKitAttendeeInput[]) => {
    const { totalCreated, totalUpdated } = await addMutation.mutateAsync(payload);
    notify(`Added ${totalCreated} and updated ${totalUpdated} authorized students.`);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    await deleteMutation.mutateAsync(deleteTarget.id);
    notify(`Removed ${deleteTarget.name} from authorized attendees.`);
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:max-w-md">
          <SearchField
            id="attendee-search"
            label="Search attendees"
            placeholder="Search by student name or NIM..."
            value={search}
            onChange={setSearch}
            className="relative w-full"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
          <Badge
            variant={isError ? "destructive" : "secondary"}
            className="px-3 py-1.5 text-xs font-semibold gap-1.5"
          >
            <UsersRound className="h-3.5 w-3.5" />
            {isError ? (
              <span>Unavailable</span>
            ) : (
              <span className="whitespace-nowrap">
                {isLoading ? "..." : attendees.length} <span className="max-sm:hidden">Authorized </span>Students
              </span>
            )}
          </Badge>

          <Button size="sm" onClick={() => setDialogOpen(true)} className="gap-1.5">
            <Plus className="h-4 w-4" />
            <span>Add / Import Attendees</span>
          </Button>
        </div>
      </div>

      {/* Main Table Content */}
      <Container className="overflow-hidden p-0">
        {isLoading ? (
          <div className="space-y-2 p-6">
            {[1, 2, 3, 4, 5].map((idx) => (
              <Skeleton key={idx} className="h-12 w-full rounded-lg" />
            ))}
          </div>
        ) : isError ? (
          <ErrorState
            title="Could not load the attendee records."
            description={backendMessage(error, "Check your connection and try again.")}
            onRetry={refetch}
            isRetrying={isFetching}
          />
        ) : filteredAttendees.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={UserCheck}
              title="No eligible attendees found"
              description={
                search
                  ? "No student matches your search query."
                  : "No students have been authorized yet. Click 'Add / Import Attendees' to upload NIMs."
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/30 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3.5 sm:px-6">
                    NIM<span className="max-sm:hidden"> (Student Identifier)</span>
                  </th>
                  <th className="px-2 py-3.5 sm:px-6">Student Name</th>
                  <th className="px-6 py-3.5 max-sm:hidden">Authorized Status</th>
                  <th className="px-6 py-3.5 max-sm:hidden">Date Added</th>
                  <th className="py-3.5 pl-2 pr-4 text-right sm:px-6">
                    <span className="max-sm:sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-card">
                {filteredAttendees.map((student) => (
                  <tr
                    key={student.id}
                    className="transition-colors hover:bg-muted/20"
                  >
                    <td className="whitespace-nowrap px-4 py-4 align-top font-mono sm:px-6 sm:align-middle font-medium text-foreground">
                      {student.nim}
                    </td>
                    <td className="px-2 py-4 font-medium text-foreground [overflow-wrap:anywhere] sm:px-6">
                      {student.name}
                      <span className="block text-xs font-normal text-muted-foreground sm:hidden">
                        Added {dateAdded(student.createdAt)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 max-sm:hidden">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-semantic-success-background px-2.5 py-0.5 text-xs font-medium text-semantic-success">
                        <span className="h-1.5 w-1.5 rounded-full bg-semantic-success" />
                        Eligible
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-xs text-muted-foreground max-sm:hidden">
                      {dateAdded(student.createdAt)}
                    </td>
                    <td className="whitespace-nowrap py-2 pl-2 pr-4 text-right sm:px-6">
                      <IconButton
                        tone="danger"
                        label={`Remove access for ${student.name}`}
                        onClick={() => setDeleteTarget(student)}
                      >
                        <Trash2 />
                      </IconButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Container>

      {/* Import / Add Modal */}
      <AttendeeImportDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSubmit={handleImportSubmit}
        isLoading={addMutation.isPending}
        existingAttendees={attendees}
      />

      <KitConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Revoke attendee access?"
        description={`Are you sure you want to remove "${deleteTarget?.name}" (${deleteTarget?.nim})? This student will no longer be able to pass through the public HIMTI-KIT gate.`}
        confirmLabel="Remove Access"
        pendingLabel="Removing..."
        failure="Could not remove this attendee. Check your connection and try again."
      />
    </div>
  );
}
