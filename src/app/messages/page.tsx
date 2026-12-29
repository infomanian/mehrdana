import type { Metadata } from "next";

import { MessengerSidebar } from "@/components/messages/MessengerSidebar";
import { BackLink } from "@/components/ui/BackLink";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { ChatIcon } from "@/components/ui/icons";
import { requireSession } from "@/lib/auth";
import { buildUnreadCountMap, type Conversation, type DmUnreadCount, type IncomingRequest } from "@/lib/networking";

export const metadata: Metadata = {
  title: "پیام‌رسان",
  robots: { index: false, follow: false },
};

export default async function MessagesPage() {
  const { supabase } = await requireSession("/messages");

  const [conversationsResult, requestsResult, unreadResult] = await Promise.all([
    supabase.rpc("get_conversations"),
    supabase.rpc("get_incoming_requests"),
    supabase.rpc("get_dm_unread_counts"),
  ]);

  const conversations = (conversationsResult.data ?? []) as Conversation[];
  const requests = (requestsResult.data ?? []) as IncomingRequest[];
  const unreadCounts = buildUnreadCountMap((unreadResult.data ?? []) as DmUnreadCount[]);

  return (
    <section className="py-6 sm:py-8">
      <Container>
        <div className="mx-auto max-w-6xl">
          <BackLink href="/" />
          <h1 className="mt-2 text-2xl font-bold text-navy">پیام‌رسان</h1>
          <p className="mt-1 text-sm leading-7 text-ink-muted">
            یک کاربر را پیدا کنید، درخواست دوستی بفرستید و پس از پذیرش گفتگوی خصوصی
            داشته باشید.
          </p>

          <div className="mt-5 grid gap-4 lg:grid-cols-[20rem_1fr] lg:items-start">
            <MessengerSidebar
              conversations={conversations}
              requests={requests}
              unreadCounts={unreadCounts}
            />

            <Card className="hidden min-h-[24rem] flex-col items-center justify-center p-10 text-center lg:flex">
              <span className="inline-flex size-12 items-center justify-center rounded-full bg-navy/8 text-navy">
                <ChatIcon className="size-6" />
              </span>
              <h2 className="mt-4 text-base font-bold text-navy">یک گفتگو را انتخاب کنید</h2>
              <p className="mx-auto mt-2 max-w-sm text-xs leading-7 text-ink-muted">
                گفتگوهای شما در ستون کنار فهرست شده‌اند. برای شروع گفتگوی تازه، نام کاربر
                را جست‌وجو کنید و درخواست دوستی بفرستید.
              </p>
            </Card>
          </div>
        </div>
      </Container>
    </section>
  );
}
