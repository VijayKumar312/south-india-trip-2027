"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { SIGHT_FACTS } from "@/data/facts";
import { SIGHTS } from "@/data/places";
import { PLANS, type Plan } from "@/data/plans";
import { DETAILS } from "@/data/sights";
import { chanceOf, dayName, placesIn, typeOf } from "@/lib/places";
import { useSync } from "@/lib/sync";
import { dateFor, schedule, usePlan, viewPlan } from "@/lib/trip";
import { Facts, FactsNote } from "./Facts";
import { mapsSearch, PHOTO_SIZES } from "./PlaceRow";
import { PHOTOS, Viewer } from "./Viewer";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Everything about one place inside a stop, in the selected plan. */
export function SightPage({ stop: stopId, sight: id }: { stop: string; sight: string }) {
  useSync();
  const { trip, plan } = usePlan();
  const [photo, setPhoto] = useState<number | null>(null);
  const sight = SIGHTS.find((s) => s.stop === stopId && s.id === id)!, detail = DETAILS[id];
  const inside = (p: Plan) => placesIn(p, schedule(p, trip.nights[p.id]).rows, trip.nights[p.id]).filter((x) => x.stop.id === stopId && !x.main);
  const here = inside(plan), at = here.findIndex((p) => p.id === id), place = here[at];
  const stop = PLANS.flatMap((p) => p.stops).find((s) => s.id === stopId)!;

  const date = place && dateFor(trip.start, place.day), weekday = date ? date.getDay() : -1;
  const shut = detail.closed?.includes(weekday);
  const pics = (detail.photos ?? []).map((i) => PHOTOS[stopId][i]), before = here[at - 1], after = here[at + 1];
  return (
    <section className="place-page" aria-labelledby="place-h">
      <Link className="place-back" href={`/places/${stopId}`}>Everything in {stop.name}</Link>
      <h1 id="place-h">{sight.name}</h1>
      {place ? (
        <p className="place-facts">
          <b>{dayName(trip.start, place.day)}{place.time && `, ${place.time}`}</b>
          <span>{typeOf(place).one} in {stop.name}</span>
          {place.chance !== "planned" && <em>{chanceOf(place).name}</em>}
        </p>
      ) : (
        <div className="place-others">
          <p>This is not in {plan.label}.</p>
          {PLANS.filter((p) => inside(p).some((x) => x.id === id)).map((p) => <button key={p.id} type="button" className="btn" onClick={() => viewPlan(p.id)}>See it in {p.label}</button>)}
        </div>
      )}
      {shut && <p className="place-shut">We are here on a {WEEKDAYS[weekday]}, when it is usually closed. We call before we go.</p>}
      {pics.length > 0 && (
        <div className="place-pics" data-n={pics.length}>
          {pics.map((p, i) => (
            <button key={p.src} type="button" onClick={() => setPhoto(i)} aria-label={`View larger: ${p.alt}`}>
              <Image src={p.src} alt={p.alt} width={p.w} height={p.h} sizes={PHOTO_SIZES} loading="eager" />
            </button>
          ))}
        </div>
      )}
      <p className="place-about">{detail.about}</p>
      <p className="place-links">
        <a href={mapsSearch(sight.q)} target="_blank" rel="noreferrer">Open in Google Maps</a>
        <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(sight.q)}&travelmode=driving`} target="_blank" rel="noreferrer">Drive there from where we are</a>
      </p>
      <h2>What we need to know</h2>
      <dl className="place-table">
        {place && <div><dt>Our plan</dt><dd>{place.note}</dd></div>}
        <div><dt>Time we need</dt><dd>{detail.time}</dd></div>
        {detail.hours && <div><dt>Hours</dt><dd>{detail.hours}</dd></div>}
        {detail.closed && <div><dt>Usually closed</dt><dd>{detail.closed.map((d) => `${WEEKDAYS[d]}s`).join(" and ")}</dd></div>}
        <Facts facts={SIGHT_FACTS[id]} />
      </dl>
      <FactsNote />
      <h2>What we do there</h2>
      <ul className="place-todo">{detail.todo.map((t) => <li key={t}>{t}</li>)}</ul>
      <p className="know"><strong>Good to know.</strong> {detail.know}</p>
      {(before || after) && (
        <nav className="place-next" aria-label={`Other places in ${stop.name}`}>
          {before && <Link href={`/places/${stopId}/${before.id}`}><small>Before this</small>{before.name}</Link>}
          {after && <Link href={`/places/${stopId}/${after.id}`}><small>After this</small>{after.name}</Link>}
        </nav>
      )}
      {photo !== null && <Viewer photos={pics} start={photo} title={sight.name} onClose={() => setPhoto(null)} />}
    </section>
  );
}
