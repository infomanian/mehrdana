import Link from "next/link";

import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";
import { groupEventPeople, type EventPersonRow } from "@/lib/event-people";

/**
 * Public event team grouped by role (speakers, instructors, facilitators).
 * Each member links to their profile page.
 */
export function EventTeam({
  people,
}: {
  people: EventPersonRow[] | null | undefined;
}) {
  const groups = groupEventPeople(people);
  if (groups.length === 0) return null;

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-base font-bold text-navy">تیم رویداد</h2>

      <div className="mt-4 space-y-6">
        {groups.map((group) => (
          <section key={group.role} aria-labelledby={`event-team-${group.role}`}>
            <h3
              id={`event-team-${group.role}`}
              className="text-sm font-bold text-navy"
            >
              {group.label}
              <span className="ms-2 text-xs font-normal text-ink-muted">
                ({group.people.length.toLocaleString("fa-IR")} نفر)
              </span>
            </h3>

            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {group.people.map(({ profile_id, profile }) => {
                const name = profile.full_name ?? "عضو مهر دانا";
                return (
                  <li key={profile_id}>
                    <Link
                      href={`/members/${profile_id}`}
                      className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3 transition-colors hover:border-navy/25 hover:bg-canvas"
                    >
                      <Avatar
                        src={profile.avatar_url}
                        name={profile.full_name}
                        className="size-11 shrink-0 text-sm"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-navy">{name}</p>
                        {profile.profession ? (
                          <p className="truncate text-xs leading-6 text-ink-muted">
                            {profile.profession}
                          </p>
                        ) : null}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </Card>
  );
}
