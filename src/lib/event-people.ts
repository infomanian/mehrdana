import type { EventPersonRole } from "@/types/database";

export type EventPersonProfile = {
  full_name: string | null;
  avatar_url: string | null;
  profession: string | null;
};

/** One row of `event_people` joined with the member's public profile. */
export type EventPersonRow = {
  profile_id: string;
  role: EventPersonRole;
  created_at?: string | null;
  profiles: EventPersonProfile | null;
};

export type EventPersonGroup = {
  role: EventPersonRole;
  label: string;
  people: { profile_id: string; profile: EventPersonProfile }[];
};

export const eventRoleLabels: Record<EventPersonRole, string> = {
  speaker: "سخنران",
  instructor: "مدرس",
  facilitator: "تسهیلگر",
};

export const eventRolePluralLabels: Record<EventPersonRole, string> = {
  speaker: "سخنران‌ها",
  instructor: "مدرس‌ها",
  facilitator: "تسهیلگرها",
};

export const eventRoleOrder: EventPersonRole[] = ["speaker", "instructor", "facilitator"];

/** Groups an event's people by role, keeping the role order and join order. */
export function groupEventPeople(
  rows: EventPersonRow[] | null | undefined,
): EventPersonGroup[] {
  const list = rows ?? [];

  return eventRoleOrder
    .map((role) => ({
      role,
      label: eventRolePluralLabels[role],
      people: list
        .filter((row) => row.role === role && row.profiles)
        .sort((a, b) => (a.created_at ?? "").localeCompare(b.created_at ?? ""))
        .map((row) => ({
          profile_id: row.profile_id,
          profile: row.profiles as EventPersonProfile,
        })),
    }))
    .filter((group) => group.people.length > 0);
}

/** First speaker, otherwise first instructor, otherwise first facilitator. */
export function primaryEventPerson(
  rows: EventPersonRow[] | null | undefined,
): EventPersonRow | null {
  const list = rows ?? [];
  for (const role of eventRoleOrder) {
    const match = list.find((row) => row.role === role && row.profiles);
    if (match) return match;
  }
  return list.find((row) => row.profiles) ?? null;
}
