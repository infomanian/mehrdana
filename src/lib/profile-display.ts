import type { Json } from "@/types/database";

export type SocialLink = { label: string; href: string };

/** Only http(s) URLs may leave the site; anything else is dropped. */
function safeHttpUrl(raw: string): string | null {
  try {
    const url = new URL(raw);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/**
 * Turns the stored `profiles.social_links` JSON into ready-to-render external
 * links. Shared by attendee cards and the member profile page so both places
 * normalise handles and validate protocols the same way.
 */
export function socialLinksFromJson(json: Json): SocialLink[] {
  if (!json || typeof json !== "object" || Array.isArray(json)) return [];
  const record = json as Record<string, unknown>;

  const links: SocialLink[] = [];
  const map: [string, string][] = [
    ["instagram", "اینستاگرام"],
    ["linkedin", "لینکدین"],
    ["telegram", "تلگرام"],
    ["website", "وب‌سایت"],
  ];

  for (const [key, label] of map) {
    const value = record[key];
    if (typeof value !== "string" || !value.trim()) continue;

    const raw = value.trim().replace(/^@+/, "");
    if (!raw) continue;

    let candidate: string;
    if (key === "instagram") candidate = `https://instagram.com/${raw}`;
    else if (key === "telegram") candidate = `https://t.me/${raw}`;
    else if (key === "linkedin") {
      candidate = /^https?:\/\//i.test(raw) ? raw : `https://www.linkedin.com/in/${raw}`;
    } else {
      candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    }

    const href = safeHttpUrl(candidate);
    if (href) links.push({ label, href });
  }

  return links;
}
