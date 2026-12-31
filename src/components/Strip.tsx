"use client";

import { useImperativeHandle, useRef, type Ref } from "react";
import type { Plan } from "@/data/plans";

export type StripHandle = { set(km: number, alt: number): void };

const MAX = 2700;

function profile({ legs }: Plan) {
  const at = [0];
  legs.forEach((l) => at.push(at[at.length - 1] + l.km));
  const total = at[at.length - 1];
  const line = legs
    .flatMap((l, i) => l.pts.map((p, j) => [((at[i] + (l.km * j) / (l.pts.length - 1)) / total) * 1000, 100 - (p[2] / MAX) * 100]))
    .filter((_, i) => i % 3 === 0)
    .map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`)
    .join("L");
  return { at, total, area: `M0 100L${line}L1000 100Z` };
}

/** The altitude of the whole drive, doubling as navigation between stops. */
export function Strip({ ref, plan, onPick }: { ref: Ref<StripHandle>; plan: Plan; onPick: (i: number) => void }) {
  const box = useRef<HTMLElement>(null);
  const { at, total, area } = profile(plan), STOPS = plan.stops;
  useImperativeHandle(ref, () => ({
    set(km, alt) {
      box.current?.style.setProperty("--p", `${(km / total) * 100}%`);
      box.current?.style.setProperty("--a", `${(alt / MAX) * 100}%`);
    },
  }), [total]);
  return (
    <nav className="strip" ref={box} aria-label="Stops along the route">
      <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path d={area} /></svg>
      <svg className="strip-done" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path d={area} /></svg>
      <span className="strip-car" aria-hidden="true" />
      {STOPS.map((s, i) => (
        <button key={s.id} type="button" style={{ left: `${(at[i] / total) * 100}%` }} onClick={() => onPick(i)} aria-label={i === STOPS.length - 1 ? "Wanaparthy, home again" : s.name}>
          <span>{s.name}</span>
        </button>
      ))}
    </nav>
  );
}
