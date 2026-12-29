import { EventStatusBadge } from "@/components/events/EventStatusBadge";
import { BackLink } from "@/components/ui/BackLink";
import { Container } from "@/components/ui/Container";
import type { EventShellRow } from "@/lib/events";

/** Compact header used by the tab sub-pages (attendees, chat). */
export function EventSubHeader({ event }: { event: EventShellRow }) {
  return (
    <div className="border-b border-line bg-surface">
      <Container className="py-5">
        <BackLink href={`/events/${event.id}`}>بازگشت به توضیحات رویداد</BackLink>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-bold text-navy sm:text-2xl">{event.title}</h1>
          <EventStatusBadge status={event.status} />
        </div>
      </Container>
    </div>
  );
}
