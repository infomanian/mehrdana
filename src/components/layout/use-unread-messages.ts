"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

import { getUnreadMessageCount } from "@/app/messages/actions";

const POLL_MS = 20_000;

/**
 * One shared poller for the whole page: the header button and the mobile tab
 * bar subscribe to the same value, so only a single request runs per interval.
 */
let currentCount = 0;
let inFlight = false;
let timer: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<(value: number) => void>();

/**
 * Mirrors the session check in the proxy: without a Supabase auth cookie the
 * visitor is signed out, so the badge polls nothing.
 */
function hasAuthCookie(): boolean {
  return /(^|;\s*)sb-[^=;]+-auth-token/.test(document.cookie);
}

function emit(value: number) {
  if (value === currentCount) return;
  currentCount = value;
  for (const listener of listeners) listener(value);
}

async function refresh() {
  if (!hasAuthCookie()) {
    emit(0);
    return;
  }
  if (inFlight) return;

  inFlight = true;
  try {
    emit(await getUnreadMessageCount());
  } finally {
    inFlight = false;
  }
}

function onVisibility() {
  if (!document.hidden) void refresh();
}

function start() {
  if (timer !== null) return;
  timer = setInterval(() => {
    if (!document.hidden) void refresh();
  }, POLL_MS);
  document.addEventListener("visibilitychange", onVisibility);
}

function stop() {
  if (timer === null) return;
  clearInterval(timer);
  timer = null;
  document.removeEventListener("visibilitychange", onVisibility);
}

/**
 * Live unread private-message count. Polling (instead of Realtime) keeps the
 * badge working even when the Realtime connection is unavailable, and it pauses
 * while the tab is in the background.
 */
export function useUnreadMessages(): number {
  const [count, setCount] = useState(currentCount);
  const pathname = usePathname();

  useEffect(() => {
    listeners.add(setCount);
    start();
    void refresh();

    return () => {
      listeners.delete(setCount);
      if (listeners.size === 0) stop();
    };
  }, []);

  // Opening or leaving a thread changes what counts as read.
  useEffect(() => {
    void refresh();
  }, [pathname]);

  return count;
}

/** Re-reads the total on demand, e.g. right after a thread is marked as read. */
export function refreshUnreadMessages(): void {
  void refresh();
}
