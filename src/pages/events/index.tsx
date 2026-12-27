import { useState } from "react";
import {
  CalendarDays,
  ChevronRight,
  ImageOff,
  Layers3,
  Plus,
  Search,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useGetMe } from "@/api/auth/queries";
import { useEventGroups } from "@/api/event-groups/queries";
import { useGetEvents } from "@/api/events/queries";
import { Container, ContainerHeader, PageLayout } from "@/components/Utils";
import { StatusBadge } from "@/components/events/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const EventThumbnail = ({
  src,
  name,
}: {
  src: string | null;
  name: string;
}) => {
  const [failed, setFailed] = useState(false);

  return (
    <div className="relative size-16 shrink-0 overflow-hidden rounded-xl border border-border bg-muted text-muted-foreground">
      {src && !failed ? (
      <img
        src={src}
        alt={`${name} thumbnail`}
        loading="lazy"
          className="size-full object-cover"
          onError={() => setFailed(true)}
      />
      ) : (
        <ImageOff
          aria-hidden="true"
          className="absolute left-1/2 top-1/2 size-5 -translate-x-1/2 -translate-y-1/2"
        />
      )}
    </div>
  );
};

export default function EventsPage() {
  const [search, setSearch] = useState("");
  const { data: me } = useGetMe();
  const canManageGroups =
    me?.permissions.includes("manage_event_groups") ?? false;
  const query = useGetEvents(search);
  const groupsQuery = useEventGroups(search, canManageGroups);
  return (
    <PageLayout
      icon={CalendarDays}
      title="Events"
      description="Manage events, their registration, and the groups they belong to."
      actions={
        <div className="flex flex-wrap items-center justify-end gap-2">
          {canManageGroups && (
            <Button variant="secondary" asChild>
              <Link to="/event-groups/new">
                <Layers3 />
                Create event group
              </Link>
            </Button>
          )}
          <Button asChild>
            <Link to="/events/new">
              <Plus />
              Create event
            </Link>
          </Button>
        </div>
      }
    >
      <Container>
        {canManageGroups && (
          <section className="mb-8" aria-labelledby="event-groups-heading">
            <ContainerHeader
              id="event-groups-heading"
              className="mb-4"
              description="Organize related events under one shared identity."
            >
              Event groups
            </ContainerHeader>
            {groupsQuery.isLoading ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Loading event groups...
              </p>
            ) : groupsQuery.isError ? (
              <p
                role="alert"
                className="py-8 text-center text-sm text-semantic-danger"
              >
                Event groups could not be loaded.
              </p>
            ) : !groupsQuery.data?.length ? (
              <div className="rounded-xl border border-dashed p-8 text-center">
                <p className="text-sm text-muted-foreground">
                  No event groups found.
                </p>
                <Button className="mt-4" variant="secondary" asChild>
                  <Link to="/event-groups/new">Create event group</Link>
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-[minmax(0,1fr)] gap-3 xl:grid-cols-2">
                {groupsQuery.data.map((group) => (
                  <Card key={group.id} className="relative transition-colors hover:border-primary/40">
                    <CardContent className="flex items-center gap-4 p-4 sm:p-5">
                      <EventThumbnail
                        src={group.coverImageUrl}
                        name={group.name}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <h3 className="line-clamp-2 min-w-0 font-semibold [overflow-wrap:anywhere]">{group.name}</h3>
                          <StatusBadge status={group.status} />
                        </div>
                        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                          {group.publicDescription || "No public description."}
                        </p>
                      </div>
                      <Link
                        to={`/event-groups/${group.id}`}
                        aria-label={`View ${group.name}`}
                        className="shrink-0 text-muted-foreground after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
                      >
                        <ChevronRight aria-hidden="true" className="size-5 stroke-[1.75]" />
                      </Link>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>
        )}

        <section aria-labelledby="registerable-events-heading">
          <ContainerHeader
            id="registerable-events-heading"
            className="mb-4"
            description="Manage event details, schedules, lifecycle, and organizers."
          >
            Registerable events
          </ContainerHeader>
          <div className="relative mb-5">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search events"
            />
          </div>
          {query.isLoading ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              Loading events...
            </p>
          ) : query.isError ? (
            <p
              role="alert"
              className="py-12 text-center text-sm text-semantic-danger"
            >
              Events could not be loaded.
            </p>
          ) : !query.data?.length ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              No events found.
            </p>
          ) : (
            <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
              {query.data.map((event) => (
                <Card key={event.id} className="relative transition-colors hover:border-primary/40">
                  <CardContent className="flex items-center gap-4 p-4 sm:p-5">
                    <EventThumbnail
                      src={event.coverImageUrl}
                      name={event.name}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <h3 className="line-clamp-2 min-w-0 font-semibold [overflow-wrap:anywhere]">{event.name}</h3>
                        <StatusBadge status={event.status} />
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                        {event.locationName || "Location pending"}
                        {event.startsAt
                          ? ` · ${new Date(event.startsAt).toLocaleString()}`
                          : ""}
                      </p>
                    </div>
                    <Link
                        to={`/events/${event.id}`}
                        aria-label={`View ${event.name}`}
                        className="shrink-0 text-muted-foreground after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
                      >
                        <ChevronRight aria-hidden="true" className="size-5 stroke-[1.75]" />
                      </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </Container>
    </PageLayout>
  );
}
