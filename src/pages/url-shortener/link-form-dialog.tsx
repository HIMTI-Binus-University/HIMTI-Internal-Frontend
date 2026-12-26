import { useRef, useState } from "react";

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
import { useReturnFocus } from "@/hooks/url-shortener";
import { shortLinkConfig } from "@/config/runtime";
import {
  getLinkFormErrors,
  toTargetUrl,
  validateLinkForm,
  type LinkFormErrors,
} from "@/utils/url-shortener";
import { scrollableDialog } from "./layout-classes";

type LinkFormValues = { originalUrl: string; shortCode: string };

/** Mount it only while open, so it always starts without old values or errors. */
export function LinkFormDialog({
  title,
  description,
  submitLabel,
  initial,
  onSubmit,
  onClose,
}: {
  title: string;
  description: string;
  submitLabel: string;
  initial?: LinkFormValues;
  onSubmit: (values: LinkFormValues) => Promise<unknown>;
  onClose: () => void;
}) {
  const [originalUrl, setOriginalUrl] = useState(initial?.originalUrl ?? "");
  const [shortCode, setShortCode] = useState(initial?.shortCode ?? "");
  const [errors, setErrors] = useState<LinkFormErrors>({});
  const [isPending, setIsPending] = useState(false);
  const returnFocus = useReturnFocus();
  const submitting = useRef(false);
  const targetRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  const showErrors = (next: LinkFormErrors) => {
    setErrors(next);
    if (next.originalUrl) targetRef.current?.focus();
    else if (next.shortCode) codeRef.current?.focus();
  };

  const submit = async () => {
    if (submitting.current) return;
    const values = {
      originalUrl: toTargetUrl(originalUrl),
      shortCode: shortLinkConfig.toEditableShortCode(shortCode),
    };
    const invalid = validateLinkForm(values);
    if (Object.keys(invalid).length) return showErrors(invalid);

    submitting.current = true;
    setIsPending(true);
    setErrors({});
    try {
      await onSubmit(values);
      onClose();
    } catch (cause) {
      showErrors(getLinkFormErrors(cause));
    } finally {
      submitting.current = false;
      setIsPending(false);
    }
  };

  return (
    <Dialog open onOpenChange={(next) => !next && !isPending && onClose()}>
      <DialogContent
        {...returnFocus}
        className={`${scrollableDialog} sm:max-w-[480px]`}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <div>
            <Label htmlFor="link-target" className="mb-2">
              Target link
            </Label>
            <Input
              ref={targetRef}
              id="link-target"
              type="text"
              inputMode="url"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="www.example.com"
              value={originalUrl}
              aria-invalid={!!errors.originalUrl}
              aria-describedby={
                errors.originalUrl ? "link-target-error" : undefined
              }
              onChange={(event) => {
                setOriginalUrl(event.target.value);
                setErrors((prev) => ({ ...prev, originalUrl: "", form: "" }));
              }}
              className={errors.originalUrl ? "border-semantic-danger" : ""}
            />
            {errors.originalUrl && (
              <p
                id="link-target-error"
                role="alert"
                className="mt-2 text-sm text-semantic-danger"
              >
                {errors.originalUrl}
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="link-code" className="mb-2">
              Short link
            </Label>
            <div
              className={`flex overflow-hidden rounded-lg border focus-within:border-primary focus-within:ring-2 focus-within:ring-ring/20 ${
                errors.shortCode ? "border-semantic-danger" : "border-input"
              }`}
            >
              <span className="flex min-w-0 max-w-full shrink items-center truncate whitespace-nowrap bg-muted px-3 text-sm font-semibold text-muted-foreground max-md:hidden">
                {shortLinkConfig.displayPrefix}
              </span>
              <Input
                ref={codeRef}
                id="link-code"
                type="text"
                autoCapitalize="none"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                placeholder="event2026"
                value={shortCode}
                aria-invalid={!!errors.shortCode}
                aria-describedby={
                  errors.shortCode ? "link-code-error" : undefined
                }
                onChange={(event) => {
                  setShortCode(event.target.value);
                  setErrors((prev) => ({ ...prev, shortCode: "", form: "" }));
                }}
                className="flex-1 rounded-none border-0 focus-visible:ring-0"
              />
            </div>
            {errors.shortCode && (
              <p
                id="link-code-error"
                role="alert"
                className="mt-2 text-sm text-semantic-danger"
              >
                {errors.shortCode}
              </p>
            )}
            {/* The prefix does not fit beside the field on phones. */}
            <p className="mt-2 break-all text-xs text-muted-foreground md:hidden">
              {shortLinkConfig.buildShortUrl(
                shortLinkConfig.toEditableShortCode(shortCode),
              )}
            </p>
          </div>

          {errors.form && (
            <p role="alert" className="text-sm text-semantic-danger">
              {errors.form}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
