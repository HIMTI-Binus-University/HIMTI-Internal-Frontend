import { useState, useEffect } from "react";
import { AlertCircle } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  BINUS_IT_MAJORS,
  type CreateHimtiKitResourceInput,
  type HimtiKitResource,
} from "@/types/himti-kit";
import { kitError } from "../kit-error";
import { KitDialogDescription, KitDialogFooter } from "./kit-feedback";

interface ResourceFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (payload: CreateHimtiKitResourceInput) => Promise<void>;
  initialData?: HimtiKitResource | null;
  defaultMajor?: string;
  isLoading?: boolean;
}

const focusField = (id: string) => document.getElementById(id)?.focus();

const MAJOR_OPTIONS = BINUS_IT_MAJORS.filter((m) => m !== "All Majors") as string[];

export function ResourceFormDialog({
  open,
  onOpenChange,
  onSubmit,
  initialData,
  defaultMajor,
  isLoading,
}: ResourceFormDialogProps) {
  const [title, setTitle] = useState("");
  const [majors, setMajors] = useState<string[]>([]);
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [resourceUrl, setResourceUrl] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [isUrlTouched, setIsUrlTouched] = useState(false);

  const validateDownloadUrl = (value: string): string | null => {
    const trimmed = value.trim();
    if (!trimmed) {
      return "Download link is required.";
    }
    if (!/^https?:\/\//i.test(trimmed)) {
      return "Download link must start with http:// or https:// (e.g. https://...)";
    }
    try {
      const parsed = new URL(trimmed);
      if (!parsed.hostname || parsed.hostname.length < 3) {
        return "Please enter a valid web address.";
      }
    } catch {
      return "Please enter a valid URL.";
    }
    return null;
  };

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title);
      setMajors(initialData.majors);
      setCoverImageUrl(initialData.coverImageUrl ?? "");
      setResourceUrl(initialData.resourceUrl);
      setDescription(initialData.description ?? "");
    } else {
      setTitle("");
      setMajors(
        defaultMajor && MAJOR_OPTIONS.includes(defaultMajor) ? [defaultMajor] : []
      );
      setCoverImageUrl("");
      setResourceUrl("");
      setDescription("");
    }
    setError(null);
    setUrlError(null);
    setIsUrlTouched(false);
  }, [initialData, open, defaultMajor]);

  const allSelected = majors.length === MAJOR_OPTIONS.length;

  const toggleMajor = (value: string, checked: boolean) => {
    setMajors((prev) =>
      checked
        ? MAJOR_OPTIONS.filter((m) => m === value || prev.includes(m))
        : prev.filter((m) => m !== value)
    );
  };

  const handleResourceUrlChange = (value: string) => {
    setResourceUrl(value);
    if (isUrlTouched || urlError) {
      setUrlError(validateDownloadUrl(value));
    }
  };

  const handleResourceUrlBlur = () => {
    setIsUrlTouched(true);
    setUrlError(validateDownloadUrl(resourceUrl));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Title is required.");
      focusField("resource-title");
      return;
    }
    const urlValidation = validateDownloadUrl(resourceUrl);
    if (urlValidation) {
      setIsUrlTouched(true);
      setUrlError(urlValidation);
      focusField("resource-url");
    }
    setError(majors.length === 0 ? "Select at least one major." : null);
    if (urlValidation || majors.length === 0) {
      return;
    }

    try {
      setError(null);
      setUrlError(null);
      await onSubmit({
        title: title.trim(),
        majors,
        coverImageUrl: coverImageUrl.trim() || null,
        resourceUrl: resourceUrl.trim(),
        description: description.trim() || null,
      });
      onOpenChange(false);
    } catch (err: unknown) {
      const { message, field } = kitError(err);
      if (field === "downloadUrl") {
        setUrlError(message);
        focusField("resource-url");
      } else {
        setError(message);
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !isLoading && onOpenChange(next)}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden sm:max-w-[560px]">
        <form noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col gap-3">
          <DialogHeader>
            <DialogTitle>
              {initialData ? "Edit Learning Material" : "Add Learning Material"}
            </DialogTitle>
            <KitDialogDescription>
              Provide material details, target majors, and download link for student access.
            </KitDialogDescription>
          </DialogHeader>

          <div className="-mx-1 min-h-0 flex-1 space-y-4 overflow-y-auto px-1 py-1">
            <div className="space-y-1.5">
              <Label htmlFor="resource-title">
                Title <span className="text-destructive">*</span>
              </Label>
              <Input
                id="resource-title"
                placeholder="e.g. Data Structures & Algorithms Summary"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <fieldset className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <legend className="text-sm font-medium leading-none">
                  Majors <span className="text-destructive">*</span>
                </legend>
                <span className="text-[11px] text-muted-foreground">
                  {majors.length} of {MAJOR_OPTIONS.length} selected
                </span>
              </div>
              <div className="rounded-lg border border-border p-1">
                <label className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted">
                  <Checkbox
                    checked={allSelected ? true : majors.length > 0 ? "indeterminate" : false}
                    onCheckedChange={() => setMajors(allSelected ? [] : MAJOR_OPTIONS)}
                    aria-label="Select all majors"
                  />
                  <span className="text-sm font-medium text-foreground">Select all</span>
                </label>
                <div className="grid grid-cols-1 border-t border-border pt-1 sm:grid-cols-2">
                  {MAJOR_OPTIONS.map((m) => (
                    <label
                      key={m}
                      className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted"
                    >
                      <Checkbox
                        checked={majors.includes(m)}
                        onCheckedChange={(checked) => toggleMajor(m, checked === true)}
                      />
                      <span className="text-sm text-foreground">{m}</span>
                    </label>
                  ))}
                </div>
              </div>
            </fieldset>

            <div className="space-y-1.5">
              <Label htmlFor="resource-cover">Cover Image URL</Label>
              <Input
                id="resource-cover"
                placeholder="https://..."
                value={coverImageUrl}
                onChange={(e) => setCoverImageUrl(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="resource-url">
                Resource / Download Link URL <span className="text-destructive">*</span>
              </Label>
              <Input
                id="resource-url"
                type="url"
                placeholder="https://drive.google.com/... or direct link"
                value={resourceUrl}
                onChange={(e) => handleResourceUrlChange(e.target.value)}
                onBlur={handleResourceUrlBlur}
                aria-invalid={!!urlError}
                aria-describedby={urlError ? "resource-url-error" : undefined}
                className={
                  urlError
                    ? "border-destructive focus-visible:ring-destructive/20"
                    : ""
                }
              />
              {urlError ? (
                <p
                  id="resource-url-error"
                  role="alert"
                  className="flex items-center gap-1.5 text-xs text-destructive animate-in fade-in duration-150"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{urlError}</span>
                </p>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  Provide a valid HTTP or HTTPS link (e.g. Google Drive, OneDrive, or direct file link).
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="resource-desc">Description</Label>
              <Textarea
                id="resource-desc"
                rows={3}
                placeholder="Brief summary or context about this material..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          <KitDialogFooter
            error={error}
            submitLabel={initialData ? "Update Material" : "Create Material"}
            isLoading={isLoading}
            onCancel={() => onOpenChange(false)}
          />
        </form>
      </DialogContent>
    </Dialog>
  );
}
