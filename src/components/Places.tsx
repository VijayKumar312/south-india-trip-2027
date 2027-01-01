"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { TYPES } from "@/data/places";
import type { Stop } from "@/data/stops";
import { CHANCES, countBy, dayName, filterPlaces, groupPlaces, placesIn, searchPlaces, SORTS, stopsOf, type Filters, type Place, type Sort } from "@/lib/places";
import { useSync } from "@/lib/sync";
import { usePlan } from "@/lib/trip";
import { SearchBox } from "./Finder";
import { PHOTO_SIZES, PlaceRow } from "./PlaceRow";
import { PHOTOS } from "./Viewer";

/** How many cards are on screen at first. Their photos load without waiting. */
const EARLY = 6;
const NONE: Filters = { type: "", chance: "", state: "" };

export function Places() {
  useSync();
  const { trip, plan, nights, days } = usePlan();
  const [q, setQ] = useState("");
  const [filters, setFilters] = useState(NONE);
  const [sort, setSort] = useState<Sort>("stop");
  // On a phone the choices are in a drawer, so the cards come first
  const drawer = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = drawer.current;
    // Not left open behind another page
    return () => el?.close();
  }, []);
  // A new box each time it is cleared from outside
  const [box, setBox] = useState(0);
  const search = useCallback((text: string) => setQ(text), []);

  const all = placesIn(plan, days.rows, nights);
  const matching = searchPlaces(all, q, trip.start);
  const shown = filterPlaces(matching, filters);
  const groups = sort === "stop" ? [] : groupPlaces(shown, sort, trip.start);
  const states = [...new Set(all.map((p) => p.stop.state))];
  const picked = Object.values(filters).filter(Boolean).length, narrowed = !!q || picked > 0;

  const choices: { id: keyof Filters; label: string; any: string; options: { id: string; name: string }[] }[] = [
    { id: "type", label: "Type", any: "All types", options: TYPES.map((t) => ({ id: t.id, name: t.many })) },
    { id: "chance", label: "Are we going?", any: "All places", options: [...CHANCES] },
    { id: "state", label: "State", any: "All states", options: states.map((s) => ({ id: s, name: s })) },
  ];
  const pick = (
    <>
      {choices.map((c) => {
        const from = filterPlaces(matching, filters, c.id);
        return (
          <label key={c.id}>
            <span>{c.label}</span>
            <select value={filters[c.id]} onChange={(e) => setFilters({ ...filters, [c.id]: e.target.value })}>
              <option value="">{c.any}</option>
              {c.options.map((o) => ({ ...o, n: countBy(from, c.id, o.id) })).filter((o) => o.n || o.id === filters[c.id]).map((o) => <option key={o.id} value={o.id}>{o.name} ({o.n})</option>)}
            </select>
          </label>
        );
      })}
      <label>
        <span>Sort by</span>
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>{SORTS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      </label>
    </>
  );
  return (
    <section className="places" aria-labelledby="places-h">
      <div className="places-side">
        <h1 id="places-h">Our places</h1>
        <p><b>{plan.name}.</b> We open a place to see everything we want to do there.</p>
        <SearchBox key={box} label="Search places" placeholder="Name, town, type or day" onSearch={search} />
        <button type="button" className="btn ghost places-open" aria-haspopup="dialog" onClick={() => drawer.current?.showModal()}>
          Filter and sort{picked > 0 && ` (${picked})`}
        </button>
        <div className="places-pick">{pick}</div>
        <div className="places-count">
          <p role="status">{narrowed ? `${shown.length} of ${all.length} places` : `${all.length} places`}</p>
          {narrowed && (
            <button
              type="button" className="textbtn"
              onClick={() => {
                setQ("");
                setFilters(NONE);
                setBox(box + 1);
              }}
            >
              Clear search and filters
            </button>
          )}
        </div>
      </div>
      <dialog ref={drawer} className="drawer" aria-labelledby="drawer-h" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <div className="drawer-in">
          <div className="drawer-top">
            <h2 id="drawer-h">Filter and sort</h2>
            <button type="button" aria-label="Close" onClick={() => drawer.current?.close()}>
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          </div>
          <div className="drawer-pick">{pick}</div>
          <div className="drawer-end">
            <button type="button" className="btn" onClick={() => drawer.current?.close()}>{shown.length ? `Show ${shown.length} ${shown.length === 1 ? "place" : "places"}` : "No places match"}</button>
            {picked > 0 && <button type="button" className="textbtn" onClick={() => setFilters(NONE)}>Clear filters</button>}
          </div>
        </div>
      </dialog>
      <div className="places-list">
        {!shown.length && <p>No places in {plan.label} match that.</p>}
        {sort === "stop" && shown.length > 0 && (
          <ul className="place-cards">
            {stopsOf(shown).map(({ stop, inside }, i) => <StopCard key={stop.id} early={i < EARLY} stop={stop} inside={inside} narrowed={narrowed} day={dayName(trip.start, all.find((p) => p.main && p.stop.id === stop.id)!.day)} />)}
          </ul>
        )}
        {groups.map((g) => (
          <section key={g.title} className="place-rows" aria-label={g.title || "Places by name"}>
            {g.title && <h2>{g.title}</h2>}
            <ul>{g.places.map((p) => <PlaceRow key={p.key} place={p} day={sort === "name" || sort === "type" ? dayName(trip.start, p.day) : ""} />)}</ul>
          </section>
        ))}
      </div>
    </section>
  );
}

function StopCard({ stop, inside, narrowed, day, early }: { early: boolean; stop: Stop; inside: Place[]; narrowed: boolean; day: string }) {
  const photo = PHOTOS[stop.id]?.[0], n = inside.length;
  const count = n ? `${n} ${n === 1 ? "place" : "places"} ${narrowed ? "found" : "to see"}` : stop.kind === "halt" ? "We stop for the night" : "";
  return (
    <li>
      <Link href={`/places/${stop.id}`} prefetch={true}>
        {photo ? <Image src={photo.src} alt="" width={photo.w} height={photo.h} sizes={PHOTO_SIZES} loading={early ? "eager" : "lazy"} /> : <span className="place-sign" lang={stop.lang} aria-hidden="true">{stop.native}</span>}
        <b>{stop.name}</b>
        <span>{day}</span>
        {count && <span>{count}</span>}
        {/* While searching, say which ones were found */}
        {narrowed && n > 0 && <small>{inside.slice(0, 3).map((p) => p.name).join(", ")}{n > 3 && ` and ${n - 3} more`}</small>}
      </Link>
    </li>
  );
}
