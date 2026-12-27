import "./education-dialog.css";
import { useEffect, useState, type FormEvent } from "react";
import { Megaphone } from "lucide-react";

import {
  useGetEducationAnnouncement,
  useUpdateEducationAnnouncement,
} from "@/api/education/queries";
import { backendMessage, useNotification } from "@/components/notification";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

const isValidHttpsUrl = (value: string) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
};

export function EducationAnnouncementButton() {
  const notify = useNotification();
  const { data: announcement, isLoading, isError, refetch } =
    useGetEducationAnnouncement();
  const updateMutation = useUpdateEducationAnnouncement();

  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [link, setLink] = useState("");
  const [active, setActive] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!open || !announcement) return;
    setText(announcement.text ?? "");
    setLink(announcement.link ?? "");
    setActive(Boolean(announcement.active));
    setFormError("");
  }, [open, announcement]);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (updateMutation.isPending) return;

    const trimmedText = text.trim();
    const trimmedLink = link.trim();

    if (active && !trimmedText) {
      setFormError("Enter announcement text before activating the banner.");
      document.getElementById("announcement-text")?.focus();
      return;
    }

    if (trimmedLink && !isValidHttpsUrl(trimmedLink)) {
      setFormError("Announcement link must be a valid HTTPS URL.");
      document.getElementById("announcement-link")?.focus();
      return;
    }

    setFormError("");
    try {
      await updateMutation.mutateAsync({
        text: trimmedText,
        link: trimmedLink,
        active,
      });
      notify("Hero announcement updated.", "success");
      setOpen(false);
    } catch (cause) {
      setFormError(
        backendMessage(
          cause,
          "Could not save hero announcement. Please try again.",
        ),
      );
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="h-10 gap-2"
        onClick={() => setOpen(true)}
      >
        <Megaphone aria-hidden="true" className="size-4" />
        <span>
          <span className="max-sm:sr-only">Hero </span>Announcement
        </span>
        {announcement && (
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
              announcement.active
                ? "bg-semantic-success-background text-semantic-success"
                : "bg-muted text-muted-foreground"
            }`}
          >
            {announcement.active ? "Active" : "Off"}
          </span>
        )}
      </Button>

      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (!updateMutation.isPending) setOpen(nextOpen);
        }}
      >
        <DialogContent className="education-dialog max-w-lg">
          <DialogHeader className="education-heading">
            <DialogTitle>Hero Announcement</DialogTitle>
            <DialogDescription>
              Configure the announcement banner shown on the public Education
              hero section.
            </DialogDescription>
          </DialogHeader>
          <div className="education-body">
            {isLoading ? (
              <p role="status" className="py-4 text-sm text-muted-foreground">
                Loading announcement...
              </p>
            ) : isError ? (
              <div role="alert" className="space-y-3 py-4">
                <p className="text-sm text-destructive">
                  Could not load the current announcement.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void refetch()}
                >
                  Retry
                </Button>
              </div>
            ) : (
              <form onSubmit={(event) => void save(event)} className="space-y-4">
                <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
                  <div>
                    <Label htmlFor="announcement-active">
                      Show hero announcement
                    </Label>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Display this banner on the public Education homepage.
                    </p>
                  </div>
                  <Switch
                    id="announcement-active"
                    checked={active}
                    onCheckedChange={setActive}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="announcement-text">Announcement text</Label>
                  <Input
                    id="announcement-text"
                    value={text}
                    aria-describedby={formError ? "announcement-error" : undefined}
                    maxLength={255}
                    onChange={(event) => setText(event.target.value)}
                    placeholder="e.g. Responsi registration is open!"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="announcement-link">Link (HTTPS)</Label>
                  <Input
                    id="announcement-link"
                    type="url"
                    inputMode="url"
                    value={link}
                    aria-describedby={formError ? "announcement-error" : undefined}
                    maxLength={2048}
                    onChange={(event) => setLink(event.target.value)}
                    placeholder="https://example.com/register"
                  />
                  <p className="text-xs text-muted-foreground">
                    Must start with https:// when provided.
                  </p>
                </div>

                {formError && (
                  <p id="announcement-error" role="alert" className="text-sm text-destructive">
                    {formError}
                  </p>
                )}

                <div className="education-actions">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={updateMutation.isPending}
                    onClick={() => setOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={updateMutation.isPending}>
                    {updateMutation.isPending ? "Saving..." : "Save announcement"}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
