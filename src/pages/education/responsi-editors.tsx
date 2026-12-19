import "./education-dialog.css";
import { useGetUsers } from "@/api/rbac/queries";
import { useEffect, useRef, useState } from "react";
import {
  useAssignResponsiEditors,
  useGetResponsiEditorCandidates,
} from "@/api/education/queries";
import { backendMessage, useNotification } from "@/components/notification";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ResponsiEditorCandidate } from "@/types/education";

export default function ResponsiEditors({
  id,
  editors,
  canSearchUsers,
  onClose,
}: {
  id: string;
  canSearchUsers: boolean;
  editors: ResponsiEditorCandidate[];
  onClose: () => void;
}) {
  const searchInput = useRef<HTMLInputElement>(null);
  const [selected, setSelected] = useState(editors);
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(input.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [input]);

  const users = useGetUsers(
    { page: 1, limit: 20, status: "ACTIVE", search: search || undefined },
    canSearchUsers,
  );
  const education = useGetResponsiEditorCandidates(canSearchUsers ? "" : search);
  const candidates = canSearchUsers ? users : education;
  const results = canSearchUsers ? users.data?.data : education.data;
  const waiting = input.trim() !== search || candidates.isFetching;
  const available = results?.filter(
    (person) => !selected.some(({ id }) => id === person.id),
  );
  const assign = useAssignResponsiEditors();
  const notify = useNotification();
  const [error, setError] = useState("");

  const save = async () => {
    setError("");
    try {
      await assign.mutateAsync({ id, editorIds: selected.map((person) => person.id) });
      notify("Editor assignments saved.", "success");
      onClose();
    } catch (cause) {
      setError(backendMessage(cause, "Failed to save editor assignments."));
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !assign.isPending && onClose()}>
      <DialogContent
        className="education-dialog max-w-xl"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          searchInput.current?.focus();
        }}
      >
        <DialogHeader className="education-heading">
          <DialogTitle>Assign editors</DialogTitle>
          <DialogDescription>Choose active users who can edit this summary.</DialogDescription>
        </DialogHeader>
        <div className="education-body">
          <ul className="divide-y rounded-lg border border-border empty:hidden" aria-label="Assigned editors">
            {selected.map((person) => (
              <li key={person.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm hover:bg-muted/40">
                <span className="min-w-0 break-words">
                  {person.name}
                  {person.email && <span className="block text-xs text-muted-foreground">{person.email}</span>}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={assign.isPending}
                  aria-label={`Remove ${person.name}`}
                  onClick={() => setSelected(selected.filter(({ id }) => id !== person.id))}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
          <label className="mt-4 block text-sm font-medium" htmlFor="editor-search">
            {canSearchUsers ? "Search by name or email" : "Search by name"}
          </label>
          <Input
            ref={searchInput}
            id="editor-search"
            className="mt-2"
            placeholder={canSearchUsers ? "Name or email" : "Enter at least two characters"}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            maxLength={100}
          />
          {waiting && <p role="status" className="mt-2 text-sm">Searching...</p>}
          {candidates.isError && <p role="alert" className="mt-2 text-sm text-destructive">Search failed. Try again.</p>}
          {!waiting && available?.length === 0 && <p role="status" className="mt-2 text-sm">No more matching users.</p>}
          <ul className="mt-3 divide-y rounded-lg border border-border empty:hidden" aria-label="Editor search results">
            {!waiting && available?.map((person) => (
              <li key={person.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm hover:bg-muted/40">
                <span className="min-w-0 break-words">
                  {person.name}
                  {person.email && <span className="block text-xs text-muted-foreground">{person.email}</span>}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={assign.isPending}
                  aria-label={`Add ${person.name}`}
                  onClick={() => setSelected([...selected, person])}
                >
                  Add
                </Button>
              </li>
            ))}
          </ul>
          {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
          <div className="education-actions mt-5">
            <Button className="w-full sm:w-auto" disabled={assign.isPending} onClick={save}>
              {assign.isPending ? "Saving..." : "Save assignments"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
