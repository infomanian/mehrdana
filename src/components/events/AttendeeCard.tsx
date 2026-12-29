import Link from "next/link";

import { ConnectButton } from "@/components/events/ConnectButton";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";
import type { Attendee, ConnectionState } from "@/lib/networking";
import { socialLinksFromJson } from "@/lib/profile-display";

export function AttendeeCard({
  attendee,
  state,
}: {
  attendee: Attendee;
  state: ConnectionState;
}) {
  const matched = new Set(attendee.matched_interests);
  const links = socialLinksFromJson(attendee.social_links);
  const memberHref = `/members/${attendee.id}`;
  const displayName = attendee.full_name ?? "عضو مهر دانا";

  return (
    <Card className="flex h-full flex-col p-5 text-center">
      <Link
        href={memberHref}
        aria-label={`مشاهده پروفایل ${displayName}`}
        className="mx-auto block w-fit rounded-full outline-none focus-visible:ring-2 focus-visible:ring-teal-strong/50"
      >
        <Avatar
          src={attendee.avatar_url}
          name={attendee.full_name}
          size={64}
          className="size-16 text-xl transition-opacity hover:opacity-90"
        />
      </Link>

      <h3 className="mt-3 truncate text-base font-bold text-navy">
        <Link href={memberHref} className="transition-colors hover:text-teal-strong hover:underline">
          {displayName}
        </Link>
      </h3>
      {attendee.profession ? (
        <p className="mt-0.5 truncate text-xs text-ink-muted">{attendee.profession}</p>
      ) : null}

      {attendee.bio ? (
        <p className="mt-2 line-clamp-2 text-xs leading-6 text-ink-muted">{attendee.bio}</p>
      ) : null}

      {attendee.interests.length > 0 ? (
        <ul className="mt-3 flex flex-wrap justify-center gap-1.5">
          {attendee.interests.slice(0, 5).map((interest) => (
            <li key={interest}>
              <Badge
                tone={matched.has(interest) ? "verified" : "neutral"}
                className={cn(matched.has(interest) && "font-medium")}
              >
                {interest}
              </Badge>
            </li>
          ))}
        </ul>
      ) : null}

      {links.length > 0 ? (
        <ul className="mt-3 flex flex-wrap justify-center gap-x-3 gap-y-1">
          {links.map((link) => (
            <li key={link.label}>
              <a
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] text-navy hover:underline"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-auto pt-4">
        <ConnectButton attendeeId={attendee.id} state={state} />
      </div>
    </Card>
  );
}
