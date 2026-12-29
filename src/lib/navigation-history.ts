/**
 * Tracks whether the browser has an in-app page to go back to.
 *
 * The back link should return to the previous page when the user navigated
 * inside the app, but fall back to a safe parent route on direct visits, shared
 * links and PWA cold starts. Modern Chromium browsers expose the Navigation API
 * (used by Android WebView too); elsewhere a small pathname-depth counter is
 * kept in memory.
 */

type NavigationApiEntry = { index?: number };

type WindowWithNavigation = Window & {
  navigation?: { currentEntry?: NavigationApiEntry | null };
};

let startIndex: number | null = null;
let fallbackDepth = 0;
let popped = false;

function navigationApiIndex(): number | null {
  if (typeof window === "undefined") return null;
  const index = (window as WindowWithNavigation).navigation?.currentEntry?.index;
  return typeof index === "number" ? index : null;
}

/** Captures the entry the app started on; called once by NavigationTracker. */
export function initNavigationHistory(): void {
  startIndex = navigationApiIndex();
}

/** Marks an upcoming pathname change as a browser back/forward move. */
export function notePopState(): void {
  popped = true;
  window.setTimeout(() => {
    popped = false;
  }, 500);
}

/** Called by NavigationTracker whenever the pathname actually changes. */
export function notePathnameChange(): void {
  if (popped) {
    popped = false;
    fallbackDepth = Math.max(0, fallbackDepth - 1);
    return;
  }
  fallbackDepth += 1;
}

/** True when router.back() stays inside the app session. */
export function hasInAppHistory(): boolean {
  const index = navigationApiIndex();
  if (index !== null && startIndex !== null) return index > startIndex;
  return fallbackDepth > 0;
}
