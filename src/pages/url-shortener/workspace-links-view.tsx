import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  Copy,
  Link2,
  Link2Off,
  Paperclip,
  Pencil,
  Plus,
  QrCode,
  UserRound,
} from "lucide-react";

import {
  useArchiveWorkspace,
  useAttachWorkspaceLink,
  useCreateWorkspaceLink,
  useDeactivateWorkspaceLink,
  useLinkWorkspace,
  useUpdateWorkspaceLink,
  useUpdateWorkspace,
  useWorkspaceLinks,
} from "@/api/link-workspaces/queries";
import { useGetMe } from "@/api/auth/queries";
import { useGetUrlList } from "@/api/url-shortener/queries";
import {
  Container,
  EmptyState,
  PageLayout,
  PaginationFooter,
  SearchField,
} from "@/components/Utils";
import { useNotification } from "@/components/notification";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { shortLinkConfig } from "@/config/runtime";
import {
  canEditWorkspaceLinks,
  canManageWorkspace,
  getWorkspaceRole,
  type WorkspaceLink,
} from "@/types/link-workspace";
import {
  useCopyLink,
  usePressOnce,
  useReturnFocus,
} from "@/hooks/url-shortener";
import { formatUrlCreatedAt, linkErrorMessage } from "@/utils/url-shortener";
import { QRCodeDialog } from ".";
import { ConfirmDialog } from "./confirm-dialog";
import {
  paginationClass,
  scrollableDialog,
  workspaceActionsClass,
} from "./layout-classes";
import { LinkFormDialog } from "./link-form-dialog";
import { LoadError } from "./load-error";
import { WorkspaceMembers } from "./workspace-members";

const PAGE_SIZE = 10;
const ATTACH_PAGE_SIZE = 20;

export function WorkspaceLinksView({
  workspaceId,
  workspaceSwitcher,
}: {
  workspaceId: string;
  workspaceSwitcher: ReactNode;
}) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const [editing, setEditing] = useState<WorkspaceLink | null>(null);
  const [deactivating, setDeactivating] = useState<WorkspaceLink | null>(null);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [workspaceFormOpen, setWorkspaceFormOpen] = useState(false);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const { copiedUrl, copy } = useCopyLink();
  const notify = useNotification();

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedSearch(search.trim()),
      350,
    );
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
    setSearch("");
    setEditing(null);
  }, [workspaceId]);

  const workspace = useLinkWorkspace(workspaceId);
  const links = useWorkspaceLinks(workspaceId);
  const me = useGetMe();
  const deactivate = useDeactivateWorkspaceLink(workspaceId);
  const archive = useArchiveWorkspace(workspaceId);
  const createLink = useCreateWorkspaceLink(workspaceId);
  const updateLink = useUpdateWorkspaceLink(workspaceId);
  const current = workspace.data;
  const isAdmin = me.data?.roles.includes("Admin") ?? false;
  const role = current ? getWorkspaceRole(current, me.data?.id) : undefined;
  const canManage = canManageWorkspace(role, isAdmin);
  const canEditLinks = canEditWorkspaceLinks(role, isAdmin);
  const filteredLinks = (links.data ?? []).filter((link) => {
    const query = debouncedSearch.toLowerCase();
    return (
      !query ||
      link.url.shortCode.toLowerCase().includes(query) ||
      link.url.originalUrl.toLowerCase().includes(query)
    );
  });
  const totalPages = Math.max(1, Math.ceil(filteredLinks.length / PAGE_SIZE));
  useEffect(() => {
    // Deactivating the last link of the last page would leave it empty.
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);
  const visibleLinks = filteredLinks.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE,
  );

  return (
    <PageLayout
      icon={Link2}
      title={current?.name ?? "Link workspace"}
      actions={<div className={workspaceActionsClass}>{workspaceSwitcher}</div>}
    >
      {!current && workspace.isError ? (
        <LoadError
          message="This workspace could not be loaded."
          isRetrying={workspace.isFetching}
          onRetry={workspace.refetch}
        />
      ) : !current ? (
        <p className="text-sm text-muted-foreground">Loading workspace...</p>
      ) : (
        <div className="grid min-w-0 grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-6">
            <section className="relative overflow-hidden rounded-xl border border-brand-secondary-2 bg-card p-5 shadow-sm">
              <div className="absolute inset-y-0 right-0 w-40 bg-gradient-to-l from-blue-50 to-transparent" />
              <div className="relative flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="mb-2 flex items-center gap-2">
                    <BriefcaseBusiness className="h-5 w-5 text-primary" />
                    <span className="rounded-full bg-primary/10 px-2 py-1 text-xs font-bold text-primary">
                      {isAdmin && !role ? "ADMIN" : (role ?? "MEMBER")}
                    </span>
                  </div>
                  <h2 className="text-xl font-bold [overflow-wrap:anywhere]">
                    {current.name}
                  </h2>
                  <p className="mt-1 max-w-2xl [overflow-wrap:anywhere] text-sm text-muted-foreground">
                    {current.description ||
                      "A shared home for your team's short links."}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {canEditLinks && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setAttachOpen(true)}
                    >
                      <Paperclip /> Attach personal
                    </Button>
                  )}
                  {canEditLinks && (
                    <Button
                      size="sm"
                      onClick={() => {
                        setEditing(null);
                        setFormOpen(true);
                      }}
                    >
                      <Plus /> Create link
                    </Button>
                  )}
                </div>
              </div>
            </section>

            <Container>
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold">
                    Shared links{links.data && ` (${links.data.length})`}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Everyone in this workspace can access these links.
                  </p>
                </div>
                {canManage && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setWorkspaceFormOpen(true)}
                    >
                      Edit workspace
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => {
                        archive.reset();
                        setArchiveOpen(true);
                      }}
                    >
                      Archive
                    </Button>
                  </div>
                )}
              </div>
              <SearchField
                id="workspace-link-search"
                label="Search workspace links"
                placeholder="Search by short code or target URL..."
                value={search}
                onChange={(value) => {
                  setSearch(value);
                  setPage(1);
                }}
              />
              {links.isLoading ? (
                <p className="text-sm text-muted-foreground">
                  Loading links...
                </p>
              ) : !links.data ? (
                <LoadError
                  message="Links could not be loaded."
                  isRetrying={links.isFetching}
                  onRetry={links.refetch}
                />
              ) : !visibleLinks.length ? (
                <EmptyState
                  icon={Link2}
                  title={
                    debouncedSearch
                      ? "No links match your search"
                      : "No shared links yet"
                  }
                  description={
                    debouncedSearch
                      ? "Try another short code or target URL."
                      : canEditLinks
                        ? "Create a link or attach one you own."
                        : "Links added to this workspace will appear here."
                  }
                />
              ) : (
                <div>
                  {visibleLinks.map((link) => {
                    const shortUrl = shortLinkConfig.buildShortUrl(
                      link.url.shortCode,
                    );
                    return (
                      <article
                        key={link.id}
                        className="-mx-5 flex min-w-0 max-w-[calc(100%+2.5rem)] items-start justify-between gap-3 border-t border-border px-5 py-4 first:border-t-0 max-sm:flex-col max-sm:gap-4"
                      >
                        <div className="min-w-0 flex-1 space-y-2 max-sm:w-full">
                          <p className="break-all whitespace-normal font-semibold">
                            {shortUrl}
                          </p>
                          <p className="flex min-w-0 items-start gap-2 text-sm text-muted-foreground">
                            <ArrowRight className="mt-0.5 h-4 w-4 shrink-0" />
                            <span className="min-w-0 flex-1 break-all whitespace-normal">
                              {link.url.originalUrl}
                            </span>
                          </p>
                          <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <CalendarDays className="h-4 w-4" />{" "}
                              {formatUrlCreatedAt(link.createdAt)}
                            </span>
                            <span className="flex items-center gap-1">
                              <UserRound className="h-4 w-4" />{" "}
                              {link.creator?.name ?? "Unknown"}
                            </span>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <IconButton
                            label={
                              copiedUrl === shortUrl
                                ? "Link copied"
                                : "Copy short link"
                            }
                            tone="primary"
                            onClick={() => copy(shortUrl)}
                          >
                            {copiedUrl === shortUrl ? <Check /> : <Copy />}
                          </IconButton>
                          <IconButton
                            label="Generate QR code"
                            tone="primary"
                            onClick={() => setQrUrl(shortUrl)}
                          >
                            <QrCode />
                          </IconButton>
                          {canEditLinks && (
                            <IconButton
                              label="Edit link"
                              tone="primary"
                              onClick={() => {
                                setEditing(link);
                                setFormOpen(true);
                              }}
                            >
                              <Pencil />
                            </IconButton>
                          )}
                          {canEditLinks && (
                            <IconButton
                              label="Deactivate link"
                              tone="danger"
                              onClick={() => {
                                deactivate.reset();
                                setDeactivating(link);
                              }}
                            >
                              <Link2Off />
                            </IconButton>
                          )}
                        </div>
                      </article>
                    );
                  })}
                  {totalPages > 1 && (
                    <div className={paginationClass}>
                      <PaginationFooter
                        label={`Page ${page} of ${totalPages}`}
                        page={page}
                        totalPages={totalPages}
                        onPageChange={setPage}
                      />
                    </div>
                  )}
                </div>
              )}
            </Container>
          </div>
          <WorkspaceMembers
            workspace={current}
            canManage={canManage}
            currentUserId={me.data?.id}
            canSearchUsers={
              me.data?.permissions.includes("manage_users") ?? false
            }
          />
        </div>
      )}

      {formOpen && (
        <LinkFormDialog
          title={editing ? "Edit shared link" : "Create shared link"}
          description="This link is available to everyone in the workspace."
          submitLabel={editing ? "Save changes" : "Create link"}
          initial={editing?.url}
          onSubmit={async (values) => {
            if (editing) {
              await updateLink.mutateAsync({ id: editing.id, ...values });
              notify("Link updated.");
            } else {
              await createLink.mutateAsync(values);
              notify("Link created.");
            }
          }}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
        />
      )}
      {current && workspaceFormOpen && (
        <WorkspaceFormDialog
          workspace={current}
          onClose={() => setWorkspaceFormOpen(false)}
        />
      )}
      {attachOpen && (
        <AttachLinkDialog
          workspaceId={workspaceId}
          onClose={() => setAttachOpen(false)}
        />
      )}
      <QRCodeDialog url={qrUrl} onClose={() => setQrUrl(null)} />
      <ConfirmDialog
        open={archiveOpen}
        title="Archive workspace?"
        description="Archived workspaces cannot be edited and will leave the active workspace list."
        confirmLabel="Archive"
        pendingLabel="Archiving..."
        variant="destructive"
        isPending={archive.isPending}
        error={
          archive.isError
            ? linkErrorMessage(
                archive.error,
                "The workspace could not be archived. Please try again.",
              )
            : null
        }
        onConfirm={() =>
          archive.mutate(undefined, {
            onSuccess: () => {
              setArchiveOpen(false);
              notify("Workspace archived.");
            },
          })
        }
        onClose={() => setArchiveOpen(false)}
      />
      <ConfirmDialog
        open={!!deactivating}
        title="Deactivate shared link?"
        description="The short URL will stop redirecting. This action cannot be reversed here."
        link={deactivating?.url}
        confirmLabel="Deactivate"
        pendingLabel="Deactivating..."
        variant="delete"
        isPending={deactivate.isPending}
        error={
          deactivate.isError
            ? linkErrorMessage(
                deactivate.error,
                "The link could not be deactivated. Please try again.",
              )
            : null
        }
        onConfirm={() =>
          deactivating &&
          deactivate.mutate(deactivating.id, {
            onSuccess: () => {
              setDeactivating(null);
              notify("Link deactivated.");
            },
          })
        }
        onClose={() => setDeactivating(null)}
      />
    </PageLayout>
  );
}

function WorkspaceFormDialog({
  workspace,
  onClose,
}: {
  workspace: { id: string; name: string; description: string | null };
  onClose: () => void;
}) {
  const [name, setName] = useState(workspace.name);
  const [description, setDescription] = useState(workspace.description ?? "");
  const update = useUpdateWorkspace(workspace.id);
  const returnFocus = useReturnFocus();
  const pressOnce = usePressOnce(update.isPending);

  const notify = useNotification();

  return (
    <Dialog
      open
      onOpenChange={(next) => !next && !update.isPending && onClose()}
    >
      <DialogContent
        {...returnFocus}
        className={`${scrollableDialog} sm:max-w-[480px]`}
      >
        <DialogHeader>
          <DialogTitle>Edit workspace</DialogTitle>
          <DialogDescription>
            Update the shared workspace details.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!name.trim()) return;
            pressOnce(() =>
              update.mutate(
                { name: name.trim(), description: description.trim() || null },
                {
                  onSuccess: () => {
                    notify("Workspace updated.");
                    onClose();
                  },
                },
              ),
            );
          }}
        >
          <div>
            <Label htmlFor="edit-workspace-name" className="mb-2">
              Name
            </Label>
            <Input
              id="edit-workspace-name"
              required
              maxLength={255}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                update.reset();
              }}
            />
          </div>
          <div>
            <Label htmlFor="edit-workspace-description" className="mb-2">
              Description
            </Label>
            <Input
              id="edit-workspace-description"
              maxLength={5000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>
          {update.isError && (
            <p role="alert" className="text-sm text-semantic-danger">
              {linkErrorMessage(
                update.error,
                "The workspace could not be updated. Please try again.",
              )}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={update.isPending}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={!name.trim() || update.isPending}>
              {update.isPending ? "Saving..." : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AttachLinkDialog({
  workspaceId,
  onClose,
}: {
  workspaceId: string;
  onClose: () => void;
}) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const notify = useNotification();
  const attach = useAttachWorkspaceLink(workspaceId);
  const returnFocus = useReturnFocus();
  const pressOnce = usePressOnce(attach.isPending);
  const personalLinks = useGetUrlList({
    page,
    limit: ATTACH_PAGE_SIZE,
    search: debouncedSearch,
  });
  const links = personalLinks.data?.data ?? [];
  const loadedPages = personalLinks.data?.meta.totalPages;
  // Kept while the next page loads, so the page buttons stay in place.
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    if (loadedPages !== undefined) setTotalPages(loadedPages);
  }, [loadedPages]);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedSearch(search.trim()),
      350,
    );
    return () => window.clearTimeout(timer);
  }, [search]);

  return (
    <Dialog
      open
      onOpenChange={(next) => !next && !attach.isPending && onClose()}
    >
      <DialogContent
        {...returnFocus}
        className={`${scrollableDialog} sm:max-w-[560px]`}
      >
        <DialogHeader>
          <DialogTitle>Attach a personal link</DialogTitle>
          <DialogDescription>
            Only links you own are eligible. Attaching makes the link shared
            with this workspace.
          </DialogDescription>
        </DialogHeader>
        <SearchField
          id="attach-link-search"
          label="Search your links"
          placeholder="Search by short code or target URL..."
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          className="relative w-full"
        />
        {personalLinks.isError && !personalLinks.data ? (
          <LoadError
            message="Your links could not be loaded."
            isRetrying={personalLinks.isFetching}
            onRetry={personalLinks.refetch}
          />
        ) : (
          <div className="h-80 max-h-[45dvh] divide-y divide-border overflow-y-auto rounded-lg border border-border">
            {personalLinks.isLoading ? (
              <p className="p-4 text-sm text-muted-foreground">
                Loading your links...
              </p>
            ) : links.length ? (
              links.map((link) => (
                <div key={link.id} className="flex items-center gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="break-all text-sm font-semibold">
                      {shortLinkConfig.buildShortUrl(link.shortCode)}
                    </p>
                    <p className="line-clamp-2 break-all text-xs text-muted-foreground">
                      {link.originalUrl}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={`Attach ${link.shortCode}`}
                    disabled={attach.isPending}
                    onClick={() =>
                      pressOnce(() =>
                        attach.mutate(link.id, {
                          onSuccess: () => {
                            notify("Link attached.");
                            onClose();
                          },
                        }),
                      )
                    }
                  >
                    {attach.isPending && attach.variables === link.id
                      ? "Attaching..."
                      : "Attach"}
                  </Button>
                </div>
              ))
            ) : (
              <p className="p-4 text-sm text-muted-foreground">
                {debouncedSearch
                  ? "No links match your search."
                  : "No active personal links are available."}
              </p>
            )}
          </div>
        )}
        {totalPages > 1 && (
          <div className="flex items-center justify-between gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </Button>
            <p className="text-sm text-muted-foreground" aria-live="polite">
              Page {page} of {totalPages}
            </p>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        )}
        {attach.isError && (
          <p role="alert" className="text-sm text-semantic-danger">
            {linkErrorMessage(
              attach.error,
              "This link could not be attached. Please try again.",
              "This link already belongs to a workspace.",
            )}
          </p>
        )}
        <DialogFooter>
          <Button
            variant="outline"
            disabled={attach.isPending}
            onClick={onClose}
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
