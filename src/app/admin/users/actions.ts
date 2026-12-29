"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/admin";
import { getServiceClient } from "@/lib/supabase/admin";
import {
  isUuid,
  normalizeEmail,
  validateEmail,
  type FieldErrors,
} from "@/lib/validation";
import type { UserRole } from "@/types/database";

export type CreateUserState = {
  ok?: boolean;
  message?: string;
  errors?: FieldErrors;
};

const MAX_FULL_NAME = 80;

/**
 * Creates a new auth user from the admin panel. Sign-in stays passwordless, so
 * the account only needs an email; `email_confirm: true` lets the person log
 * in immediately with their one-time email code. The database trigger
 * (`handle_new_user`) creates the matching profile row and copies the name.
 *
 * Only the service-role client can call the Auth Admin API, so this action is
 * strictly gated by `requireAdmin` and never exposes the key to the browser.
 */
export async function createUser(
  _previous: CreateUserState,
  formData: FormData,
): Promise<CreateUserState> {
  await requireAdmin("/admin/users");

  const email = normalizeEmail(formData.get("email"));
  const fullName = String(formData.get("full_name") ?? "").trim();

  const errors: FieldErrors = {};
  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;
  if (fullName.length > MAX_FULL_NAME) {
    errors.full_name = `نام و نام خانوادگی حداکثر ${MAX_FULL_NAME} نویسه می‌تواند باشد.`;
  }

  if (Object.keys(errors).length > 0) {
    return { errors, message: "لطفاً موارد مشخص‌شده را اصلاح کنید." };
  }

  const service = getServiceClient();
  if (!service) {
    return { message: "ساخت کاربر در حال حاضر در دسترس نیست. کلید سرویس روی سرور تنظیم نشده است." };
  }

  const { error } = await service.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });

  if (error) {
    const text = error.message.toLowerCase();
    if (
      error.code === "email_exists" ||
      error.code === "user_already_exists" ||
      text.includes("already") ||
      text.includes("registered")
    ) {
      return {
        errors: { email: "این ایمیل قبلاً ثبت شده است." },
        message: "کاربری با این ایمیل از قبل وجود دارد.",
      };
    }
    if (text.includes("invalid") && text.includes("email")) {
      return {
        errors: { email: "ایمیل معتبر نیست." },
        message: "ایمیل واردشده معتبر نیست.",
      };
    }
    return { message: "ساخت کاربر انجام نشد. چند لحظه بعد دوباره تلاش کنید." };
  }

  revalidatePath("/admin/users");
  revalidatePath("/admin");
  return {
    ok: true,
    message: "کاربر ساخته شد. این کاربر می‌تواند با همین ایمیل و کد یک‌بارمصرف وارد شود.",
  };
}

export async function setUserBanned(
  userId: string,
  banned: boolean,
): Promise<{ ok: boolean; message?: string }> {
  if (!isUuid(userId)) return { ok: false, message: "شناسه کاربر معتبر نیست." };

  const { supabase, user } = await requireAdmin("/admin/users");
  if (userId === user.id) return { ok: false, message: "نمی‌توانید خودتان را بن کنید." };

  const { error } = await supabase
    .from("profiles")
    .update(
      banned
        ? { is_banned: true, banned_at: new Date().toISOString(), banned_by: user.id }
        : { is_banned: false, banned_at: null, banned_by: null },
    )
    .eq("id", userId);

  if (error) return { ok: false, message: "تغییر وضعیت انجام نشد. دوباره تلاش کنید." };

  revalidatePath("/admin/users");
  revalidatePath("/admin/reports");
  return { ok: true };
}

const USER_ROLES: readonly UserRole[] = ["user", "speaker", "admin"];

/** Changes a user's role (e.g. promote to admin). Only other admins may do this. */
export async function setUserRole(
  userId: string,
  role: UserRole,
): Promise<{ ok: boolean; message?: string }> {
  if (!isUuid(userId)) return { ok: false, message: "شناسه کاربر معتبر نیست." };
  if (!USER_ROLES.includes(role)) return { ok: false, message: "نقش انتخابی معتبر نیست." };

  const { supabase, user } = await requireAdmin("/admin/users");
  if (userId === user.id) {
    return { ok: false, message: "نمی‌توانید سطح دسترسی خودتان را تغییر دهید." };
  }

  const { error } = await supabase.from("profiles").update({ role }).eq("id", userId);
  if (error) return { ok: false, message: "تغییر سطح دسترسی انجام نشد. دوباره تلاش کنید." };

  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${userId}`);
  return { ok: true };
}
