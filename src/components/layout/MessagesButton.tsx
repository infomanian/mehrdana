"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { ChatIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";

import { useUnreadMessages } from "./use-unread-messages";

/**
 * Header shortcut to the messenger. The red badge appears as soon as the
 * unread count is known, so new private messages are noticed without opening
 * the chat first.
 */
export function MessagesButton() {
  const unread = useUnreadMessages();
  const pathname = usePathname();
  const active = pathname === "/messages" || pathname.startsWith("/messages/");

  return (
    <Link
      href="/messages"
      aria-label={
        unread > 0 ? `پیام‌ها، ${formatNumber(unread)} پیام خوانده‌نشده` : "پیام‌ها"
      }
      title="پیام‌ها"
      className={cn(
        "relative inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-line text-navy transition-colors hover:bg-canvas",
        active && "bg-canvas",
      )}
    >
      <ChatIcon className="size-5" />
      {unread > 0 ? (
        <span className="absolute -top-1 -end-1 inline-flex min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[10px] leading-5 font-bold text-white">
          {unread > 9 ? "۹+" : formatNumber(unread)}
        </span>
      ) : null}
    </Link>
  );
}
