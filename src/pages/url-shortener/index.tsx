import { useState, useEffect, useRef, type ReactNode } from "react";

import { DialogPresence } from "@/components/ui/presence";
import {
  PageLayout,
  Container,
  ContainerHeader,
  EmptyState,
  PaginationFooter,
  SearchField,
} from "@/components/Utils";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { useNotification } from "@/components/notification";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Copy,
  UserRound,
  Link2,
  Pencil,
  Plus,
  QrCode,
  Trash2,
} from "lucide-react";

import {
  useGetUrlList,
  useCreateUrl,
  useUpdateUrl,
  useDeleteUrl,
  useCopyLink,
  useReturnFocus,
} from "@/hooks/url-shortener";
import type { UrlItem } from "@/types/url-shortener";
import { shortLinkConfig } from "@/config/runtime";
import { formatUrlCreatedAt, linkErrorMessage } from "@/utils/url-shortener";
import qrcode from "qrcode";
import qrLogoUrl from "@/components/assets/qrlogo.png";
import { ConfirmDialog } from "./confirm-dialog";
import {
  scrollableDialog,
  workspaceActionsClass,
} from "./layout-classes";
import { LinkFormDialog } from "./link-form-dialog";
import { LoadError } from "./load-error";
import { WorkspaceLinksView } from "./workspace-links-view";
import { WorkspaceSwitcher } from "./workspace-switcher";
import { useLinkWorkspaces } from "@/api/link-workspaces/queries";

const URLS_PER_PAGE = 10;

function CreatedAt({ value }: { value?: string | null }) {
  const formattedValue = formatUrlCreatedAt(value);

  return (
    <>
      Created on{" "}
      {value && formattedValue !== "Date unavailable" ? (
        <time dateTime={value}>{formattedValue}</time>
      ) : (
        formattedValue
      )}
    </>
  );
}

// QR Code Dialog
export function QRCodeDialog({
  url,
  onClose,
}: {
  url: string | null;
  onClose: () => void;
}) {
  const [dataUrl, setDataUrl] = useState<string>("");
  const returnFocus = useReturnFocus();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!url) return;
    setDataUrl("");
    setFailed(false);
    let active = true;
    const onFail = () => active && setFailed(true);

    qrcode
      .toDataURL(url, { width: 256, margin: 2 })
      .then((qrDataUrl) => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d")!;

        const qrImg = new Image();
        qrImg.onload = () => {
          ctx.drawImage(qrImg, 0, 0, size, size);

          const logoH = size * 0.22;
          const logoW = logoH * 0.9;
          const logoX = (size - logoW) / 2;
          const logoY = (size - logoH) / 2;
          const pad = 5;
          const bgW = logoW + pad * 2;
          const bgH = logoH + pad * 2;
          const bgX = logoX - pad;
          const bgY = logoY - pad;
          const r = 6;

          // White rounded background behind logo
          ctx.fillStyle = "white";
          ctx.beginPath();
          ctx.moveTo(bgX + r, bgY);
          ctx.lineTo(bgX + bgW - r, bgY);
          ctx.quadraticCurveTo(bgX + bgW, bgY, bgX + bgW, bgY + r);
          ctx.lineTo(bgX + bgW, bgY + bgH - r);
          ctx.quadraticCurveTo(bgX + bgW, bgY + bgH, bgX + bgW - r, bgY + bgH);
          ctx.lineTo(bgX + r, bgY + bgH);
          ctx.quadraticCurveTo(bgX, bgY + bgH, bgX, bgY + bgH - r);
          ctx.lineTo(bgX, bgY + r);
          ctx.quadraticCurveTo(bgX, bgY, bgX + r, bgY);
          ctx.closePath();
          ctx.fill();

          const logoImg = new Image();
          logoImg.onload = () => {
            ctx.drawImage(logoImg, logoX, logoY, logoW, logoH);
            if (active) setDataUrl(canvas.toDataURL("image/png"));
          };
          logoImg.onerror = onFail;
          logoImg.src = qrLogoUrl;
        };
        qrImg.onerror = onFail;
        qrImg.src = qrDataUrl;
      })
      .catch(onFail);

    return () => {
      active = false;
    };
  }, [url]);

  const shortCode = url?.split("/").pop() ?? "";

  return (
    <Dialog open={!!url} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        {...returnFocus}
        className={`${scrollableDialog} sm:max-w-[340px]`}
      >
        <DialogHeader>
          <DialogTitle>QR Code</DialogTitle>
          <p className="text-sm text-muted-foreground break-all">{url}</p>
        </DialogHeader>
        <div className="flex min-h-[236px] items-center justify-center py-2">
          {dataUrl ? (
            <img src={dataUrl} alt="QR Code" width={220} height={220} />
          ) : failed ? (
            <p role="alert" className="text-sm text-semantic-danger">
              The QR code could not be created. Close this and try again.
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">Creating QR code...</p>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          {dataUrl ? (
            <Button asChild>
              <a href={dataUrl} download={`qr-${shortCode}.png`}>
                Download PNG
              </a>
            </Button>
          ) : (
            <Button disabled>Download PNG</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Url Shortener Page
const PersonalLinksPage = ({
  workspaceSwitcher,
}: {
  workspaceSwitcher: ReactNode;
}) => {
  const notify = useNotification();
  const { copiedUrl, copy } = useCopyLink();
  const createButtonRef = useRef<HTMLButtonElement>(null);
  const createdFocus = useReturnFocus(createButtonRef);
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<UrlItem | null>(null);
  const [deleting, setDeleting] = useState<UrlItem | null>(null);
  const [createdLink, setCreatedLink] = useState<UrlItem | null>(null);
  const [qrUrl, setQrUrl] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearchQuery(searchQuery.trim());
    }, 400);

    return () => window.clearTimeout(timeoutId);
  }, [searchQuery]);

  const {
    data: urlsData,
    isLoading: isLoadingUrls,
    isFetching: isFetchingUrls,
    refetch,
  } = useGetUrlList({
    page: currentPage,
    limit: URLS_PER_PAGE,
    search: debouncedSearchQuery,
  });
  const createUrl = useCreateUrl();
  const updateUrl = useUpdateUrl();
  const deleteUrl = useDeleteUrl();

  const urls = urlsData?.data || [];
  const paginationMeta = urlsData?.meta;
  const totalPages = paginationMeta?.totalPages ?? 1;
  const totalRecords = paginationMeta?.totalRecords ?? 0;
  const pageStart =
    totalRecords === 0
      ? 0
      : ((paginationMeta?.page ?? currentPage) - 1) * URLS_PER_PAGE + 1;
  const pageEnd = Math.min(
    (paginationMeta?.page ?? currentPage) * URLS_PER_PAGE,
    totalRecords,
  );

  useEffect(() => {
    if (
      paginationMeta &&
      paginationMeta.totalPages > 0 &&
      currentPage > paginationMeta.totalPages
    ) {
      setCurrentPage(paginationMeta.totalPages);
    }
  }, [currentPage, paginationMeta]);

  const createdShortUrl = createdLink
    ? shortLinkConfig.buildShortUrl(createdLink.shortCode)
    : "";

  const handleDeleteUrl = () => {
    if (!deleting) return;

    deleteUrl.mutate(
      { id: deleting.id },
      {
        onSuccess: () => {
          setDeleting(null);
          notify("Link deleted.");
        },
      },
    );
  };

  return (
    <PageLayout
      icon={Link2}
      title="URL Shortener"
      description="Create and manage links that belong to you."
      actions={
        <div className={workspaceActionsClass}>
          {workspaceSwitcher}
          <Button
            ref={createButtonRef}
            size="sm"
            className="max-sm:flex-none"
            onClick={() => setCreateOpen(true)}
          >
            <Plus />
            Create link
          </Button>
        </div>
      }
    >
      <DialogPresence>
        {createOpen && (
          <LinkFormDialog
            title="Create link"
            description="Choose the destination and the short code people will use."
            submitLabel="Create link"
            onSubmit={async (values) => {
              const created = await createUrl.mutateAsync(values);
              setCurrentPage(1);
              setCreatedLink(created);
            }}
            onClose={() => setCreateOpen(false)}
          />
        )}
      </DialogPresence>

      {/* LINK CREATION CONFIRMATION DIALOG */}
      <DialogPresence>
        {createdLink && (
          <Dialog open onOpenChange={(open) => !open && setCreatedLink(null)}>
            <DialogContent
              {...createdFocus}
              className={`${scrollableDialog} sm:max-w-[480px]`}
            >
              <DialogHeader>
                <DialogTitle>Link created</DialogTitle>
              </DialogHeader>

              <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/35 p-4">
                <div className="flex flex-row items-center justify-start gap-4 min-w-0">
                  <p className="min-w-0 flex-1 break-all text-base font-semibold">
                    {createdShortUrl}
                  </p>
                  <IconButton
                    label={
                      copiedUrl === createdShortUrl
                        ? "Link copied"
                        : "Copy short link"
                    }
                    tone="primary"
                    onClick={() => copy(createdShortUrl)}
                  >
                    {copiedUrl === createdShortUrl ? <Check /> : <Copy />}
                  </IconButton>
                </div>

                <div className="flex min-w-0 items-center gap-2 text-sm">
                  <ArrowRight className="h-[18px] w-[18px] shrink-0 stroke-[1.75]" />
                  <span className="break-all min-w-0">
                    {createdLink.originalUrl}
                  </span>
                </div>

                <div className="mt-2 flex items-center gap-6 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <CalendarDays className="h-4 w-4 stroke-[1.75]" />
                    <CreatedAt value={createdLink.createdAt} />
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button onClick={() => setCreatedLink(null)}>Done</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </DialogPresence>

      {/* CARD URLs */}
      <Container>
        <ContainerHeader className="mb-4 [overflow-wrap:anywhere]">
          {debouncedSearchQuery
            ? `Results for "${debouncedSearchQuery}"`
            : "Existing links"}
          {paginationMeta && ` (${totalRecords})`}
        </ContainerHeader>

        <SearchField
          id="urlSearch"
          label="Search links"
          placeholder="Search by short code or target URL..."
          value={searchQuery}
          onChange={(value) => {
            setSearchQuery(value);
            setCurrentPage(1);
          }}
        />

        {isLoadingUrls ? (
          <p className="text-sm text-muted-foreground">Loading links...</p>
        ) : !urlsData ? (
          <LoadError
            message="Your links could not be loaded."
            isRetrying={isFetchingUrls}
            onRetry={refetch}
          />
        ) : urls.length === 0 ? (
          <EmptyState
            icon={Link2}
            title={
              debouncedSearchQuery
                ? "No links match your search"
                : "No links yet"
            }
            description={
              debouncedSearchQuery
                ? "Try a different short code or target URL."
                : "Create your first short link to make sharing easier."
            }
          />
        ) : (
          <div>
            {urls.map((url) => {
              const shortUrl = shortLinkConfig.buildShortUrl(url.shortCode);
              return (
                <article
                  key={url.id}
                  className="-mx-5 flex items-start justify-between gap-3 border-t border-border px-5 py-4 transition-colors first:border-t-0 hover:bg-muted/35 max-sm:flex-col max-sm:gap-4"
                >
                  <div className="flex flex-col gap-2 min-w-0 flex-1">
                    <p className="break-all whitespace-normal text-base font-semibold leading-6">
                      {shortUrl}
                    </p>

                    <div className="flex min-w-0 flex-row items-start gap-2 text-sm text-muted-foreground">
                      <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 stroke-[1.75]" />
                      <span className="min-w-0 flex-1 break-all">
                        {url.originalUrl}
                      </span>
                    </div>

                    <div className="mt-1 flex flex-row gap-6 text-xs text-muted-foreground max-lg:flex-col max-lg:gap-2">
                      <div className="flex items-center gap-1">
                        <CalendarDays className="h-4 w-4 stroke-[1.75]" />
                        <CreatedAt value={url.createdAt} />
                      </div>
                      <div className="flex items-center gap-1">
                        <UserRound className="h-4 w-4 stroke-[1.75]" />
                        <span>Created by {url.creator?.name ?? "Unknown"}</span>
                      </div>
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
                    <IconButton
                      label="Edit link"
                      tone="primary"
                      onClick={() => setEditing(url)}
                    >
                      <Pencil />
                    </IconButton>
                    <IconButton
                      label="Delete link"
                      tone="danger"
                      onClick={() => {
                        deleteUrl.reset();
                        setDeleting(url);
                      }}
                    >
                      <Trash2 />
                    </IconButton>
                  </div>
                </article>
              );
            })}

            {totalPages > 1 && (
              <div className="-mx-5 border-t border-border px-5 pt-4">
                <PaginationFooter
                  label={`Showing ${pageStart}-${pageEnd} of ${totalRecords} links`}
                  page={paginationMeta?.page ?? currentPage}
                  totalPages={totalPages}
                  onPageChange={(page) => setCurrentPage(page)}
                />
              </div>
            )}
          </div>
        )}
      </Container>

      <DialogPresence>
        {editing && (
          <LinkFormDialog
            title="Edit link"
            description="Changes apply to everyone who opens this short link."
            submitLabel="Save changes"
            initial={editing}
            onSubmit={async (values) => {
              await updateUrl.mutateAsync({
                id: editing.id,
                ...values,
                expiresAt: editing.expiresAt,
              });
              notify("Link updated.");
            }}
            onClose={() => setEditing(null)}
          />
        )}
      </DialogPresence>

      {/* QR CODE DIALOG, IMPORTANT */}
      <QRCodeDialog url={qrUrl} onClose={() => setQrUrl(null)} />

      <ConfirmDialog
        open={!!deleting}
        title="Delete link"
        description="Are you sure you want to delete this link? This action cannot be undone."
        link={deleting}
        confirmLabel="Delete"
        pendingLabel="Deleting..."
        variant="delete"
        isPending={deleteUrl.isPending}
        error={
          deleteUrl.isError
            ? linkErrorMessage(
                deleteUrl.error,
                "The link could not be deleted. Please try again.",
              )
            : null
        }
        onConfirm={handleDeleteUrl}
        onClose={() => setDeleting(null)}
      />
    </PageLayout>
  );
};

const UrlShortenerPage = () => {
  const [workspaceId, setWorkspaceId] = useState("personal");
  const workspaces = useLinkWorkspaces();

  useEffect(() => {
    if (
      workspaceId !== "personal" &&
      workspaces.data &&
      // A workspace created a moment ago is missing until the list reloads.
      !workspaces.isFetching &&
      !workspaces.data.data.some((workspace) => workspace.id === workspaceId)
    ) {
      setWorkspaceId("personal");
    }
  }, [workspaceId, workspaces.data, workspaces.isFetching]);

  const switcher = (
    <WorkspaceSwitcher
      value={workspaceId}
      workspaces={workspaces.data?.data ?? []}
      isLoading={workspaces.isLoading}
      isError={workspaces.isError && !workspaces.isFetching}
      onRetry={workspaces.refetch}
      onChange={setWorkspaceId}
    />
  );

  if (workspaceId === "personal") {
    return <PersonalLinksPage workspaceSwitcher={switcher} />;
  }

  return (
    <WorkspaceLinksView
      workspaceId={workspaceId}
      workspaceSwitcher={switcher}
    />
  );
};

export default UrlShortenerPage;
