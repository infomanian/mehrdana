"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

import { Card } from "@/components/ui/Card";
import { Field, describedBy, inputStyles } from "@/components/ui/Field";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { cn } from "@/lib/cn";

import { createUser, type CreateUserState } from "./actions";

const initial: CreateUserState = {};

/** Admin-only form that creates a new email sign-in account. */
export function AddUserForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action] = useActionState(createUser, initial);

  useEffect(() => {
    if (!state.ok) return;
    formRef.current?.reset();
    router.refresh();
  }, [state.ok, router]);

  return (
    <Card className="mt-5 max-w-2xl p-5 sm:p-6">
      <h2 className="text-base font-bold text-navy">افزودن کاربر جدید</h2>
      <p className="mt-1 text-xs leading-6 text-ink-muted">
        کاربر با ایمیل واردشده ساخته می‌شود و می‌تواند با همان ایمیل و کد یک‌بارمصرف وارد
        شود.
      </p>

      <form ref={formRef} action={action} className="mt-4 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="new-user-email" label="ایمیل" error={state.errors?.email}>
            <input
              id="new-user-email"
              name="email"
              type="email"
              dir="ltr"
              required
              maxLength={254}
              autoComplete="off"
              placeholder="name@example.com"
              aria-invalid={state.errors?.email ? true : undefined}
              aria-describedby={describedBy("new-user-email", undefined, state.errors?.email)}
              className={cn(inputStyles, "text-start")}
            />
          </Field>

          <Field
            id="new-user-name"
            label="نام و نام خانوادگی (اختیاری)"
            error={state.errors?.full_name}
          >
            <input
              id="new-user-name"
              name="full_name"
              type="text"
              maxLength={80}
              autoComplete="off"
              placeholder="مثلاً سارا احمدی"
              aria-invalid={state.errors?.full_name ? true : undefined}
              aria-describedby={describedBy("new-user-name", undefined, state.errors?.full_name)}
              className={inputStyles}
            />
          </Field>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
          <SubmitButton size="sm" pendingLabel="در حال ساخت…">
            افزودن کاربر
          </SubmitButton>

          <p
            role="status"
            aria-live="polite"
            className={cn(
              "text-xs leading-6",
              state.message
                ? state.ok
                  ? "text-verified-strong"
                  : "text-accent-strong"
                : "sr-only",
            )}
          >
            {state.message ?? ""}
          </p>
        </div>
      </form>
    </Card>
  );
}
