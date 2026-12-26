import type { ReactNode } from "react";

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
import type { ButtonProps } from "@/components/ui/button";
import { usePressOnce, useReturnFocus } from "@/hooks/url-shortener";
import { shortLinkConfig } from "@/config/runtime";
import { scrollableDialog } from "./layout-classes";

/** Stays open while working and shows the reason when the action fails. */
export function ConfirmDialog({
  open,
  title,
  description,
  link,
  confirmLabel,
  pendingLabel,
  variant,
  isPending,
  error,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: ReactNode;
  link?: { shortCode: string; originalUrl: string } | null;
  confirmLabel: string;
  pendingLabel: string;
  variant?: ButtonProps["variant"];
  isPending: boolean;
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const returnFocus = useReturnFocus();
  const pressOnce = usePressOnce(isPending);

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !isPending) onClose();
      }}
    >
      <AlertDialogContent
        {...returnFocus}
        className={`${scrollableDialog} sm:max-w-[420px]`}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription className="[overflow-wrap:anywhere]">
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {link && (
          <div className="min-w-0 rounded-lg border border-border bg-muted/35 p-4">
            <p className="break-all text-sm font-semibold">
              {shortLinkConfig.buildShortUrl(link.shortCode)}
            </p>
            <p className="line-clamp-3 break-all text-sm text-muted-foreground">
              {link.originalUrl}
            </p>
          </div>
        )}
        {error && (
          <p role="alert" className="text-sm text-semantic-danger">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant={variant}
            disabled={isPending}
            onClick={(event) => {
              event.preventDefault();
              pressOnce(onConfirm);
            }}
          >
            {isPending ? pendingLabel : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
