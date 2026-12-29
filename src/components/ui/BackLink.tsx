"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent, ReactNode } from "react";

import { ArrowIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { hasInAppHistory } from "@/lib/navigation-history";

/**
 * "Back" link shown at the top of interior pages. It returns to the previous
 * page when the user navigated inside the app, and falls back to a safe parent
 * route on direct visits or shared links. Without JavaScript the anchor still
 * points at the fallback, so navigation never breaks.
 */
export function BackLink({
  href,
  children = "بازگشت",
  className,
}: {
  href: string;
  children?: ReactNode;
  className?: string;
}) {
  const router = useRouter();

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    if (!hasInAppHistory()) return;
    event.preventDefault();
    router.back();
  }

  return (
    <Link
      href={href}
      onClick={handleClick}
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted transition-colors hover:text-teal-strong hover:underline",
        className,
      )}
    >
      <ArrowIcon className="size-3.5 rotate-180" />
      {children}
    </Link>
  );
}
