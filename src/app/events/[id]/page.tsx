import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { EventCover } from "@/components/events/EventCover";
import { EventStatusBadge } from "@/components/events/EventStatusBadge";
import { EventTabs } from "@/components/events/EventTabs";
import { EventTeam } from "@/components/events/EventTeam";
import { EventTicketPanel } from "@/components/events/EventTicketPanel";
import { BackLink } from "@/components/ui/BackLink";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { CalendarIcon, ClockIcon, MapPinIcon } from "@/components/ui/icons";
import { getSessionUser } from "@/lib/auth";
import { eventModes } from "@/lib/event-display";
import { isSupabaseConfigured } from "@/lib/env";
import { formatEventDate, formatEventTime } from "@/lib/format";
import {
  getEventAccess,
  getEventDetail,
  getMyEventTickets,
  hasEventAccess,
  isEventId,
  isOpenEventAccess,
  type EventAccessLinks,
} from "@/lib/events";
import { getServerClient } from "@/lib/supabase/server";
import { paypalConfig, stripeConfig } from "@/lib/server-env";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  if (!isEventId(id)) return { title: "رویداد" };

  const event = await getEventDetail(id);
  if (!event) return { title: "رویداد" };

  const description = (event.description ?? "").slice(0, 160);

  return {
    title: event.title,
    description: description || undefined,
    openGraph: {
      title: event.title,
      description: description || undefined,
      ...(event.cover_image_url ? { images: [event.cover_image_url] } : {}),
    },
  };
}

function eventJsonLd(event: NonNullable<Awaited<ReturnType<typeof getEventDetail>>>) {
  const offers: Record<string, unknown>[] = [];
  const pushOffer = (name: string, irr: number | null, usd: number | null) => {
    if (irr !== null) offers.push({ "@type": "Offer", name, price: irr, priceCurrency: "IRR" });
    if (usd !== null) offers.push({ "@type": "Offer", name, price: usd, priceCurrency: "USD" });
  };

  if (event.status === "past") {
    pushOffer("ضبط رویداد", event.recording_price_irr, event.recording_price_usd);
  } else {
    pushOffer("حضوری", event.price_in_person_irr, event.price_in_person_usd);
    pushOffer("آنلاین", event.price_online_irr, event.price_online_usd);
  }

  const hasLocation = Boolean(event.location_address);
  const hasOnline = event.price_online_irr !== null || event.price_online_usd !== null;

  const seenPerformers = new Set<string>();
  const performers = (event.event_people ?? [])
    .filter((person) => {
      const name = person.profiles?.full_name;
      if (!name || seenPerformers.has(person.profile_id)) return false;
      seenPerformers.add(person.profile_id);
      return true;
    })
    .map((person) => ({
      "@type": "Person",
      name: person.profiles?.full_name,
      ...(person.profiles?.profession ? { jobTitle: person.profiles.profession } : {}),
    }));

  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    startDate: event.event_date,
    description: event.description ?? undefined,
    ...(event.cover_image_url ? { image: [event.cover_image_url] } : {}),
    ...(performers.length > 0 ? { performer: performers } : {}),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: hasLocation
      ? hasOnline
        ? "https://schema.org/MixedEventAttendanceMode"
        : "https://schema.org/OfflineEventAttendanceMode"
      : "https://schema.org/OnlineEventAttendanceMode",
    ...(hasLocation
      ? { location: { "@type": "Place", name: event.location_address } }
      : { location: { "@type": "VirtualLocation", url: event.fidibo_url ?? undefined } }),
    ...(offers.length > 0 ? { offers } : {}),
  };
}

export default async function EventDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ checkout?: string | string[] }>;
}) {
  const { id } = await params;
  if (!isEventId(id)) notFound();

  const sp = await searchParams;
  const checkoutParam = Array.isArray(sp.checkout) ? sp.checkout[0] : sp.checkout;
  const checkoutStatus = checkoutParam === "success" || checkoutParam === "cancelled" ? checkoutParam : null;

  if (!isSupabaseConfigured) {
    return (
      <section className="py-16">
        <Container>
          <Card className="mx-auto max-w-lg p-8 text-center">
            <h1 className="text-lg font-bold text-navy">رویداد در دسترس نیست</h1>
            <p className="mt-2 text-sm leading-7 text-ink-muted">
              اتصال به پایگاه داده برقرار نیست. چند لحظه بعد دوباره تلاش کنید.
            </p>
            <Link href="/events" className="mt-4 inline-flex text-sm font-medium text-navy hover:underline">
              بازگشت به رویدادها
            </Link>
          </Card>
        </Container>
      </section>
    );
  }

  const supabase = await getServerClient();
  const user = await getSessionUser();

  const [event, tickets] = await Promise.all([
    getEventDetail(id),
    user && supabase ? getMyEventTickets(supabase, user.id, id) : Promise.resolve(null),
  ]);

  if (!event) notFound();

  const verified = (tickets ?? []).filter((ticket) => ticket.status === "verified");

  // Access is decided by the database (verified ticket, speaker, admin or the
  // temporary open-access switch), not by the ticket list alone.
  const [canAccess, openAccess] =
    user && supabase
      ? await Promise.all([hasEventAccess(supabase, id), isOpenEventAccess(supabase)])
      : [false, false];

  let access: EventAccessLinks | null = null;
  if (canAccess && supabase) {
    access = await getEventAccess(supabase, id);
  }

  const modes = eventModes(event);
  const jsonLd = JSON.stringify(eventJsonLd(event)).replace(/</g, "\\u003c");

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <section className="border-b border-rule bg-cream-deep">
        <Container className="py-8 sm:py-10">
          <BackLink href="/events">بازگشت به رویدادها</BackLink>

          <div className="mt-5 grid gap-6 lg:grid-cols-2 lg:items-center lg:gap-10">
            <EventCover
              src={event.cover_image_url}
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="rounded-xl border border-rule"
            />

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <EventStatusBadge status={event.status} />
                {event.categories ? <Badge tone="gold">{event.categories.name}</Badge> : null}
              </div>

              <h1 className="mt-4 font-display text-[clamp(1.7rem,3.6vw,2.6rem)] leading-[1.3] font-medium text-navy">
                {event.title}
              </h1>

              <dl className="mt-5 space-y-3 text-sm text-ink-muted">
                <div className="flex items-center gap-2.5">
                  <dt className="sr-only">تاریخ</dt>
                  <CalendarIcon className="size-5 shrink-0 text-navy/45" />
                  <dd>{formatEventDate(event.event_date)}</dd>
                </div>
                <div className="flex items-center gap-2.5">
                  <dt className="sr-only">ساعت</dt>
                  <ClockIcon className="size-5 shrink-0 text-navy/45" />
                  <dd>{formatEventTime(event.event_date)}</dd>
                </div>
                <div className="flex items-center gap-2.5">
                  <dt className="sr-only">محل برگزاری</dt>
                  <MapPinIcon className="size-5 shrink-0 text-navy/45" />
                  <dd>{event.location_address ?? "آنلاین"}</dd>
                </div>
              </dl>

              {modes.length > 0 ? (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {modes.map((mode) => (
                    <li key={mode}>
                      <Badge>{mode}</Badge>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        </Container>
      </section>

      <EventTabs eventId={id} />

      {checkoutStatus ? (
        <div className="border-b border-line bg-canvas">
          <Container className="py-3">
            <p
              role="status"
              className="text-center text-xs leading-6 text-ink-muted"
            >
              {checkoutStatus === "cancelled"
                ? "پرداخت لغو شد یا تکمیل نشد. در صورت کسر وجه، به‌زودی بازگردانده می‌شود."
                : verified.length > 0
                  ? "پرداخت شما تأیید شد و بلیت صادر شد."
                  : "پرداخت شما در حال نهایی شدن است؛ چند لحظه بعد صفحه را تازه کنید."}
            </p>
          </Container>
        </div>
      ) : null}

      <section className="py-8 sm:py-10">
        <Container>
          <div className="grid items-start gap-6 lg:grid-cols-[1fr_21rem]">
            <div className="space-y-6">
              <Card className="p-5 sm:p-6">
                <h2 className="text-base font-bold text-navy">درباره رویداد</h2>
                {event.description ? (
                  <p className="mt-3 whitespace-pre-line text-sm leading-8 text-ink">
                    {event.description}
                  </p>
                ) : (
                  <p className="mt-3 text-sm leading-8 text-ink-muted">
                    توضیحی برای این رویداد ثبت نشده است.
                  </p>
                )}
              </Card>

              <EventTeam people={event.event_people} />
            </div>

            <div className="space-y-4 lg:sticky lg:top-32">
              <EventTicketPanel
                event={event}
                tickets={tickets}
                access={access}
                hasAccess={canAccess}
                openAccess={openAccess}
                isAuthenticated={Boolean(user)}
                gateways={{
                  stripe: stripeConfig.configured,
                  paypal: paypalConfig.configured,
                }}
              />
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
