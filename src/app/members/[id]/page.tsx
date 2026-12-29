import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ConnectButton } from "@/components/events/ConnectButton";
import { Avatar } from "@/components/ui/Avatar";
import { BackLink } from "@/components/ui/BackLink";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { getSessionUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { formatDate } from "@/lib/format";
import { roleLabels } from "@/lib/labels";
import {
  buildConnectionStateMap,
  type ConnectionRow,
  type ConnectionState,
} from "@/lib/networking";
import { socialLinksFromJson } from "@/lib/profile-display";
import { getServerClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation";
import type { Json, UserRole } from "@/types/database";

export const metadata: Metadata = {
  title: "پروفایل عضو",
  robots: { index: false, follow: false },
};

type MemberProfileRow = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  profession: string | null;
  bio: string | null;
  interests: string[] | null;
  social_links: Json;
  role: UserRole;
  is_public: boolean;
  created_at: string;
};

/**
 * Public member profile reached from attendee cards and private chats.
 * Row Level Security decides visibility: public profiles (and speakers, the
 * viewer's own row, admins) are returned; hidden or unknown ids fall through
 * to the friendly "not available" card below.
 */
export default async function MemberProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isUuid(id) || !isSupabaseConfigured) notFound();

  const supabase = await getServerClient();
  if (!supabase) notFound();

  const viewer = await getSessionUser();
  const isSelf = viewer?.id === id;

  const [profileResult, connectionsResult] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "id, full_name, avatar_url, profession, bio, interests, social_links, role, is_public, created_at",
      )
      .eq("id", id)
      .maybeSingle(),
    viewer && !isSelf
      ? supabase
          .from("connections")
          .select("id, requester_id, receiver_id, status")
          .or(`requester_id.eq.${viewer.id},receiver_id.eq.${viewer.id}`)
      : Promise.resolve({ data: [] as ConnectionRow[], error: null }),
  ]);

  if (profileResult.error) throw new Error("member-profile-unavailable");

  const profile = profileResult.data as unknown as MemberProfileRow | null;

  if (!profile) {
    return (
      <section className="py-12 sm:py-16">
        <Container>
          <div className="mx-auto max-w-md">
            <BackLink href="/events" />
            <Card className="mt-4 p-8 text-center">
              <h1 className="text-lg font-bold text-navy">این پروفایل در دسترس نیست</h1>
              <p className="mt-2 text-sm leading-7 text-ink-muted">
                ممکن است این عضو پروفایل خود را خصوصی کرده باشد یا این نشانی معتبر نباشد.
              </p>
              <ButtonLink href="/events" variant="outline" className="mt-5">
                مشاهده رویدادها
              </ButtonLink>
            </Card>
          </div>
        </Container>
      </section>
    );
  }

  const displayName = profile.full_name ?? "عضو مهر دانا";
  const links = socialLinksFromJson(profile.social_links);
  const interests = profile.interests ?? [];

  const connectionState: ConnectionState = viewer
    ? (buildConnectionStateMap(
        (connectionsResult.data ?? []) as unknown as ConnectionRow[],
        viewer.id,
      ).get(id) ?? { kind: "none" })
    : { kind: "none" };

  return (
    <section className="py-8 sm:py-12">
      <Container>
        <div className="mx-auto w-full max-w-3xl">
          <BackLink href="/events" />

          <Card className="mt-4 overflow-hidden">
            <div className="p-5 sm:p-6">
              <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:text-start">
                <Avatar
                  src={profile.avatar_url}
                  name={profile.full_name}
                  size={96}
                  className="size-24 shrink-0 text-3xl"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                    <h1 className="text-xl font-bold text-navy sm:text-2xl">{displayName}</h1>
                    {profile.role !== "user" ? (
                      <Badge tone="gold">{roleLabels[profile.role]}</Badge>
                    ) : null}
                    {isSelf && !profile.is_public ? <Badge>پروفایل مخفی</Badge> : null}
                  </div>

                  {profile.profession ? (
                    <p className="mt-1 text-sm text-ink-muted">{profile.profession}</p>
                  ) : null}

                  <p className="mt-2 text-xs text-ink-muted">
                    عضو از {formatDate(profile.created_at)}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-3 border-t border-line pt-4 sm:justify-start">
                {isSelf ? (
                  <ButtonLink href="/profile" size="sm" variant="outline">
                    ویرایش پروفایل
                  </ButtonLink>
                ) : viewer ? (
                  <div className="w-full sm:w-auto sm:min-w-40">
                    <ConnectButton attendeeId={profile.id} state={connectionState} />
                  </div>
                ) : (
                  <ButtonLink
                    href={`/login?next=${encodeURIComponent(`/members/${profile.id}`)}`}
                    size="sm"
                  >
                    ورود برای ارتباط
                  </ButtonLink>
                )}
              </div>
            </div>

            <div className="space-y-5 border-t border-line px-5 py-5 sm:px-6">
              <div>
                <h2 className="text-sm font-bold text-navy">درباره</h2>
                {profile.bio ? (
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-8 text-ink">
                    {profile.bio}
                  </p>
                ) : (
                  <p className="mt-1.5 text-sm leading-8 text-ink-muted">
                    توضیحی ثبت نشده است.
                  </p>
                )}
              </div>

              {interests.length > 0 ? (
                <div>
                  <h2 className="text-sm font-bold text-navy">علاقه‌مندی‌ها</h2>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {interests.map((interest) => (
                      <li key={interest}>
                        <Badge>{interest}</Badge>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {links.length > 0 ? (
                <div>
                  <h2 className="text-sm font-bold text-navy">شبکه‌های اجتماعی</h2>
                  <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
                    {links.map((link) => (
                      <li key={link.label}>
                        <a
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-navy hover:text-teal-strong hover:underline"
                        >
                          {link.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </Card>
        </div>
      </Container>
    </section>
  );
}
