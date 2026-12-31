"use client";

import { Fragment } from "react";
import { PLANS } from "@/data/plans";
import type { Stop } from "@/data/stops";
import { SyncNote } from "./SyncNote";
import { dateFor, fmtDate, fmtHours, LONG_DAY_H, NIGHT_LEG, NIGHT_START, resetNights, setNights, setTrip, followPlan, usePlan, viewPlan } from "@/lib/trip";

function season(d: Date): string {
  const m = d.getMonth();
  if (m >= 5 && m <= 8) return "Monsoon season. The falls are at their fullest, but ghat roads can close and the sea is rough.";
  if (m === 1 || m === 2) return "Good weather. Eravikulam in Munnar is usually closed for the calving season.";
  if (m === 3 || m === 4) return "Hill-station high season. Apply for both e-passes early and expect heat on the plains.";
  if (m === 9) return "Late rains are possible, especially in Tamil Nadu. Everything is very green.";
  return "Cool and mostly dry. This is peak season in Keralam, and Sabarimala pilgrims add traffic until mid-January.";
}

/** Days after arrival that need their own row: every full day, and a planned morning before leaving. */
function staying(s: Stop, nights: number) {
  const out: { offset: number; text: string }[] = [];
  for (let offset = 1; offset <= nights; offset++) {
    const p = s.plan?.offset === offset && nights >= s.plan.minNights ? s.plan : null;
    if (offset < nights) {
      // Only a plan written for a full day fits here. The others end with a drive.
      const full = p && p.minNights > offset;
      out.push({ offset, text: full ? `Full day here, ${p.title}` : "Full day here" });
    } else if (p && s.kind === "stop") {
      out.push({ offset, text: p.title[0].toUpperCase() + p.title.slice(1) });
    }
  }
  return out;
}

export function Planner() {
  const { trip, plan: chosen, days: plan } = usePlan();
  const start = trip.start ? dateFor(trip.start, 1) : null;
  const end = trip.start ? dateFor(trip.start, plan.days) : null;
  const my = plan.rows[1];
  let sunday = false;
  if (start) for (let d = my.arrive; d < my.leave; d++) if (dateFor(trip.start, d)?.getDay() === 0) sunday = true;

  const change = (id: string, n: number) => setNights(chosen.id, id, Math.max(0, Math.min(5, n)));

  return (
    <section className="days" id="days" aria-labelledby="days-h">
      <div className="days-side">
        <h2 id="days-h">Plan the days</h2>
        {trip.groupPlanId !== chosen.id && (
          <div className="follow">
            <p>You are looking at {chosen.label}. The group is following {PLANS.find((p) => p.id === trip.groupPlanId)!.label}.</p>
            <button type="button" className="btn" onClick={() => followPlan(chosen.id)}>Follow {chosen.label} instead</button>
            <button type="button" className="textbtn" onClick={() => viewPlan(trip.groupPlanId)}>Go back</button>
          </div>
        )}
        <SyncNote />
        <p><b>{chosen.name}.</b> {chosen.about}{chosen.leftOut && ` ${chosen.leftOut}`}</p>
        <p>Add or drop nights and the whole plan moves with you. Everyone on the trip sees the change.</p>
        <label className="date">
          <span>Leaving Wanaparthy on</span>
          <input type="date" value={trip.start} onChange={(e) => setTrip({ start: e.target.value })} />
        </label>
        <dl className="totals" aria-live="polite">
          <div><dt>Days</dt><dd>{plan.days}</dd></div>
          <div><dt>Distance</dt><dd>{plan.km.toLocaleString("en-IN")} km</dd></div>
          <div><dt>Longest single drive</dt><dd>{fmtHours(plan.longest)}</dd></div>
          {end && <div><dt>Back home</dt><dd>{fmtDate(end)}</dd></div>}
        </dl>
        {start && (
          <div className="advice">
            <p>{season(start)}</p>
            {my.leave > my.arrive && (
              <p>
                {sunday
                  ? "You are in Mysuru on a Sunday evening, so you can see the palace lit up."
                  : "You miss a Sunday evening in Mysuru, when the palace is lit. Shift the start date if you want to see it."}
              </p>
            )}
          </div>
        )}
        <button type="button" className="textbtn" onClick={() => resetNights(chosen.id)}>Reset to the suggested nights</button>
      </div>
      <ol className="board">
        {chosen.stops.map((s, i) => {
          const r = plan.rows[i], d = trip.start ? dateFor(trip.start, r.arrive) : null, n = r.leave - r.arrive;
          // The day is named once, on its first row
          const before = i > 0 ? plan.rows[i - 1] : null;
          const same = before !== null && (before.arrive === r.arrive || staying(chosen.stops[i - 1], before.leave - before.arrive).some((x) => before.arrive + x.offset === r.arrive));
          return (
            <Fragment key={s.id}>
            <li data-stay={n > 0 || undefined}>
              <div className="b-day">{!same && <><b>Day {r.arrive}</b>{d && <span>{fmtDate(d)}</span>}</>}</div>
              <div className="b-stop">
                {s.kind === "home" ? <b>{s.name}</b> : <a href={`#${s.id}`}><b>{s.name}</b></a>} <i lang={s.lang}>{s.native}</i>
                {i > 0 && <span>{r.km} km, about {fmtHours(r.hours)}</span>}
                {i === 0 && <span>Leave at {NIGHT_START} and drive through the night</span>}
                {i === NIGHT_LEG && <span className="warn">Overnight drive. Take two drivers and swap often.</span>}
                {r.dayHours !== null && i !== NIGHT_LEG && r.dayHours >= LONG_DAY_H && (
                  <span className="warn">Long day: {fmtHours(r.dayHours)} of driving. Share the wheel or add a halt.</span>
                )}
              </div>
              {s.kind === "home" ? (
                <div className="b-n home">{i ? "Home" : "Start"}</div>
              ) : (
                <div className="b-n">
                  <button type="button" onClick={() => change(s.id, n - 1)} disabled={n === 0} aria-label={`One night fewer in ${s.name}`}>−</button>
                  <output aria-label={`Nights in ${s.name}`}>{n}<small> {n === 1 ? "night" : "nights"}</small></output>
                  <button type="button" onClick={() => change(s.id, n + 1)} disabled={n === 5} aria-label={`One more night in ${s.name}`}>+</button>
                </div>
              )}
            </li>
            {staying(s, n).map(({ offset, text }) => {
              const day = r.arrive + offset, date = trip.start ? dateFor(trip.start, day) : null;
              return (
                <li key={offset}>
                  <div className="b-day"><b>Day {day}</b>{date && <span>{fmtDate(date)}</span>}</div>
                  <div className="b-stop"><a href={`#${s.id}`}><b>{s.name}</b></a><span>{text}</span></div>
                </li>
              );
            })}
            </Fragment>
          );
        })}
      </ol>
    </section>
  );
}

const ALL_TASKS: { id: string; t: string; d: string; href?: string; link?: string; plan?: string }[] = [
  { id: "driver", t: "Two drivers for the first night", d: "Swap every two hours, and stop if you feel sleepy." },
  { id: "mysuru-room", t: "Day room in Mysuru", d: "Ask for check-in at 07:00 so everyone can wash and rest." },
  { id: "epass-n", t: "Nilgiris e-pass", d: "Needed for Ooty with a car registered elsewhere. Free.", href: "https://epass.tnega.org", link: "Apply" },
  { id: "epass-k", t: "Kodaikanal e-pass", d: "A second application, for different dates.", href: "https://epass.tnega.org", link: "Apply" },
  { id: "train", t: "Nilgiri Mountain Railway seats", d: "The toy train sells out quickly. Book as soon as your dates open.", href: "https://www.irctc.co.in", link: "IRCTC" },
  { id: "safari", t: "Bandipur road hours", d: "Confirm the forest road still shuts at 21:00.", href: "https://bandipurtr.in", link: "Check" },
  { id: "boat", t: "Alappuzha houseboat", d: "Agree on route, meals and parking in writing.", plan: "trail" },
  { id: "shikara", t: "Alappuzha homestay and shikara", d: "Book the boat for 16:45, and ask about leaving at 05:00.", plan: "soul" },
  { id: "shikara-noon", t: "Alappuzha shikara", d: "Book an hour and a half from 11:30.", plan: "sunset" },
  { id: "tvm", t: "Trivandrum hotel near the temple", d: "Walking distance helps, since you queue at 05:45.", plan: "sunset" },
  { id: "ferry", t: "Vivekananda Rock ferry", d: "Check for online tickets, so you can skip the afternoon queue.", href: "https://kanniyakumari.nic.in", link: "Check", plan: "sunset" },
  { id: "madurai", t: "Madurai hotel by the highway", d: "Tell them you will arrive at about 23:00.", plan: "sunset" },
  { id: "stay", t: "Kumbalangi homestay", d: "Ask the family to arrange the canoe trip too.", plan: "trail" },
  { id: "dress", t: "Temple clothes", d: "Mundu for men, saree or long skirt for women." },
  { id: "car", t: "Car service", d: "Brakes, coolant, tyres and spare. The ghats are hard on all of them." },
  { id: "tag", t: "FASTag balance", d: "There are tolls on NH44 both ways." },
  { id: "papers", t: "Car papers", d: "Licence, RC, insurance and pollution certificate, on DigiLocker too." },
  { id: "warm", t: "Warm layer and rain jacket", d: "Ooty, Kodaikanal and Munnar are cold at night all year." },
  { id: "offline", t: "Offline maps", d: "Signal drops in Bandipur and on the Munnar roads." },
];

export function Checklist() {
  const { trip, plan } = usePlan();
  const TASKS = ALL_TASKS.filter((t) => !t.plan || t.plan === plan.id);
  const left = TASKS.filter((t) => !trip.done[t.id]).length;
  return (
    <section className="tasks" id="before" aria-labelledby="before-h">
      <h2 id="before-h">Before you leave</h2>
      <SyncNote />
      <p aria-live="polite">{left ? `${left} of ${TASKS.length} left to do.` : "All done. Fill the tank."}</p>
      <ul>
        {TASKS.map((t) => (
          <li key={t.id}>
            <label>
              <input type="checkbox" checked={!!trip.done[t.id]} onChange={(e) => setTrip({ done: { ...trip.done, [t.id]: e.target.checked } })} />
              <span><b>{t.t}</b>{t.d}</span>
            </label>
            {t.href && <a href={t.href} target="_blank" rel="noreferrer">{t.link}<span className="sr"> for {t.t}</span></a>}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function RouteLink() {
  const { plan } = usePlan();
  return <a href={plan.mapsUrl} target="_blank" rel="noreferrer">Open {plan.label} in Google Maps</a>;
}
