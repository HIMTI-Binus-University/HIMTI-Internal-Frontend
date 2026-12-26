import "./education-dialog.css";
import { isAxiosError } from "axios";
import { ChevronDown, CirclePlay, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type ComponentPropsWithoutRef, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";

import {
  useCreateEducationVideo,
  useDeleteEducationVideo,
  useGetCourseGroups,
  useGetEducationSessions,
  useGetEducationVideos,
  useUpdateEducationVideo,
} from "@/api/education/queries";
import { ConfirmAction } from "@/components/events/ConfirmAction";
import { backendMessage, useNotification } from "@/components/notification";
import { Container } from "@/components/Utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { EducationVideo, EducationVideoStatus } from "@/types/education";
import { getYouTubeVideoId } from "./youtube";
import { EducationFilters } from "./education-filters";
import { EducationTable, EducationTableAction } from "./education-table";
import { normalizeEducationUrl } from "./url-input";
import { useDebounced } from "./use-debounced";

const PAGE_SIZE = 10;
function VideoSelect(props: ComponentPropsWithoutRef<"select">) {
  return (
    <div className="relative">
      <select
        {...props}
        className="peer h-11 w-full lg:h-10 appearance-none rounded-lg border border-input bg-card pl-3 pr-10 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 forced-colors:appearance-auto"
      />
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-foreground peer-disabled:opacity-50 forced-colors:hidden"
      />
    </div>
  );
}

const sessionDateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Jakarta",
});

const formatSessionDate = (value: string | null) => {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : `${sessionDateFormatter.format(date)} WIB`;
};

const VideosTab = () => {
  const notify = useNotification();
  const editorTrigger = useRef<HTMLElement | null>(null);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounced(search);
  const [params, setParams] = useSearchParams();
  const courseId = params.get("courseId") ?? "";
  const [status, setStatus] = useState<"" | EducationVideoStatus>("");
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<EducationVideo | null>(null);
  const [title, setTitle] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [tutor, setTutor] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [formError, setFormError] = useState("");
  const videos = useGetEducationVideos({
    search: debouncedSearch.trim() || undefined,
    courseId: courseId || undefined,
    status: status || undefined,
    page,
    limit: PAGE_SIZE,
  });
  const courses = useGetCourseGroups();
  const sessions = useGetEducationSessions(dialogOpen);
  const createVideo = useCreateEducationVideo();
  const updateVideo = useUpdateEducationVideo();
  const deleteVideo = useDeleteEducationVideo();
  const isSaving = createVideo.isPending || updateVideo.isPending;
  const normalizedYoutubeUrl = normalizeEducationUrl(youtubeUrl);
  const videoId = normalizedYoutubeUrl
    ? getYouTubeVideoId(normalizedYoutubeUrl)
    : null;
  const totalPages = Math.max(1, videos.data?.pagination.totalPages ?? 1);
  const total = videos.data?.pagination.total ?? 0;

  useEffect(() => {
    const pagination = videos.data?.pagination;
    if (pagination?.page === page && page > Math.max(1, pagination.totalPages)) {
      setPage(Math.max(1, pagination.totalPages));
    }
  }, [page, videos.data?.pagination]);

  const resetFilters = () => {
    setSearch("");
    setStatus("");
    setPage(1);
    const next = new URLSearchParams(params);
    next.delete("courseId");
    setParams(next, { replace: true });
  };

  const openEditor = (video: EducationVideo | null, trigger: HTMLElement) => {
    editorTrigger.current = trigger;
    setEditing(video);
    setTitle(video?.title ?? "");
    setSessionId(video?.sessionId ?? "");
    setSelectedCourseId(video?.session?.courseId ?? video?.courseId ?? courseId);
    setTutor(video?.tutor ?? "");
    setYoutubeUrl(video?.youtubeUrl ?? "");
    setFormError("");
    setDialogOpen(true);
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim() || !normalizedYoutubeUrl || !videoId) {
      setFormError("Enter a title and provide a valid YouTube video URL.");
      return;
    }
    if (sessionId) {
      if (!sessions.data?.some((session) => session.id === sessionId)) {
        setFormError("The selected session is unavailable. Refresh the session list and try again.");
        return;
      }
    } else if (!selectedCourseId) {
      setFormError("Select a session or a course for this video.");
      return;
    }
    setFormError("");
    try {
      const trimmedTutor = tutor.trim();
      const payload = {
        title: title.trim(),
        ...(sessionId
          ? { sessionId, ...(editing && !editing.sessionId ? { courseId: null } : {}) }
          : { courseId: selectedCourseId, sessionId: null }),
        ...(trimmedTutor ? { tutor: trimmedTutor } : editing?.tutor ? { tutor: null } : {}),
        youtubeUrl: normalizedYoutubeUrl,
      };
      if (editing) await updateVideo.mutateAsync({ id: editing.id, ...payload });
      else await createVideo.mutateAsync(payload);
      notify(editing ? "Video updated." : "Video added as a draft.", "success");
      setDialogOpen(false);
    } catch (cause) {
      setFormError(backendMessage(cause, "Could not save this video. Please try again."));
    }
  };

  const changeStatus = async (video: EducationVideo) => {
    try {
      await updateVideo.mutateAsync({
        id: video.id,
        status: video.status === "DRAFT" ? "PUBLISHED" : "DRAFT",
      });
      notify(video.status === "DRAFT" ? "Video published." : "Video returned to draft.", "success");
    } catch (cause) {
      notify(backendMessage(cause, "Could not change video status. Please try again."), "error");
    }
  };

  if (isAxiosError(videos.error) && videos.error.response?.status === 403) {
    return (
      <Container className="p-4 sm:p-5">
        <p role="alert" className="text-sm text-muted-foreground">
          You don’t have permission to access Education videos.
        </p>
      </Container>
    );
  }

  return (
    <Container className="flex min-h-0 min-w-0 flex-1 flex-col gap-y-4 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-ds-h4 font-semibold tracking-tight text-foreground">Videos</h2>
          <p className="mt-1 text-sm text-muted-foreground max-sm:hidden">
            Manage session recordings and standalone tutor videos.
          </p>
        </div>
        <Button type="button" className="shrink-0 max-sm:h-11" onClick={(event) => openEditor(null, event.currentTarget)}><Plus aria-hidden="true" /> Add video</Button>
      </div>

      <EducationFilters
        className="sm:grid-cols-[minmax(0,1fr)_minmax(10rem,14rem)_minmax(9rem,12rem)_auto]"
        onReset={resetFilters}
        activeCount={[courseId, status].filter(Boolean).length}
        search={
        <div className="relative">
          <Label htmlFor="video-search" className="sr-only">Search videos</Label>
          <Search aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input id="video-search" className="h-11 pl-9 lg:h-10" placeholder="Search video titles..." value={search} maxLength={255}
            onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
        </div>
        }
      >
        <div>
          <Label htmlFor="video-course-filter" className="sr-only">Filter videos by course</Label>
          <VideoSelect id="video-course-filter" value={courseId}
            onChange={(event) => {
              const next = new URLSearchParams(params);
              if (event.target.value) next.set("courseId", event.target.value);
              else next.delete("courseId");
              setParams(next, { replace: true });
              setPage(1);
            }}>
            <option value="">All courses</option>
            {courseId && !courses.data?.some((course) => course.id === courseId) && (
              <option value={courseId}>{courses.isLoading ? "Loading selected course..." : "Selected course unavailable"}</option>
            )}
            {(courses.data ?? []).map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}
          </VideoSelect>
          {courses.isError && <p className="mt-1 text-xs text-destructive">Courses unavailable. <button type="button" className="underline" onClick={() => void courses.refetch()}>Retry</button></p>}
        </div>
        <div>
          <Label htmlFor="video-status-filter" className="sr-only">Filter videos by status</Label>
          <VideoSelect id="video-status-filter" value={status}
            onChange={(event) => { setStatus(event.target.value as "" | EducationVideoStatus); setPage(1); }}>
            <option value="">All statuses</option><option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option>
          </VideoSelect>
        </div>
      </EducationFilters>

      <EducationTable
        caption="Education video recordings"
        columns={["Video", "Session", "Course", "Status", "Actions"]}
        state={videos.isLoading ? (
          <p role="status">Loading videos...</p>
        ) : videos.isError ? (
          <>
            <p role="alert">Could not load videos.</p>
            <EducationTableAction onClick={() => void videos.refetch()}>Retry</EducationTableAction>
          </>
        ) : !videos.data?.data.length ? (
          search.trim() || courseId || status ? (
            <>
              <p>No videos match these filters.</p>
              <EducationTableAction onClick={resetFilters}>Reset filters</EducationTableAction>
            </>
          ) : (
            <p>No videos yet.</p>
          )
        ) : null}
      >
            {!videos.isError && videos.data?.data.map((video) => {
              const safeId = /^[A-Za-z0-9_-]{11}$/.test(video.youtubeVideoId) ? video.youtubeVideoId : null;
              return <tr key={video.id}>
                <td className="min-w-72"><div className="flex items-center gap-3">
                  <span className="relative flex h-12 w-20 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted text-muted-foreground">
                    <CirclePlay aria-hidden="true" className="size-5" />
                    {safeId && (
                      <img
                        key={safeId}
                        src={`https://i.ytimg.com/vi/${safeId}/default.jpg`}
                        alt=""
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 size-full object-cover"
                        onError={(event) => { event.currentTarget.hidden = true; }}
                      />
                    )}
                  </span>
                  <div className="min-w-0">
                    <span className="block font-semibold text-foreground">{video.title}</span>
                    {(video.tutor || video.session?.lecturer) && (
                      <span className="mt-1 block text-xs text-muted-foreground">
                        Tutor: {video.tutor || video.session?.lecturer}
                      </span>
                    )}
                  </div>
                </div></td>
                <td className="min-w-48">{video.session ? (<><span className="block">{video.session.title}</span><span className="block text-xs text-muted-foreground">{video.session.type === "STUDY_CLUB" ? "Study Club" : "Responsi"}</span><span className="block text-xs text-muted-foreground">{formatSessionDate(video.session.startsAt)}</span></>) : <span className="text-xs text-muted-foreground">Standalone tutor video</span>}</td>
                <td className="min-w-40 text-muted-foreground">{video.session?.course.name ?? video.course?.name ?? "Unknown course"}</td>
                <td><span className={video.status === "PUBLISHED" ? "rounded-md bg-semantic-success-background px-2 py-1 text-xs font-medium text-semantic-success" : "rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground"}>{video.status === "PUBLISHED" ? "Published" : "Draft"}</span></td>
                <td><div className="flex gap-2">
                  <EducationTableAction onClick={(event) => openEditor(video, event.currentTarget)} aria-label={`Edit ${video.title}`}><Pencil aria-hidden="true" /></EducationTableAction>
                  <EducationTableAction disabled={updateVideo.isPending} onClick={() => void changeStatus(video)} aria-label={`${video.status === "DRAFT" ? "Publish" : "Unpublish"} ${video.title}`}>{video.status === "DRAFT" ? "Publish" : "Unpublish"}</EducationTableAction>
                  <ConfirmAction label="Delete video" description={`Delete “${video.title}”? This removes the video record, not the YouTube upload.`} onConfirm={() => deleteVideo.mutateAsync(video.id)} successMessage="Video deleted.">
                    <EducationTableAction aria-label={`Delete ${video.title}`}><Trash2 aria-hidden="true" /></EducationTableAction>
                  </ConfirmAction>
                </div></td>
              </tr>;
            })}
      </EducationTable>
      {!videos.isLoading && !videos.isError && total > 0 && <nav aria-label="Video pagination" className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <span>{total} {total === 1 ? "video" : "videos"} · Page {page} of {totalPages}</span>
        <div className="flex gap-2"><Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button><Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button></div>
      </nav>}

      <Dialog open={dialogOpen} onOpenChange={(open) => { if (!isSaving) setDialogOpen(open); }}>
        <DialogContent className="education-dialog max-w-xl" onCloseAutoFocus={(event) => {
          if (editorTrigger.current?.isConnected) {
            event.preventDefault();
            editorTrigger.current.focus();
          }
        }}>
          <DialogHeader className="education-heading"><DialogTitle>{editing ? "Edit video" : "Add video"}</DialogTitle><DialogDescription>{editing ? "Update the recording and its course or session." : "Add a YouTube recording as a draft. You can publish it from Videos."}</DialogDescription></DialogHeader>
          <form onSubmit={(event) => void save(event)} className="education-body space-y-5">
            <div className="space-y-2"><Label htmlFor="video-title">Title</Label><Input id="video-title" value={title} maxLength={255} onChange={(event) => setTitle(event.target.value)} required /></div>
            <div className="space-y-2"><Label htmlFor="video-session">Session</Label>
              <VideoSelect id="video-session" value={sessionId} onChange={(event) => {
                const nextSessionId = event.target.value;
                setSessionId(nextSessionId);
                const matched = sessions.data?.find((item) => item.id === nextSessionId);
                if (matched) setSelectedCourseId(matched.courseId);
              }} disabled={sessions.isLoading || sessions.isError}>
                <option value="">No session (standalone tutor video)</option>
                {(sessions.data ?? []).map((session) => <option key={session.id} value={session.id}>{session.title} — {session.type === "STUDY_CLUB" ? "Study Club" : "Responsi"} — {session.course.name} — {formatSessionDate(session.startsAt)}</option>)}
              </VideoSelect>
              {sessions.isLoading && <p role="status" className="text-sm text-muted-foreground">Loading sessions...</p>}
              {sessions.isError && <p role="alert" className="text-sm text-destructive">Could not load sessions. <button type="button" className="underline" onClick={() => void sessions.refetch()}>Retry</button></p>}
              <p className="text-xs text-muted-foreground">{sessionId ? "The course is taken from the selected session." : "No session needed. Choose a course and optionally credit the tutor."}</p>
            </div>
            {!sessionId && (
              <div className="space-y-2">
                <Label htmlFor="video-course">Course</Label>
                <VideoSelect id="video-course" value={selectedCourseId} onChange={(event) => setSelectedCourseId(event.target.value)} required>
                  <option value="">Select a course</option>
                  {(courses.data ?? []).map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}
                </VideoSelect>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="video-tutor">Tutor (optional)</Label>
              <Input
                id="video-tutor"
                value={tutor}
                maxLength={255}
                onChange={(event) => setTutor(event.target.value)}
                placeholder="Enter the lecturer or tutor name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="video-url">YouTube video URL</Label>
              <Input
                id="video-url"
                inputMode="url"
                value={youtubeUrl}
                maxLength={2048}
                onChange={(event) => setYoutubeUrl(event.target.value)}
                onBlur={() => {
                  if (normalizedYoutubeUrl !== null) setYoutubeUrl(normalizedYoutubeUrl);
                }}
                placeholder="https://www.youtube.com/watch?v=..."
                required
                aria-describedby="video-url-help"
              />
              <p id="video-url-help" className="text-xs text-muted-foreground">
                Use a YouTube video link. Playlists and other sites are not supported.
              </p>
            </div>
            {youtubeUrl.trim() && !videoId && <p className="text-sm text-destructive" role="alert">Enter a valid YouTube video URL.</p>}
            {videoId && <div className="space-y-2"><p className="text-sm font-medium text-foreground">Preview</p><iframe title="YouTube video preview" src={`https://www.youtube-nocookie.com/embed/${videoId}`} className="aspect-video w-full rounded-lg border border-border" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /></div>}
            {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
            <div className="education-actions"><Button type="button" variant="outline" disabled={isSaving} onClick={() => setDialogOpen(false)}>Cancel</Button><Button type="submit" disabled={isSaving || (Boolean(sessionId) && (sessions.isLoading || sessions.isError))}>{isSaving ? "Saving..." : editing ? "Save changes" : "Add draft"}</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </Container>
  );
};

export default VideosTab;
