"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { STOP_FACTS } from "@/data/facts";
import { FOOD } from "@/data/food";
import { PLANS } from "@/data/plans";
import { STOPS } from "@/data/stops";
import { dayName, groupPlaces, placesIn } from "@/lib/places";
import { useSync } from "@/lib/sync";
import { usePlan, viewPlan } from "@/lib/trip";
import { Facts, FactsNote } from "./Facts";
import { Food } from "./Food";
import { mapsSearch, PHOTO_SIZES, PlaceRow } from "./PlaceRow";
import { PHOTOS, Viewer } from "./Viewer";

const back = <Link className="place-back" href="/places">All our places</Link>;

/** The outline of a place's page, in the same sizes, so nothing jumps when it fills in. */
export function PlaceWaiting() {
  return (
    <section className="place-page place-waiting" aria-busy="true">
      {back}
      <p className="sr" role="status">Opening the place…</p>
      <div className="wait-name" />
      <div className="wait-facts" />
      <div className="place-pics" data-n="2"><div /><div /></div>
    </section>
  );
}

/** Everything we want to see at one stop, in the selected plan. */
export function StopPlaces({ id }: { id: string }) {
  useSync();
  const { trip, plan, nights, days } = usePlan();
  const [photo, setPhoto] = useState<number | null>(null);

  const stops = plan.stops.filter((s) => s.kind !== "home"), at = stops.findIndex((s) => s.id === id), stop = stops[at];
  if (!stop) {
    const other = PLANS.filter((p) => p.stops.some((s) => s.id === id));
    const name = other[0]?.stops.find((s) => s.id === id)?.name;
    return (
      <section className="place-page" aria-labelledby="place-h">
        {back}
        <h1 id="place-h">{name}</h1>
        <p>We do not go here in {plan.label}.</p>
        <div className="place-others">{other.map((p) => <button key={p.id} type="button" className="btn" onClick={() => viewPlan(p.id)}>See it in {p.label}</button>)}</div>
      </section>
    );
  }

  const row = days.rows.find((r) => r.id === id)!, n = row.leave - row.arrive;
  const here = placesIn(plan, days.rows, nights).filter((p) => p.stop.id === id), main = here.find((p) => p.main)!;
  const groups = groupPlaces(here.filter((p) => !p.main), "trip", trip.start);
  const pics = PHOTOS[id] ?? [], before = stops[at - 1], after = stops[at + 1];
  const todo = <ul className="place-todo">{stop.todo.map((t) => <li key={t}>{t}</li>)}</ul>;
  return (
    <section className="place-page" aria-labelledby="place-h">
      {back}
      <h1 id="place-h">{stop.name}</h1>
      <p className="place-native" lang={stop.lang}>{stop.native}</p>
      <p className="place-facts">
        <b>{dayName(trip.start, main.day)}{main.time && `, ${main.time}`}</b>
        <span>{stop.state}</span>
        <span>{n ? `${n} ${n === 1 ? "night" : "nights"}` : "No overnight stay"}</span>
      </p>
      {pics.length > 0 && (
        <div className="place-pics" data-n={pics.length}>
          {pics.map((p, i) => (
            <button key={p.src} type="button" onClick={() => setPhoto(i)} aria-label={`View larger: ${p.alt}`}>
              <Image src={p.src} alt={p.alt} width={p.w} height={p.h} sizes={PHOTO_SIZES} loading="eager" />
            </button>
          ))}
        </div>
      )}
      <p>{stop.body}</p>
      <p className="place-links">
        <a href={mapsSearch(main.q)} target="_blank" rel="noreferrer">Open in Google Maps</a>
        {FOOD[id] && <a href="#food">What we want to eat</a>}
        <a href="#facts">What we need to know</a>
        <Link href={`/#${id}`}>See it on our route</Link>
      </p>
      {groups.length > 0 ? (
        <div className="places-list">
          <h2>What we want to see</h2>
          {groups.map((g) => (
            <section key={g.title} className="place-rows" aria-label={g.title}>
              <h3 className="place-day">{g.title}</h3>
              <ul>{g.places.map((p) => <PlaceRow key={p.key} place={p} where={false} />)}</ul>
            </section>
          ))}
        </div>
      ) : stop.todo.length > 0 && <><h2>What we do here</h2>{todo}</>}
      {FOOD[id] && <Food stop={id} plan={plan.id} />}
      <h2 id="facts">What we need to know</h2>
      <dl className="place-table"><Facts facts={STOP_FACTS[id]} /></dl>
      <FactsNote />
      {/* The usual note says the same as the facts. A plan's own note does not. */}
      {stop.know && stop.know !== STOPS.find((s) => s.id === id)?.know && <p className="know"><strong>In {plan.label}.</strong> {stop.know}</p>}
      <nav className="place-next" aria-label="Places before and after">
        {before && <Link href={`/places/${before.id}`}><small>Before this</small>{before.name}</Link>}
        {after && <Link href={`/places/${after.id}`}><small>After this</small>{after.name}</Link>}
      </nav>
      {photo !== null && <Viewer photos={pics} start={photo} title={stop.name} onClose={() => setPhoto(null)} />}
    </section>
  );
}
