"use client";

import { useSyncExternalStore } from "react";

/** How many screens down the button appears, and from how many the way back is a jump. */
const SHOW = 1.5, FAR = 6;

const onMove = (f: () => void) => {
  addEventListener("scroll", f, { passive: true });
  addEventListener("resize", f);
  return () => {
    removeEventListener("scroll", f);
    removeEventListener("resize", f);
  };
};

export function ToTop() {
  const shown = useSyncExternalStore(onMove, () => scrollY > innerHeight * SHOW, () => false);
  if (!shown) return null;
  return (
    <button
      type="button" className="totop" aria-label="Back to the top"
      onClick={() => {
        const jump = scrollY > innerHeight * FAR || matchMedia("(prefers-reduced-motion: reduce)").matches;
        scrollTo({ top: 0, behavior: jump ? "instant" : "smooth" });
      }}
    >
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20V5M5.500 11.500 12 5l6.500 6.500" /></svg>
    </button>
  );
}
