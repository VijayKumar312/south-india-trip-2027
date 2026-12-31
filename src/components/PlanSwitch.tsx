"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { PLANS } from "@/data/plans";
import { schedule, usePlan, viewPlan } from "@/lib/trip";

/** Switch plans without losing your place: the section or stop on screen stays put if the other plan has it. */
function choosePlan(id: string) {
  const mid = innerHeight / 2;
  const here = [...document.querySelectorAll<HTMLElement>(".leg[id], .desk > section[id]")].find((el) => {
    const r = el.getBoundingClientRect();
    return r.top <= mid && r.bottom >= mid;
  });
  const anchor = here?.id, before = here?.getBoundingClientRect().top ?? 0;
  flushSync(() => viewPlan(id));
  const now = anchor ? document.getElementById(anchor) : null;
  const top = now ? now.getBoundingClientRect().top + scrollY - Math.min(before, 100) : 0;
  scrollTo({ top, behavior: "instant" });
}

export function PlanSwitch() {
  const { trip, plan } = usePlan();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    root.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true });
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const close = () => {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  };
  const onKey = (e: KeyboardEvent) => {
    if (!open) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }
    if (e.key === "Escape") return close();
    if (e.key === "Tab") return setOpen(false);
    const items = [...root.current!.querySelectorAll<HTMLElement>('[role="menuitemradio"]')];
    const at = items.indexOf(document.activeElement as HTMLElement), n = items.length;
    const to = { ArrowDown: (at + 1) % n, ArrowUp: (at - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    items[to].focus({ preventScroll: true });
  };

  return (
    <div className="switch" ref={root} onKeyDown={onKey}>
      <button ref={trigger} type="button" className="switch-now" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="sr">Trip plan: </span>
        <b>{plan.label}</b>
        <span className="switch-name">{plan.name}</span>
        <svg viewBox="0 0 12 8" width="12" height="8" aria-hidden="true"><path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
      </button>
      {open && (
        <div className="switch-menu" role="menu" aria-label="Choose a trip plan">
          {PLANS.map((p) => {
            const d = schedule(p, trip.nights[p.id]);
            return (
              <button
                key={p.id} type="button" role="menuitemradio" aria-checked={p.id === plan.id} tabIndex={-1}
                onClick={() => {
                  close();
                  if (p.id !== plan.id) choosePlan(p.id);
                }}
              >
                <b>{p.label}</b>
                <span>{p.name}</span>
                <small>{p.id === trip.groupPlanId && "The group's plan. "}{d.days} days, {p.stops.filter((s) => s.kind === "stop").length} stops, {d.km.toLocaleString("en-IN")} km</small>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
