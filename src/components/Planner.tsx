"use client";

import { STOPS } from "@/data/stops";
import { dateFor, fmtDate, fmtHours, LONG_DAY_H, resetNights, rupees, schedule, setTrip, useTrip, type Budget } from "@/lib/trip";

function season(d: Date): string {
  const m = d.getMonth();
  if (m >= 5 && m <= 8) return "Monsoon season. The falls are at their fullest, but ghat roads can close and the sea is rough.";
  if (m === 1 || m === 2) return "Good weather. Eravikulam in Munnar is usually closed for the calving season.";
  if (m === 3 || m === 4) return "Hill-station high season. Apply for both e-passes early and expect heat on the plains.";
  if (m === 9) return "Late rains are possible, especially in Tamil Nadu. Everything is very green.";
  return "Cool and mostly dry. This is peak season in Keralam, and Sabarimala pilgrims add traffic until mid-January.";
}

export function Planner() {
  const trip = useTrip();
  const plan = schedule(trip.nights);
  const start = trip.start ? dateFor(trip.start, 1) : null;
  const end = trip.start ? dateFor(trip.start, plan.days) : null;
  const my = plan.rows[1];
  let sunday = false;
  if (start) for (let d = my.arrive; d < my.leave; d++) if (dateFor(trip.start, d)?.getDay() === 0) sunday = true;

  const change = (id: string, d: number) =>
    setTrip({ nights: { ...trip.nights, [id]: Math.max(0, Math.min(5, (trip.nights[id] ?? 0) + d)) } });

  return (
    <section className="days" id="days" aria-labelledby="days-h">
      <div className="days-side">
        <h2 id="days-h">Plan the days</h2>
        <p>Add or drop nights and the whole plan moves with you. It saves in this browser.</p>
        <label className="date">
          <span>Leaving Wanaparthy on</span>
          <input type="date" value={trip.start} onChange={(e) => setTrip({ start: e.target.value })} />
        </label>
        <dl className="totals" aria-live="polite">
          <div><dt>Days</dt><dd>{plan.days}</dd></div>
          <div><dt>Distance</dt><dd>{plan.km.toLocaleString("en-IN")} km</dd></div>
          <div><dt>Longest drive in a day</dt><dd>{fmtHours(plan.longest)}</dd></div>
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
        <button type="button" className="textbtn" onClick={resetNights}>Reset to the suggested nights</button>
      </div>
      <ol className="board">
        {STOPS.map((s, i) => {
          const r = plan.rows[i], d = trip.start ? dateFor(trip.start, r.arrive) : null, n = r.leave - r.arrive;
          const same = i > 0 && plan.rows[i - 1].arrive === r.arrive;
          return (
            <li key={s.id} data-stay={n > 0 || undefined}>
              <div className="b-day">{!same && <><b>Day {r.arrive}</b>{d && <span>{fmtDate(d)}</span>}</>}</div>
              <div className="b-stop">
                <b>{s.name}</b> <i lang={s.lang}>{s.native}</i>
                {i > 0 && <span>{r.km} km, about {fmtHours(r.hours)}</span>}
                {r.dayHours !== null && r.dayHours >= LONG_DAY_H && (
                  <span className="warn">Long day: {fmtHours(r.dayHours)} of driving. Share the wheel or add a halt.</span>
                )}
              </div>
              {s.kind === "home" ? (
                <div className="b-n home">{i ? "Home" : "Start"}</div>
              ) : (
                <div className="b-n">
                  <button type="button" onClick={() => change(s.id, -1)} disabled={n === 0} aria-label={`One night fewer in ${s.name}`}>−</button>
                  <output aria-label={`Nights in ${s.name}`}>{n}<small> {n === 1 ? "night" : "nights"}</small></output>
                  <button type="button" onClick={() => change(s.id, 1)} disabled={n === 5} aria-label={`One more night in ${s.name}`}>+</button>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

const FIELDS: { k: keyof Budget; label: string; unit: string; min: number }[] = [
  { k: "people", label: "Travellers", unit: "people", min: 1 },
  { k: "rooms", label: "Rooms per night", unit: "rooms", min: 1 },
  { k: "room", label: "Room price", unit: "₹ a night", min: 0 },
  { k: "houseboat", label: "Houseboat, whole boat", unit: "₹ a night", min: 0 },
  { k: "food", label: "Food", unit: "₹ a person a day", min: 0 },
  { k: "kmpl", label: "Car mileage", unit: "km a litre", min: 1 },
  { k: "fuel", label: "Fuel price", unit: "₹ a litre", min: 0 },
  { k: "extras", label: "Tolls, tickets, parking", unit: "₹ in total", min: 0 },
];

export function Costs() {
  const trip = useTrip();
  const b = trip.budget, plan = schedule(trip.nights);
  const boat = trip.nights.alappuzha ?? 0;
  const parts = [
    { name: "Fuel", v: ((plan.km * 1.15) / Math.max(1, b.kmpl)) * b.fuel },
    { name: "Rooms", v: (plan.nights - boat) * b.rooms * b.room },
    { name: "Houseboat", v: boat * b.houseboat },
    { name: "Food", v: plan.days * b.people * b.food },
    { name: "Tolls and tickets", v: b.extras },
  ];
  const total = parts.reduce((a, p) => a + p.v, 0);
  return (
    <section className="costs" id="costs" aria-labelledby="costs-h">
      <div>
        <h2 id="costs-h">What it might cost</h2>
        <p>These starting figures are guesses, not quotes. Put in your own and the total follows. Fuel includes 15% extra for local driving.</p>
        <div className="fields">
          {FIELDS.map((f) => (
            <label key={f.k}>
              <span>{f.label}</span>
              <input
                type="number" inputMode="numeric" min={f.min} value={b[f.k] || ""}
                onChange={(e) => setTrip({ budget: { ...b, [f.k]: Math.max(0, Number(e.target.value) || 0) } })}
              />
              <small>{f.unit}</small>
            </label>
          ))}
        </div>
      </div>
      <div className="bill" aria-live="polite">
        <p className="bill-total">{rupees(total)}</p>
        <p>{rupees(total / Math.max(1, b.people))} each for {plan.days} days</p>
        <ul>
          {parts.map((p) => (
            <li key={p.name}>
              <span>{p.name}</span><b>{rupees(p.v)}</b>
              <i style={{ width: `${total ? (p.v / total) * 100 : 0}%` }} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const TASKS: { id: string; t: string; d: string; href?: string; link?: string }[] = [
  { id: "epass-n", t: "Nilgiris e-pass", d: "Needed for Ooty with a car registered elsewhere. Free.", href: "https://epass.tnega.org", link: "Apply" },
  { id: "epass-k", t: "Kodaikanal e-pass", d: "A second application, for different dates.", href: "https://epass.tnega.org", link: "Apply" },
  { id: "train", t: "Nilgiri Mountain Railway seats", d: "The toy train sells out quickly. Book as soon as your dates open.", href: "https://www.irctc.co.in", link: "IRCTC" },
  { id: "safari", t: "Bandipur safari status", d: "Ask whether safaris are running and how tickets are sold.", href: "https://bandipurtr.in", link: "Check" },
  { id: "boat", t: "Alappuzha houseboat", d: "Agree on route, meals and parking in writing." },
  { id: "stay", t: "Kumbalangi homestay", d: "Ask the family to arrange the canoe trip too." },
  { id: "dress", t: "Temple clothes", d: "Mundu for men, saree or long skirt for women." },
  { id: "car", t: "Car service", d: "Brakes, coolant, tyres and spare. The ghats are hard on all of them." },
  { id: "tag", t: "FASTag balance", d: "There are tolls on NH44 both ways." },
  { id: "papers", t: "Car papers", d: "Licence, RC, insurance and pollution certificate, on DigiLocker too." },
  { id: "warm", t: "Warm layer and rain jacket", d: "Ooty, Kodaikanal and Munnar are cold at night all year." },
  { id: "offline", t: "Offline maps", d: "Signal drops in Bandipur and on the Munnar roads." },
];

export function Checklist() {
  const trip = useTrip();
  const left = TASKS.filter((t) => !trip.done[t.id]).length;
  return (
    <section className="tasks" id="before" aria-labelledby="before-h">
      <h2 id="before-h">Before you leave</h2>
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
