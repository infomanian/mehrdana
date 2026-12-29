import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DmThread } from "@/components/messages/DmThread";
import { MessengerSidebar } from "@/components/messages/MessengerSidebar";
import { Avatar } from "@/components/ui/Avatar";
import { BackLink } from "@/components/ui/BackLink";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { requireSession } from "@/lib/auth";
import { MESSAGE_PAGE_SIZE } from "@/lib/chat";
import { buildUnreadCountMap, type Conversation, type DmMessage, type DmUnreadCount, type IncomingRequest } from "@/lib/networking";
import { isUuid } from "@/lib/validation";

export const metadata: Metadata = {
  title: "گفتگو",
  robots: { index: false, follow: false },
};

export default async function DmThreadPage({
  params,
}: {
  params: Promise<{ connectionId: string }>;
}) {
  const { connectionId } = await params;
  if (!isUuid(connectionId)) notFound();

  const { supabase, user } = await requireSession(`/messages/${connectionId}`);

  const { data: canMessage } = await supabase.rpc("can_message_connection", {
    p_connection_id: connectionId,
  });

  if (!canMessage) {
    return (
      <section className="py-16">
        <Container>
          <Card className="mx-auto max-w-md p-8 text-center">
            <h1 className="text-lg font-bold text-navy">گفتگو در دسترس نیست</h1>
            <p className="mt-2 text-sm leading-7 text-ink-muted">
              این گفتگو در دسترس شما نیست یا یکی از طرفین ارتباط را قطع کرده است.
            </p>
            <ButtonLink href="/messages" variant="outline" className="mt-5">
              بازگشت به پیام‌رسان
            </ButtonLink>
          </Card>
        </Container>
      </section>
    );
  }

  const [
    partnerResult,
    messagesResult,
    profileResult,
    conversationsResult,
    requestsResult,
    unreadResult,
  ] = await Promise.all([
    supabase.rpc("get_connection_partner", { p_connection_id: connectionId }),
    supabase.rpc("get_direct_messages", {
      p_connection_id: connectionId,
      p_before: null,
      p_limit: MESSAGE_PAGE_SIZE,
    }),
    supabase.from("profiles").select("full_name, avatar_url").eq("id", user.id).maybeSingle(),
    supabase.rpc("get_conversations"),
    supabase.rpc("get_incoming_requests"),
    supabase.rpc("get_dm_unread_counts"),
  ]);

  const partner = partnerResult.data?.[0] ?? null;
  const messages = (messagesResult.data ?? []) as DmMessage[];
  const profile = profileResult.data;
  const conversations = (conversationsResult.data ?? []) as Conversation[];
  const requests = (requestsResult.data ?? []) as IncomingRequest[];
  const unreadCounts = buildUnreadCountMap((unreadResult.data ?? []) as DmUnreadCount[]);

  return (
    <section className="py-6 sm:py-8">
      <Container>
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-4 lg:grid-cols-[20rem_1fr] lg:items-start">
            <div className="hidden lg:block">
              <MessengerSidebar
                conversations={conversations}
                requests={requests}
                activeConnectionId={connectionId}
                unreadCounts={unreadCounts}
              />
            </div>

            <div className="min-w-0">
              <BackLink href="/messages">بازگشت به پیام‌رسان</BackLink>

              <div className="mt-2 flex items-center gap-3">
                {partner?.other_id ? (
                  <Link
                    href={`/members/${partner.other_id}`}
                    className="group flex min-w-0 items-center gap-3"
                    title="مشاهده پروفایل"
                  >
                    <Avatar
                      src={partner.other_avatar}
                      name={partner.other_name}
                      size={40}
                      className="size-10 shrink-0 text-sm"
                    />
                    <h1 className="truncate text-xl font-bold text-navy transition-colors group-hover:text-teal-strong group-hover:underline">
                      {partner.other_name ?? "عضو مهر دانا"}
                    </h1>
                  </Link>
                ) : (
                  <>
                    <Avatar
                      src={partner?.other_avatar}
                      name={partner?.other_name}
                      size={40}
                      className="size-10 shrink-0 text-sm"
                    />
                    <h1 className="truncate text-xl font-bold text-navy">
                      {partner?.other_name ?? "عضو مهر دانا"}
                    </h1>
                  </>
                )}
              </div>

              <div className="mt-4">
                <DmThread
                  connectionId={connectionId}
                  currentUserId={user.id}
                  currentUserName={profile?.full_name ?? null}
                  currentUserAvatar={profile?.avatar_url ?? null}
                  initialMessages={messages}
                  otherId={partner?.other_id ?? ""}
                />
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
