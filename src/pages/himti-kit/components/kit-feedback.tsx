import { useState } from "react";
import type { ReactNode } from "react";
import { AlertCircle, ExternalLink } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { getSafeHttpUrl, invalidLinkMessage } from "@/utils/http-url";
import { kitError } from "../kit-error";

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex shrink-0 items-start gap-2 rounded-lg border border-semantic-danger-border bg-semantic-danger-background p-3 text-xs text-semantic-danger"
    >
      <AlertCircle aria-hidden="true" className="mt-px h-4 w-4 shrink-0" />
      <span className="min-w-0 [overflow-wrap:anywhere]">{message}</span>
    </div>
  );
}

/** Opens a saved link. Older ones may hold any kind of address, so unsafe ones only show why. */
export function KitLink({ url, label }: { url: string; label: string }) {
  const safeUrl = getSafeHttpUrl(url);
  if (!safeUrl) return <p className="text-xs text-muted-foreground">{invalidLinkMessage()}</p>;
  return (
    <a
      href={safeUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
    >
      <span>{label}</span>
      <ExternalLink className="h-3 w-3" />
    </a>
  );
}

/** Dialog intro. Very short screens need the room for the form itself. */
export function KitDialogDescription({ children }: { children: ReactNode }) {
  return <DialogDescription className="[@media(max-height:640px)]:sr-only">{children}</DialogDescription>;
}

interface KitDialogFooterProps {
  error: string | null;
  note?: string | null;
  submitLabel: string;
  isLoading?: boolean;
  disabled?: boolean;
  onCancel: () => void;
}

/** Fixed bottom of a KIT form, so the error and buttons stay in view while the fields scroll. */
export function KitDialogFooter({ error, note, submitLabel, isLoading, disabled, onCancel }: KitDialogFooterProps) {
  return (
    <div className="shrink-0 space-y-3 border-t border-border pt-4">
      <FormError message={error} />
      <DialogFooter className="flex-row flex-wrap items-center justify-end">
        {note && <span className="mr-auto text-[11px] text-muted-foreground max-sm:w-full">{note}</span>}
        <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" className="max-sm:flex-1" disabled={isLoading || disabled}>
          {isLoading ? "Saving..." : submitLabel}
        </Button>
      </DialogFooter>
    </div>
  );
}

interface KitConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  title: string;
  description: string;
  confirmLabel: string;
  pendingLabel: string;
  failure: string;
}

/** Confirmation that stays open, with the reason, when the action fails. */
export function KitConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  pendingLabel,
  failure,
}: KitConfirmDialogProps) {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    setError(null);
    onClose();
  };

  const confirm = async () => {
    setIsPending(true);
    setError(null);
    try {
      await onConfirm();
      close();
    } catch (cause) {
      setError(kitError(cause, failure).message);
    } finally {
      setIsPending(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && !isPending && close()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription className="[overflow-wrap:anywhere]">{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <FormError message={error} />
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            onClick={(event) => {
              // Radix would close the dialog before the server answers.
              event.preventDefault();
              confirm();
            }}
          >
            {isPending ? pendingLabel : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
