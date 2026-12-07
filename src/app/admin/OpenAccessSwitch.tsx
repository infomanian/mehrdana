"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";

import { setOpenEventAccess } from "./actions";

/**
 * Admin switch for the temporary open-access mode.
 *
 * It only flips a database flag; no tickets are issued and no data is removed,
 * so turning it off restores the ticket-only rules exactly as they were.
 */
export function OpenAccessSwitch({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  async function toggle() {
    if (busy) return;
    setBusy(true);
    setMessage(null);

    const result = await setOpenEventAccess(!enabled);
    setBusy(false);

    if (result.ok) {
      setFailed(false);
      setMessage(
        enabled
          ? "دسترسی آزاد خاموش شد؛ از این پس فقط دارندگان بلیت تأییدشده دسترسی دارند."
          : "دسترسی آزاد فعال شد؛ همه‌ی اعضای واردشده می‌توانند در همه‌ی رویدادها شرکت کنند.",
      );
      router.refresh();
    } else {
      setFailed(true);
      setMessage(result.message ?? "تغییر وضعیت انجام نشد.");
    }
  }

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-bold text-navy">دسترسی آزاد به رویدادها</h2>
        <Badge tone={enabled ? "verified" : "neutral"}>
          {enabled ? "فعال" : "خاموش"}
        </Badge>
      </div>

      <p className="mt-2 text-xs leading-7 text-ink-muted">
        با فعال کردن این حالت، همه‌ی کاربران واردشده بدون خرید بلیت به اتاق گفتگو،
        لینک پخش زنده، فایل ضبط و لیست شرکت‌کنندگان همه‌ی رویدادها دسترسی دارند. بلیت‌های
        فروخته‌شده و آمار فروش تغییری نمی‌کند و با خاموش کردن، قوانین قبلی برمی‌گردد.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          type="button"
          size="sm"
          variant={enabled ? "outline" : "primary"}
          disabled={busy}
          onClick={toggle}
        >
          {busy ? "در حال ذخیره…" : enabled ? "خاموش کردن دسترسی آزاد" : "فعال کردن دسترسی آزاد"}
        </Button>
      </div>

      {message ? (
        <p
          role="status"
          aria-live="polite"
          className={cn(
            "mt-3 text-xs leading-6",
            failed ? "text-accent-strong" : "text-verified-strong",
          )}
        >
          {message}
        </p>
      ) : null}
    </Card>
  );
}
