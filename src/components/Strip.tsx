"use client";

import { useImperativeHandle, useRef, type Ref } from "react";
import route from "@/data/route.json";
import { STOPS } from "@/data/stops";

export type StripHandle = { set(km: number, alt: number): void };

const TOTAL = route.reduce((a, l) => a + l.km, 0);
const MAX = 2700;
const AT: number[] = [0];
route.forEach((l) => AT.push(AT[AT.length - 1] + l.km));

const line = route
  .flatMap((l, i) => l.pts.map((p, j) => [((AT[i] + (l.km * j) / (l.pts.length - 1)) / TOTAL) * 1000, 100 - (p[2] / MAX) * 100]))
  .filter((_, i) => i % 3 === 0)
  .map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`)
  .join("L");
const AREA = `M0 100L${line}L1000 100Z`;

/** The altitude of the whole drive, doubling as navigation between stops. */
export function Strip({ ref, onPick }: { ref: Ref<StripHandle>; onPick: (i: number) => void }) {
  const box = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => ({
    set(km, alt) {
      box.current?.style.setProperty("--p", `${(km / TOTAL) * 100}%`);
      box.current?.style.setProperty("--a", `${(alt / MAX) * 100}%`);
    },
  }), []);
  return (
    <nav className="strip" ref={box} aria-label="Stops along the route">
      <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path d={AREA} /></svg>
      <svg className="strip-done" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path d={AREA} /></svg>
      <span className="strip-car" aria-hidden="true" />
      {STOPS.map((s, i) => (
        <button key={s.id} type="button" style={{ left: `${(AT[i] / TOTAL) * 100}%` }} onClick={() => onPick(i)} aria-label={i === STOPS.length - 1 ? "Wanaparthy, home again" : s.name}>
          <span>{s.name}</span>
        </button>
      ))}
    </nav>
  );
}
