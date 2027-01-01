"use client";

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { bringOldChoices } from "@/lib/trip";
import { useSync } from "@/lib/sync";

const TABS = [
  { id: "route", name: "Route", icon: "M6 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM18 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM8.5 18.5H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.5" },
  { id: "days", name: "Days", icon: "M4 6.5h16v14H4zM4 11h16M8.5 3.5v5M15.500 3.5v5" },
  { id: "costs", name: "Costs", icon: "M6.500 4h11M6.500 9h11M6.500 4H10a5 5 0 0 1 0 10H6.500L15 21" },
  { id: "before", name: "Checklist", icon: "M3.500 6.500 5.500 8.500 9 4.500M3.500 16.500l2 2 3.500-4M13 7h7.500M13 17h7.500" },
  { id: "notes", name: "Notes", icon: "M5 3.500h14v11.500L13.500 20.500H5zM19 15h-5.500v5.500M8.500 8h7M8.500 12h4" },
] as const;
type Tab = (typeof TABS)[number]["id"];

/** Below this width each tab is its own screen. Must match the phone styles in globals.css. */
const PHONE = "(max-width: 760px)";

const tabFor = (hash: string): Tab => {
  const id = hash.slice(1);
  // Anything else is a stop on the route
  return id === "estimates" ? "costs" : (TABS.find((t) => t.id === id)?.id ?? "route");
};
const onHash = (f: () => void) => {
  addEventListener("hashchange", f);
  return () => removeEventListener("hashchange", f);
};
/** The size of a photo this screen will ask for. Photos further down have not picked one yet. */
function photoUrl(img: HTMLImageElement) {
  if (img.currentSrc) return img.currentSrc;
  const wide = (innerWidth <= 760 ? innerWidth * 0.92 : 440) * devicePixelRatio;
  const sizes = img.srcset.split(", ").map((s) => s.split(" "));
  return new URL((sizes.find(([, w]) => parseInt(w) >= wide) ?? sizes[sizes.length - 1])[0], location.origin).href;
}
const useLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function AppShell({ children }: { children: ReactNode }) {
  const hash = useSyncExternalStore(onHash, () => location.hash, () => "");
  const tab = tabFor(hash);
  const places = useRef<Partial<Record<Tab, number>>>({});
  const shown = useRef<Tab>("route");

  useEffect(bringOldChoices, []);
  useSync();

  useLayout(() => {
    const changed = shown.current !== tab;
    shown.current = tab;
    if (!matchMedia(PHONE).matches) return;
    const id = hash.slice(1), target = id && !TABS.some((t) => t.id === id) ? document.getElementById(id) : null;
    if (target) target.scrollIntoView({ behavior: "instant", block: "start" });
    else if (changed) scrollTo({ top: places.current[tab] ?? 0, behavior: "instant" });
  }, [tab, hash]);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
    // Hand over what the first visit loaded, and this plan's photos, so all of it opens without a signal
    const keep = async () => {
      const worker = (await navigator.serviceWorker.ready).active;
      const loaded = performance.getEntriesByType("resource").map((e) => e.name);
      worker?.postMessage({ keep: [...loaded, ...[...document.querySelectorAll<HTMLImageElement>(".journey img")].map(photoUrl)] });
    };
    // After the page itself is done, so the photos do not slow it down
    const later = setTimeout(() => void keep(), 4000);
    const again = () => {
      for (const img of document.images) if (img.complete && !img.naturalWidth) img.srcset = `${img.srcset}`;
    };
    addEventListener("online", again);
    return () => {
      clearTimeout(later);
      removeEventListener("online", again);
    };
  }, []);

  return (
    <div
      className="app" data-tab={tab}
      onClickCapture={(e) => {
        // Each tab keeps its own place, noted before the link moves the page
        if ((e.target as Element).closest('a[href^="#"]')) places.current[tab] = scrollY;
      }}
    >
      {children}
      <nav className="tabs" aria-label="Sections">
        {TABS.map((t) => (
          <a
            key={t.id} href={`#${t.id}`} aria-current={t.id === tab ? "page" : undefined}
            onClick={() => {
              if (t.id === tab) scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={t.icon} /></svg>
            {t.name}
          </a>
        ))}
      </nav>
    </div>
  );
}
