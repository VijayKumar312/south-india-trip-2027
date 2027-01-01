"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useState } from "react";
import photos from "@/data/photos.json";
import { TYPES } from "@/data/places";
import { CHANCES, chanceOf, countBy, dayName, filterPlaces, groupPlaces, placesIn, searchPlaces, SORTS, typeOf, type Filters, type Place, type Sort } from "@/lib/places";
import { useSync } from "@/lib/sync";
import { usePlan } from "@/lib/trip";
import { SearchBox } from "./Finder";

const PHOTOS = photos as Record<string, { src: string; w: number; h: number; alt: string }[]>;
const NONE: Filters = { type: "", chance: "", state: "" };

export function Places() {
  useSync();
  const { trip, plan, nights, days } = usePlan();
  const [q, setQ] = useState("");
  const [filters, setFilters] = useState(NONE);
  const [sort, setSort] = useState<Sort>("trip");
  // A new box each time it is cleared from outside
  const [box, setBox] = useState(0);
  const search = useCallback((text: string) => setQ(text), []);

  const all = placesIn(plan, days.rows, nights);
  const matching = searchPlaces(all, q, trip.start);
  const shown = filterPlaces(matching, filters);
  const groups = groupPlaces(shown, sort, trip.start);
  const states = [...new Set(all.map((p) => p.stop.state))];
  const narrowed = !!q || Object.values(filters).some(Boolean);

  const choices: { id: keyof Filters; label: string; any: string; options: { id: string; name: string }[] }[] = [
    { id: "type", label: "Type", any: "All types", options: TYPES.map((t) => ({ id: t.id, name: t.many })) },
    { id: "chance", label: "Are we going?", any: "All places", options: [...CHANCES] },
    { id: "state", label: "State", any: "All states", options: states.map((s) => ({ id: s, name: s })) },
  ];
  return (
    <section className="places" aria-labelledby="places-h">
      <div className="places-side">
        <h1 id="places-h">Our places</h1>
        <p><b>{plan.name}.</b> Every stop in {plan.label}, and what we can see at each one.</p>
        <SearchBox key={box} label="Search places" placeholder="Name, town, type or day" onSearch={search} />
        <div className="places-pick">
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
        </div>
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
      <div className="places-list">
        {!shown.length && <p>No places in {plan.label} match that.</p>}
        {groups.map((g) => (
          <section key={g.title} aria-label={g.title || "Places by name"}>
            {g.title && <h2>{g.title}</h2>}
            <ul>{g.places.map((p) => <PlaceRow key={p.key} place={p} day={sort === "name" || sort === "type" ? dayName(trip.start, p.day) : ""} />)}</ul>
          </section>
        ))}
      </div>
    </section>
  );
}

function PlaceRow({ place: p, day }: { place: Place; day: string }) {
  const photo = p.main ? PHOTOS[p.stop.id]?.[0] : undefined;
  const when = [day, p.time].filter(Boolean).join(", ");
  return (
    <li data-main={p.main || undefined}>
      <div>
        <h3>
          <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.q)}`} target="_blank" rel="noreferrer">{p.name}<span className="sr">, on Google Maps</span></a>
          {p.main && <i lang={p.stop.lang}>{p.stop.native}</i>}
        </h3>
        <p className="place-what">
          {when && <b>{when}</b>}
          {typeOf(p).one}{p.main ? ` in ${p.stop.state}` : ` in ${p.stop.name}`}
          {p.chance !== "planned" && <em>{chanceOf(p).name}</em>}
        </p>
        <p>{p.note}</p>
        {p.main && <Link className="place-more" href={`/#${p.stop.id}`}>Our plan here<span className="sr">, {p.name}</span></Link>}
      </div>
      {/* The same size as on the route, so the copy kept for no signal works here too */}
      {photo && <Image src={photo.src} alt={photo.alt} width={photo.w} height={photo.h} sizes="(max-width: 760px) 92vw, 440px" />}
    </li>
  );
}
