"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/admin";

/**
 * Turns the temporary "every member can join every event" mode on or off.
 *
 * The switch lives in the database (`app_settings.open_event_access`) and is
 * read by `has_event_access`, so event pages and chat rooms follow immediately.
 * Ticket rows and sales figures are never touched.
 */
export async function setOpenEventAccess(
  enabled: boolean,
): Promise<{ ok: boolean; message?: string }> {
  const { supabase, user } = await requireAdmin("/admin");

  const { error } = await supabase
    .from("app_settings")
    .update({ open_event_access: enabled, updated_by: user.id })
    .eq("id", true);

  if (error) return { ok: false, message: "تغییر وضعیت انجام نشد. دوباره تلاش کنید." };

  revalidatePath("/admin");
  revalidatePath("/events");
  revalidatePath("/profile");

  return { ok: true };
}
