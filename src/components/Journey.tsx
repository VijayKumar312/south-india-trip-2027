"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import photos from "@/data/photos.json";
import type { Plan } from "@/data/plans";
import type { Stop } from "@/data/stops";
import { fmtDate, dateFor, fmtHours, TIME_MARGIN, usePlan } from "@/lib/trip";
import { createMap, JUNCTION, readout, type MapHandle } from "@/lib/map";
import { Strip, type StripHandle } from "./Strip";

type Photo = { src: string; w: number; h: number; alt: string; by: string; lic: string; page: string };
const PHOTOS = photos as Record<string, Photo[]>;
const COUNT = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen"];

export function Journey() {
  const { plan } = usePlan();
  return <Drive key={plan.id} plan={plan} />;
}

function Drive({ plan }: { plan: Plan }) {
  const { trip, days } = usePlan();
  const start = dateFor(trip.start, 1);
  const STOPS = plan.stops, LAST = STOPS.length - 1;
  const visits = STOPS.filter((s) => s.kind === "stop").length;
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pins = useRef<(HTMLButtonElement | null)[]>([]);
  const junction = useRef<HTMLDivElement>(null);
  const strip = useRef<StripHandle>(null);
  const stone = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<{ id: string; i: number } | null>(null);

  useEffect(() => {
    const el = root.current!, cv = canvas.current!;
    const cards = [...el.querySelectorAll<HTMLElement>("[data-key]")];
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ac = new AbortController();
    let handle: MapHandle | null = null;
    let marks: { c: number; dwell: number }[] = [];
    let lastNext = -1;

    const measure = () => {
      // Stay parked at a stop for as long as its panel is being read, even a tall one
      marks = cards.map((c) => {
        const r = c.getBoundingClientRect();
        return { c: r.top + scrollY + r.height / 2, dwell: Math.max(Math.min(r.height * 0.42, innerHeight * 0.4), (r.height - innerHeight) / 2 + 100) };
      });
    };
    const target = () => {
      const y = scrollY + innerHeight / 2;
      for (let i = 0; i < marks.length - 1; i++) {
        const a = marks[i].c + marks[i].dwell, b = marks[i + 1].c - marks[i + 1].dwell;
        if (y <= a) return i;
        if (y < b) return i + (y - a) / (b - a);
      }
      return marks.length - 1;
    };
    const frame = (f: ReturnType<typeof readout>) => {
      strip.current?.set(f.km, f.alt);
      const s = stone.current;
      if (!s) return;
      const nx = plan.stops[f.next];
      if (lastNext !== f.next) {
        lastNext = f.next;
        s.querySelector("[data-native]")!.textContent = nx.native;
        s.querySelector("[data-native]")!.setAttribute("lang", nx.lang);
        s.querySelector("[data-name]")!.textContent = nx.name;
      }
      s.querySelector("[data-km]")!.textContent = f.toNext < 0.5 ? "0" : Math.round(f.toNext).toString();
      s.querySelector("[data-alt]")!.textContent = f.alt.toLocaleString("en-IN");
    };
    const onScroll = () => {
      const t = target();
      if (handle) handle.setTarget(t);
      else frame(readout(plan, t));
    };
    const onResize = () => {
      if (!el.offsetHeight) return; // another tab is open
      measure();
      handle?.resize();
      onScroll();
    };

    measure();
    onScroll();
    const ro = new ResizeObserver(onResize);
    ro.observe(el);
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onResize);

    let seen = true;
    const sync = () => handle?.setActive(seen && !document.hidden);
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      sync();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);

    createMap(cv, plan, pins.current.filter((p) => p !== null), junction.current!, { reduced, onFrame: frame, onReady: () => setReady(true) }, ac.signal)
      .then((h) => {
        if (ac.signal.aborted) return h.dispose();
        handle = h;
        onResize();
        sync();
      })
      .catch((e) => {
        if (!ac.signal.aborted) {
          console.error("Map unavailable", e);
          setFailed(true);
        }
      });

    return () => {
      ac.abort();
      handle?.dispose();
      ro.disconnect();
      io.disconnect();
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [plan]);

  const goTo = (i: number) => {
    const el = root.current?.querySelector(`[data-key="${i}"]`);
    if (!el) return;
    const r = el.getBoundingClientRect(), bar = 92;
    // Centre the panel, or show its top when it is taller than the screen
    const gap = Math.max((innerHeight - r.height) / 2, i > 0 && i < LAST ? bar : 0);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    scrollTo({ top: r.top + scrollY - gap, behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <div className="journey" ref={root} id="route">
      <div className="stage">
        <canvas ref={canvas} className="map" data-ready={ready} aria-hidden="true" />
        {failed && <p className="map-fail">The map could not be loaded. The full route still works below.</p>}
        <div className="pins" aria-hidden="true" data-ready={ready}>
          <div className="pin junction" ref={junction}>{JUNCTION.name} <span lang={JUNCTION.lang}>{JUNCTION.native}</span></div>
          {STOPS.slice(0, LAST).map((s, i) => (
            <button key={s.id} type="button" tabIndex={-1} className="pin" ref={(n) => { pins.current[i] = n; }} onClick={() => goTo(i)}>
              <span>{s.name}</span>
              <i lang={s.lang}>{s.native}</i>
            </button>
          ))}
        </div>
        <div className="stone" ref={stone} aria-hidden="true">
          <div className="stone-cap"><span data-native lang="te">వనపర్తి</span></div>
          <div className="stone-face">
            <span data-name>Wanaparthy</span>
            <b><span data-km>0</span><small> km</small></b>
            <em><span data-alt>402</span> m up</em>
          </div>
        </div>
        <Strip ref={strip} plan={plan} onPick={goTo} />
      </div>

      <div className="track">
        <header className="hero" data-key={0}>
          <div className="hero-text">
            <h1>{plan.name}</h1>
            <p>
              {plan.intro} {COUNT[visits] ?? visits} stops, {days.days} days and {days.km.toLocaleString("en-IN")} km, including the road home.
              {start && ` We leave on the night of ${fmtDate(start)}.`}
            </p>
            <div className="hero-cta">
              <button type="button" className="btn" onClick={() => goTo(1)}>Start the drive</button>
              <a className="btn ghost" href="#days">See our days</a>
            </div>
          </div>
        </header>
        {STOPS.slice(1, LAST).map((s, k) => (
          <StopCard key={s.id} stop={s} i={k + 1} onPhoto={(i) => setOpen({ id: s.id, i })} />
        ))}
        <section className="finale" data-key={LAST}>
          <div>
            <h2>Home again, by a different road</h2>
            <p>Our last stretch runs up NH44 past Bengaluru, Anantapur and Kurnool to Wanaparthy.</p>
            <a className="btn" href="#days">See our days</a>
          </div>
        </section>
      </div>
      {open && <Viewer photos={PHOTOS[open.id]} start={open.i} title={STOPS.find((s) => s.id === open.id)!.name} onClose={() => setOpen(null)} />}
    </div>
  );
}

function StopCard({ stop, i, onPhoto }: { stop: Stop; i: number; onPhoto: (i: number) => void }) {
  const { trip, plan, days } = usePlan();
  const row = days.rows[i], leg = plan.legs[i - 1], prev = plan.stops[i - 1];
  const pics = PHOTOS[stop.id] ?? [];
  const date = trip.start ? dateFor(trip.start, row.arrive) : null;
  const n = row.leave - row.arrive;
  const dir = `https://www.google.com/maps/dir/?api=1&origin=${prev.lat},${prev.lng}&destination=${stop.lat},${stop.lng}&travelmode=driving`;
  return (
    <article className="leg" data-key={i} id={stop.id} aria-labelledby={`${stop.id}-h`}>
      <div className="sign">
        <p className="sign-native" lang={stop.lang}>{stop.native}</p>
        <h2 id={`${stop.id}-h`}>{stop.name}</h2>
        <dl>
          <div><dt>Day {row.arrive}</dt><dd>{date ? fmtDate(date) : stop.state}</dd></div>
          <div><dt>{leg.km} km</dt><dd>about {fmtHours(leg.h * TIME_MARGIN)}</dd></div>
          <div><dt>{n ? `${n} night${n > 1 ? "s" : ""}` : stop.plan ? "Day visit" : "On the way"}</dt><dd>{n ? "stay here" : "no overnight"}</dd></div>
        </dl>
      </div>
      {pics.length > 0 && (
        <div className="pics" data-n={pics.length}>
          {pics.map((p, j) => (
            <button key={p.src} type="button" onClick={() => onPhoto(j)} aria-label={`View larger: ${p.alt}`}>
              <Image src={p.src} alt={p.alt} width={p.w} height={p.h} sizes="(max-width: 760px) 92vw, 440px" />
            </button>
          ))}
        </div>
      )}
      <div className="leg-body">
        {prev.state !== stop.state && <p className="border">We cross into {stop.state}</p>}
        <h3>{stop.line}</h3>
        <p>{stop.body}</p>
        {stop.plan && (
          <div className="dayplan">
            <h4>{n >= stop.plan.minNights ? `Day ${row.arrive + stop.plan.offset}` : "One full day"}, {stop.plan.title}</h4>
            {n < stop.plan.minNights && <p className="short">We need at least two nights in {stop.name} to fit this in.</p>}
            <ol>
              {stop.plan.items.map((p) => (
                <li key={p.time}>
                  <time>{p.time}</time>
                  <div>
                    {p.q ? (
                      <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.q)}`} target="_blank" rel="noreferrer">{p.name}</a>
                    ) : (
                      <b>{p.name}</b>
                    )}
                    {p.optional && <em>Optional</em>}
                    <span>{p.note}</span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}
        <h4>{stop.plan ? `${stop.plan.more}, we can` : "What we do here"}</h4>
        <ul>{stop.todo.map((t) => <li key={t}>{t}</li>)}</ul>
        <p className="know"><strong>Good to know.</strong> {stop.know}</p>
        <p className="links">
          <a href={dir} target="_blank" rel="noreferrer">Our route from {prev.name}</a>
          {stop.link && <a href={stop.link.href} target="_blank" rel="noreferrer">{stop.link.label}</a>}
        </p>
      </div>
    </article>
  );
}

function Viewer({ photos: list, start, title, onClose }: { photos: Photo[]; start: number; title: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(start);
  const step = (d: number) => setI((v) => (v + d + list.length) % list.length);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
      d?.close();
    };
  }, []);
  const p = list[i];
  return (
    <dialog
      ref={ref}
      className="viewer"
      aria-label={`Photos of ${title}`}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onKeyDown={(e) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }}
    >
      <Image key={p.src} src={p.src} alt={p.alt} fill sizes="100vw" />
      <div className="viewer-bar">
        <p>{p.alt}. <a href={p.page} target="_blank" rel="noreferrer">Photo: {p.by}, {p.lic}</a></p>
        {list.length > 1 && <button type="button" className="btn ghost" onClick={() => step(1)}>Next photo</button>}
        <button type="button" className="btn" onClick={onClose}>Close</button>
      </div>
    </dialog>
  );
}

