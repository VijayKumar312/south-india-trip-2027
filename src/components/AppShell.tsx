"use client";

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { SIGHTS } from "@/data/places";
import { PLANS } from "@/data/plans";
import { bringOldChoices } from "@/lib/trip";
import { useSync } from "@/lib/sync";
import { TABS, Tabs, type Tab } from "./Tabs";

/** Every page under Places: the cards, the stops of any plan, and the places inside them. */
const PLACE_PAGES = ["/places", ...new Set(PLANS.flatMap((p) => p.stops.filter((s) => s.kind !== "home").map((s) => `/places/${s.id}`))), ...SIGHTS.map((s) => `/places/${s.stop}/${s.id}`)];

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
      worker?.postMessage({ keep: [...loaded, ...[...document.querySelectorAll<HTMLImageElement>(".journey img")].map(photoUrl)], pages: PLACE_PAGES });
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
        if ((e.target as Element).closest('a[href^="#"], a[href="/places"]')) places.current[tab] = scrollY;
      }}
    >
      {children}
      <Tabs tab={tab} />
    </div>
  );
}
