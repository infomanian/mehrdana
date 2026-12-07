import Link from "next/link";

import { MemberSearch } from "@/components/messages/MemberSearch";
import { RequestActions } from "@/components/messages/RequestActions";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ChatIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { formatEventTime, formatNumber } from "@/lib/format";
import type { Conversation, IncomingRequest } from "@/lib/networking";

/**
 * Telegram-style sidebar: find a member, answer pending friend requests and
 * jump between private conversations. The active chat is highlighted.
 */
export function MessengerSidebar({
  conversations,
  requests,
  activeConnectionId,
  unreadCounts,
}: {
  conversations: Conversation[];
  requests: IncomingRequest[];
  activeConnectionId?: string;
  unreadCounts?: Record<string, number>;
}) {
  return (
    <aside className="space-y-3">
      <Card className="p-4">
        <h2 className="text-sm font-bold text-navy">جست‌وجو و درخواست دوستی</h2>
        <div className="mt-2.5">
          <MemberSearch />
        </div>
      </Card>

      {requests.length > 0 ? (
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
            <h2 className="text-sm font-bold text-navy">درخواست‌های دوستی</h2>
            <Badge tone="gold">{requests.length}</Badge>
          </div>

          <ul className="divide-y divide-line">
            {requests.map((request) => (
              <li key={request.connection_id} className="flex items-center gap-2.5 px-4 py-3">
                <Avatar
                  src={request.avatar_url}
                  name={request.full_name}
                  className="size-9 shrink-0 text-xs"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-navy">
                    {request.full_name ?? "عضو مهر دانا"}
                  </p>
                  {request.profession ? (
                    <p className="truncate text-[11px] text-ink-muted">{request.profession}</p>
                  ) : null}
                </div>
                <RequestActions connectionId={request.connection_id} />
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
          <h2 className="text-sm font-bold text-navy">گفتگوها</h2>
          <Badge>{conversations.length}</Badge>
        </div>

        {conversations.length === 0 ? (
          <div className="px-4 py-6 text-center">
            <span className="mx-auto inline-flex size-10 items-center justify-center rounded-full bg-navy/8 text-navy">
              <ChatIcon className="size-5" />
            </span>
            <p className="mt-3 text-xs leading-6 text-ink-muted">
              هنوز گفتگویی ندارید. یک کاربر را جست‌وجو کنید و درخواست دوستی بفرستید.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {conversations.map((conversation) => {
              const active = conversation.connection_id === activeConnectionId;
              const unread =
                conversation.connection_id === activeConnectionId
                  ? 0
                  : (unreadCounts?.[conversation.connection_id] ?? 0);
              return (
                <li key={conversation.connection_id}>
                  <Link
                    href={`/messages/${conversation.connection_id}`}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-2.5 px-4 py-3 transition-colors hover:bg-canvas",
                      active && "bg-canvas",
                    )}
                  >
                    <Avatar
                      src={conversation.other_avatar}
                      name={conversation.other_name}
                      className="size-9 shrink-0 text-xs"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-navy">
                        {conversation.other_name ?? "عضو مهر دانا"}
                      </p>
                      <p
                        className={cn(
                          "truncate text-[11px]",
                          unread > 0 ? "font-medium text-ink" : "text-ink-muted",
                        )}
                      >
                        {conversation.last_message ?? "گفتگو را شروع کنید"}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      {unread > 0 ? (
                        <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[10px] leading-5 font-bold text-white">
                          {formatNumber(unread)}
                        </span>
                      ) : null}
                      {conversation.last_message_at ? (
                        <time className="text-[10px] text-ink-muted">
                          {formatEventTime(conversation.last_message_at)}
                        </time>
                      ) : null}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </aside>
  );
}
