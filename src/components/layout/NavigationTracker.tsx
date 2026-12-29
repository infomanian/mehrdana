"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

import {
  initNavigationHistory,
  notePathnameChange,
  notePopState,
} from "@/lib/navigation-history";

/**
 * Invisible shell component that feeds route changes to the back-link helper.
 * Rendered once in the root layout so every BackLink shares the same history.
 */
export function NavigationTracker() {
  const pathname = usePathname();
  const previousPath = useRef<string | null>(null);

  useEffect(() => {
    initNavigationHistory();
    window.addEventListener("popstate", notePopState);
    return () => window.removeEventListener("popstate", notePopState);
  }, []);

  useEffect(() => {
    if (previousPath.current !== null && previousPath.current !== pathname) {
      notePathnameChange();
    }
    previousPath.current = pathname;
  }, [pathname]);

  return null;
}
