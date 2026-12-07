"use server";

import { revalidatePath } from "next/cache";

import { getSessionUser } from "@/lib/auth";
import { MESSAGE_PAGE_SIZE } from "@/lib/chat";
import {
  buildConnectionStateMap,
  type ConnectionRow,
  type ConnectionState,
  type DmMessage,
} from "@/lib/networking";
import { getServerClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation";

async function context() {
  const supabase = await getServerClient();
  const user = await getSessionUser();
  if (!supabase || !user) return null;
  return { supabase, user };
}

export type MemberSearchItem = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  profession: string | null;
  state: ConnectionState;
};

/** Escapes the characters that have a meaning inside a SQL LIKE pattern. */
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (match) => `\\${match}`);
}

/**
 * Finds public members by name so a friend request can be sent from the
 * messenger without going through an event page first. An empty query returns
 * the newest members, which doubles as a small contact directory.
 */
export async function searchMembers(
  query: string,
): Promise<{ members: MemberSearchItem[]; error?: string }> {
  const ctx = await context();
  if (!ctx) return { members: [], error: "auth-required" };

  const term = query.trim();

  const base = ctx.supabase
    .from("profiles")
    .select("id, full_name, avatar_url, profession")
    .eq("is_public", true)
    .neq("id", ctx.user.id)
    .not("full_name", "is", null);

  const { data: profiles, error } = term
    ? await base.ilike("full_name", `%${escapeLike(term)}%`).order("full_name").limit(20)
    : await base.order("created_at", { ascending: false }).limit(12);

  if (error) return { members: [], error: "failed" };

  const { data: connections } = await ctx.supabase
    .from("connections")
    .select("id, requester_id, receiver_id, status")
    .or(`requester_id.eq.${ctx.user.id},receiver_id.eq.${ctx.user.id}`);

  const states = buildConnectionStateMap(
    (connections ?? []) as unknown as ConnectionRow[],
    ctx.user.id,
  );

  return {
    members: (profiles ?? []).map((profile) => ({
      ...profile,
      state: states.get(profile.id) ?? { kind: "none" },
    })) as MemberSearchItem[],
  };
}

/** Sends a friend request. */
export async function sendFriendRequest(
  receiverId: string,
): Promise<{ ok: boolean; message?: string }> {
  if (!isUuid(receiverId)) return { ok: false, message: "شناسه کاربر معتبر نیست." };

  const ctx = await context();
  if (!ctx) return { ok: false, message: "ابتدا وارد حساب شوید." };
  if (receiverId === ctx.user.id) {
    return { ok: false, message: "نمی‌توانید به خودتان درخواست بدهید." };
  }

  const { error } = await ctx.supabase
    .from("connections")
    .insert({ requester_id: ctx.user.id, receiver_id: receiverId });

  if (error) {
    if (error.code === "23505") return { ok: true, message: "درخواست قبلاً ارسال شده است." };
    return { ok: false, message: "ارسال درخواست انجام نشد. دوباره تلاش کنید." };
  }

  revalidatePath("/messages");
  return { ok: true, message: "درخواست دوستی ارسال شد." };
}

/** Accepts or rejects an incoming friend request (receiver only, via RLS). */
export async function respondToRequest(
  connectionId: string,
  action: "accepted" | "rejected",
): Promise<{ ok: boolean; message?: string }> {
  if (!isUuid(connectionId)) return { ok: false, message: "شناسه درخواست معتبر نیست." };

  const ctx = await context();
  if (!ctx) return { ok: false, message: "ابتدا وارد حساب شوید." };

  const { error } = await ctx.supabase
    .from("connections")
    .update({ status: action })
    .eq("id", connectionId);

  if (error) return { ok: false, message: "تغییر وضعیت انجام نشد. دوباره تلاش کنید." };

  revalidatePath("/messages");
  return { ok: true };
}

/** Older direct messages for the "load older" button. */export async function loadOlderDmMessages(
  connectionId: string,
  before: string,
): Promise<{ messages?: DmMessage[]; error?: string }> {
  if (!isUuid(connectionId)) return { error: "invalid" };

  const ctx = await context();
  if (!ctx) return { error: "auth-required" };

  const { data, error } = await ctx.supabase.rpc("get_direct_messages", {
    p_connection_id: connectionId,
    p_before: before ?? null,
    p_limit: MESSAGE_PAGE_SIZE,
  });

  if (error) return { error: "failed" };
  return { messages: (data ?? []) as DmMessage[] };
}

/** Globally blocks a DM partner (freezes the conversation). */export async function blockDmUser(
  blockedId: string,
): Promise<{ ok: boolean; message?: string }> {
  if (!isUuid(blockedId)) return { ok: false, message: "شناسه کاربر معتبر نیست." };

  const ctx = await context();
  if (!ctx) return { ok: false, message: "ابتدا وارد حساب شوید." };
  if (blockedId === ctx.user.id) return { ok: false, message: "نمی‌توانید خودتان را مسدود کنید." };

  const { error } = await ctx.supabase
    .from("user_blocks")
    .insert({ blocker_id: ctx.user.id, blocked_id: blockedId });

  if (error) {
    if (error.code === "23505") return { ok: true, message: "این کاربر قبلاً مسدود شده است." };
    return { ok: false, message: "مسدودسازی انجام نشد. دوباره تلاش کنید." };
  }

  revalidatePath("/messages");
  return { ok: true, message: "کاربر مسدود شد." };
}

/** Unread private messages across all conversations, for the header badge. */
export async function getUnreadMessageCount(): Promise<number> {
  const ctx = await context();
  if (!ctx) return 0;

  const { data, error } = await ctx.supabase.rpc("get_dm_unread_counts");
  if (error || !data) return 0;

  return (data as { unread_count: number }[]).reduce((sum, row) => sum + row.unread_count, 0);
}

/**
 * Stamps a conversation as read for the signed-in user. Called when a thread is
 * opened and again whenever a new message arrives while it stays open, so the
 * badge clears without a manual refresh.
 */
export async function markConversationRead(connectionId: string): Promise<{ ok: boolean }> {
  if (!isUuid(connectionId)) return { ok: false };

  const ctx = await context();
  if (!ctx) return { ok: false };

  const { error } = await ctx.supabase.rpc("mark_connection_read", {
    p_connection_id: connectionId,
  });

  return { ok: !error };
}
