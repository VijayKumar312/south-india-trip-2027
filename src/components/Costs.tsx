"use client";

import { Fragment, useEffect, useRef, useState, type FormEvent } from "react";
import { ITEMS, nameOf, type Expense, type Item } from "@/data/expense-items";
import { searchHere } from "@/data/search";
import { deleteExpense, findExpenses, retry, saveExpense, unlock, useShared } from "@/lib/sync";
import { thisDevice } from "@/lib/device";
import { Pager, SearchBox, useFinder } from "./Finder";
import { dateFor, dayOf, fmtDate, rupees, setTrip, today, usePlan, type Budget } from "@/lib/trip";

type Field = { k: keyof Budget; label: string; unit: string; min: number };
const TRAVEL: Field[] = [
  { k: "local", label: "Extra for local driving", unit: "% on top of the distance", min: 0 },
  { k: "kmpl", label: "Car mileage", unit: "km a litre", min: 1 },
  { k: "fuel", label: "Diesel price", unit: "₹ a litre", min: 0 },
  { k: "car", label: "Car rent", unit: "₹ a day", min: 0 },
  { k: "tolls", label: "Tolls", unit: "₹ in total, with FASTag", min: 0 },
];
const STAY: Field[] = [
  { k: "rooms", label: "Rooms per night", unit: "rooms", min: 1 },
  { k: "room", label: "Room price", unit: "₹ a night", min: 0 },
  { k: "houseboat", label: "Night on a houseboat", unit: "₹ for the private boat", min: 0 },
];
const FOOD: Field[] = [
  { k: "people", label: "Travellers", unit: "people", min: 1 },
  { k: "food", label: "Food", unit: "₹ a person a day", min: 0 },
  { k: "extras", label: ITEMS.tickets, unit: "₹ in total", min: 0 },
];

function NumberField({ label, unit, min, value, onChange, onBlur }: { label: string; unit: string; min: number; value: number; onChange: (n: number) => void; onBlur?: () => void }) {
  return (
    <label>
      <span>{label}</span>
      <input
        type="number" inputMode="numeric" min={min} value={value || ""} placeholder="0" onBlur={onBlur}
        onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
      />
      <small>{unit}</small>
    </label>
  );
}

type Line = { item: string; name: string; estimate: number };

export function Costs() {
  const { trip, plan: chosen, nights, days: plan } = usePlan();
  const { access, expenses, people, choices, waiting, rejected } = useShared();
  const [editing, setEditing] = useState<Expense | null>(null);
  const b = trip.budget;
  const sleepsAfloat = chosen.stops.some((s) => s.houseboat);
  const boat = chosen.stops.reduce((a, s) => a + (s.houseboat ? (nights[s.id] ?? 0) : 0), 0);
  const roomNights = plan.nights - 1 - boat;
  const own = trip.km[chosen.id], km = own ?? plan.km;
  const mapped = plan.km.toLocaleString("en-IN");
  const setKm = (n: number | null) => {
    const rest = { ...trip.km };
    delete rest[chosen.id];
    setTrip({ km: n === null || n === plan.km ? rest : { ...rest, [chosen.id]: n } });
  };
  const field = (f: Field) => (
    <NumberField key={f.k} label={f.label} unit={f.unit} min={f.min} value={b[f.k]} onChange={(n) => setTrip({ budget: { ...b, [f.k]: n } })} />
  );

  const label = (item: Item) => nameOf(choices.items, item) || ITEMS[item];
  const spent = (item: string) => expenses.reduce((a, e) => a + (e.item === item ? e.amount : 0), 0);
  const plans: { name: string; lines: Line[] }[] = [
    {
      name: "Travel",
      lines: [
        { item: "diesel", name: label("diesel"), estimate: ((km * (1 + b.local / 100)) / Math.max(1, b.kmpl)) * b.fuel },
        // The evening you leave is not charged, so rent runs from day 2
        { item: "rent", name: `${label("rent")}, ${plan.days - 1} days`, estimate: (plan.days - 1) * b.car },
        { item: "tolls", name: label("tolls"), estimate: b.tolls },
      ],
    },
    {
      name: "Stay",
      lines: [
        { item: "rooms", name: label("rooms"), estimate: roomNights * b.rooms * b.room },
        { item: "houseboat", name: label("houseboat"), estimate: boat * b.houseboat },
      ],
    },
    {
      name: "Food and visits",
      lines: [
        { item: "food", name: label("food"), estimate: plan.days * b.people * b.food },
        { item: "tickets", name: label("tickets"), estimate: b.extras },
      ],
    },
    // Whatever we added ourselves has no estimate, so it shows once something is spent on it
    { name: "Other", lines: choices.items.filter((c) => c.id === "other" || !Object.hasOwn(ITEMS, c.id)).map((c) => ({ item: c.id, name: c.name, estimate: 0 })) },
  ];
  const groups = plans
    .map((g) => {
      // An estimate holds until you have spent more than it
      const lines = g.lines
        .map((l) => ({ ...l, spent: spent(l.item) }))
        .map((l) => ({ ...l, expected: Math.max(l.estimate, l.spent) }))
        .filter((l) => l.expected > 0 || !(g.name === "Other" || (l.item === "houseboat" && !sleepsAfloat)));
      return { name: g.name, lines, spent: lines.reduce((a, l) => a + l.spent, 0), expected: lines.reduce((a, l) => a + l.expected, 0) };
    })
    .filter((g) => g.lines.length);
  const total = groups.reduce((a, g) => a + g.expected, 0);
  const payers = people
    .map((p) => ({ ...p, paid: expenses.reduce((a, e) => a + (e.paidBy === p.name ? e.amount : 0), 0) }))
    .filter((p) => p.active || p.paid > 0);
  const totalSpent = groups.reduce((a, g) => a + g.spent, 0);

  return (
    <>
      <section className="costs" id="costs" aria-labelledby="costs-h">
        <div>
          <h2 id="costs-h">Our costs</h2>
          <p>We add each expense as we pay it. The total starts from what we already know and updates with every entry.</p>
          <NotReady />
          {access === "ready" && (
            <>
              <ExpenseForm key={editing?.id ?? "new"} editing={editing} houseboat={sleepsAfloat} onDone={() => setEditing(null)} />
              <p className="spend-state" role="status">
                {rejected && "One expense could not be saved. Please add it again. "}
                {waiting > 0 && `${waiting} ${waiting === 1 ? "change is" : "changes are"} saved on this phone and will upload when there is a signal.`}
              </p>
              <ThisDevice />
              <Entries expenses={expenses} start={trip.start} onEdit={setEditing} />
            </>
          )}
        </div>
        <div className="bill" aria-live="polite">
          <p className="bill-total">{rupees(total)}</p>
          <p>
            {rupees(totalSpent)} spent, {rupees(total - totalSpent)} to go
            {b.people > 0 && <><br />{rupees(total / b.people)} each for {b.people}</>}
          </p>
          <ul>
            {groups.map((g) => (
              <li key={g.name}>
                <b>{g.name}</b><small>Spent</small><small>Expected</small>
                <i><i style={{ width: `${g.expected ? (g.spent / g.expected) * 100 : 0}%` }} /></i>
                {g.lines.map((l) => (
                  <Fragment key={l.item}><span>{l.name}</span><span>{rupees(l.spent)}</span><span>{rupees(l.expected)}</span></Fragment>
                ))}
              </li>
            ))}
            {access === "ready" && (
              <li className="payers">
                <b>Who paid</b>
                {payers.map((p) => <Fragment key={p.name}><span>{p.name}</span><span>{rupees(p.paid)}</span></Fragment>)}
              </li>
            )}
          </ul>
        </div>
      </section>
      <section className="estimates" id="estimates" aria-labelledby="est-h">
        <h2 id="est-h">Estimates</h2>
        <p>We have filled in diesel, car rent and tolls. Every other price is 0 until we know it. An estimate counts until our expenses go past it.</p>
        <div className="est-groups">
          <fieldset>
            <legend>Travel</legend>
            <p>Rent runs from the morning after we leave to the day we get home. Tolls add up published FASTag rates.</p>
            <div className="fields">
              <NumberField
                label="Distance" unit={own === undefined ? "km, from the mapped route" : `km. The mapped route is ${mapped}`} min={1} value={km}
                onChange={setKm} onBlur={() => own === 0 && setKm(null)}
              />
              {TRAVEL.map(field)}
            </div>
          </fieldset>
          <fieldset>
            <legend>Stay</legend>
            <p>We need rooms for {roomNights} {roomNights === 1 ? "night" : "nights"}. We spend the first night driving.</p>
            <div className="fields">{STAY.filter((f) => f.k !== "houseboat" || sleepsAfloat).map(field)}</div>
          </fieldset>
          <fieldset>
            <legend>Food and visits</legend>
            <p>We count food for each of us on all {plan.days} days.</p>
            <div className="fields">{FOOD.map(field)}</div>
          </fieldset>
        </div>
      </section>
    </>
  );
}

/** What stands in for the expense form until this device may use it. */
export function NotReady() {
  const { access } = useShared();
  return (
    <>
      {access === "loading" && <p className="spend-note">Opening…</p>}
      {access === "setup" && <p className="spend-note">Expenses and notes are switched off until a passcode is set. Add TRIP_PASSCODE to the project&apos;s environment variables, then deploy again.</p>}
      {access === "unreachable" && (
        <p className="spend-note">This could not be opened. There may be no signal. <button type="button" className="textbtn" onClick={retry}>Try again</button></p>
      )}
      {access === "locked" && <Unlock />}
    </>
  );
}

const PAYER_KEY = "south-india-trip-payer";
function lastPayer() {
  try {
    return localStorage.getItem(PAYER_KEY) ?? "";
  } catch {
    return "";
  }
}

/** `onDone` gets a short description of what was saved, or nothing when cancelled. */
export function ExpenseForm({ editing, houseboat, onDone }: { editing: Expense | null; houseboat: boolean; onDone: (saved?: string) => void }) {
  const { people, choices } = useShared();
  const names = people.filter((p) => p.active || p.name === editing?.paidBy).map((p) => p.name);
  const [item, setItem] = useState<string>(editing?.item ?? choices.items.find((c) => c.active)?.id ?? "other");
  const [amount, setAmount] = useState(editing ? String(editing.amount) : "");
  const [date, setDate] = useState(editing?.date ?? today());
  const [note, setNote] = useState(editing?.note ?? "");
  // Each phone usually belongs to one person, so offer whoever paid last
  const [chosen, setPaidBy] = useState(() => editing ? editing.paidBy : lastPayer());
  const paidBy = names.includes(chosen) ? chosen : "";
  const [method, setMethod] = useState(editing?.method ?? "");
  const [bad, setBad] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const ok = paidBy !== "" && saveExpense({ id: editing?.id, item, amount: Number(amount), date, note, paidBy, method });
    setBad(!ok);
    if (!ok) return;
    if (!editing) {
      try {
        localStorage.setItem(PAYER_KEY, paidBy);
      } catch {
        // Not remembered, so it has to be chosen each time
      }
    }
    // Keep the date and type, since the next one is often from the same stop
    setAmount("");
    setNote("");
    setMethod("");
    onDone(`${rupees(Number(amount))} for ${nameOf(choices.items, item)}`);
  };
  return (
    <form className="spend" onSubmit={submit} aria-label={editing ? "Change an expense" : "Add an expense"}>
      <div className="fields">
        <label><span>Amount</span><input type="number" inputMode="decimal" min="0.01" max="10000000" step="0.01" required placeholder="₹" autoFocus={!!editing} value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
        <label>
          <span>For</span>
          <select value={item} onChange={(e) => setItem(e.target.value)}>
            {/* Only offered when the plan sleeps on one, or when an entry already uses it */}
            {choices.items.filter((c) => c.id === item || (c.active && (c.id !== "houseboat" || houseboat))).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label><span>Date</span><input type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label>
          <span>Paid by</span>
          <select required value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
            <option value="" disabled>Choose</option>
            {names.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </label>
        <label>
          <span>Paid with</span>
          <select value={method} onChange={(e) => setMethod(e.target.value)}>
            <option value="">Optional</option>
            {choices.methods.filter((c) => c.active || c.id === method).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label><span>Note</span><input type="text" maxLength={200} placeholder="Optional" value={note} onChange={(e) => setNote(e.target.value)} /></label>
      </div>
      {bad && <p className="spend-bad" role="alert">Check the amount, the date and who paid.</p>}
      <div className="spend-go">
        <button type="submit" className="btn">{editing ? "Save changes" : "Add expense"}</button>
        {editing && <button type="button" className="btn ghost" onClick={() => onDone()}>Cancel</button>}
      </div>
    </form>
  );
}

/** Tells everyone that devices are recorded, and which one is theirs. */
function ThisDevice() {
  const [name, setName] = useState("");
  useEffect(() => void thisDevice().then((d) => setName(d.name)), []);
  return name && <p className="spend-note">This is {name}. We save it with every expense added, changed or deleted here.</p>;
}

function Entries({ expenses, start, onEdit }: { expenses: Expense[]; start: string; onEdit: (e: Expense) => void }) {
  const { choices, waiting } = useShared();
  const { q, search, setWanted, shown } = useFinder(expenses, waiting, findExpenses, (text, page) => searchHere(expenses, choices, text, page));
  const top = useRef<HTMLDivElement>(null);
  if (!expenses.length) return <p className="spend-note">No expenses yet. Our first one will show here.</p>;
  const { rows, total, amount, page, pages } = shown;
  const dates = [...new Set(rows.map((e) => e.date))];
  return (
    <div className="entries" ref={top}>
      <SearchBox label="Search our expenses" placeholder="Name, type, note, amount or date" onSearch={search} />
      {q && <p role="status">{total ? `${total} ${total === 1 ? "expense" : "expenses"} found, ${rupees(amount)} in total.` : "No expenses match that."}</p>}
      <ol>
        {dates.map((date) => {
          const list = rows.filter((e) => e.date === date), day = dayOf(start, date), d = dateFor(date, 1);
          // The whole day, even when it runs over two pages. A search shows its own total instead.
          const spent = expenses.reduce((a, e) => a + (e.date === date ? e.amount : 0), 0);
          return (
            <li key={date}>
              <h3>{day ? `Day ${day}, ` : ""}{d && fmtDate(d)}{!q && <b>{rupees(spent)}</b>}</h3>
              <ul>
                {list.map((e) => {
                  const what = nameOf(choices.items, e.item), how = nameOf(choices.methods, e.method ?? "");
                  return (
                    <li key={e.id}>
                      <span>
                        <b>{what}</b>
                        <small>{[e.paidBy && `Paid by ${e.paidBy}`, how, e.note].filter(Boolean).join(", ")}</small>
                        {(e.addedOn || e.changedOn) && <small>{[e.addedOn && `Added on ${e.addedOn}`, e.changedOn && `${e.addedOn ? "changed" : "Changed"} on ${e.changedOn}`].filter(Boolean).join(", ")}</small>}
                      </span>
                      <b>{rupees(e.amount)}</b>
                      <button type="button" className="textbtn" onClick={() => onEdit(e)}>Edit<span className="sr"> {what}, {rupees(e.amount)}</span></button>
                      <button type="button" className="textbtn" onClick={() => confirm(`Delete ${what}, ${rupees(e.amount)}?`) && deleteExpense(e.id)}>Delete<span className="sr"> {what}, {rupees(e.amount)}</span></button>
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ol>
      <Pager
        page={page} pages={pages} label="Pages of expenses"
        onPage={(n) => {
          setWanted(n);
          top.current?.scrollIntoView({ block: "start" });
        }}
      />
    </div>
  );
}

const UNLOCK_ERRORS = {
  wrong: "That is not the passcode. Try again.",
  wait: "Too many wrong tries. Wait 15 minutes.",
  failed: "The passcode could not be checked. Try again when there is a signal.",
};

function Unlock() {
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<keyof typeof UNLOCK_ERRORS | null>(null);
  const [checking, setChecking] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setChecking(true);
    const result = await unlock(passcode);
    if (result === "ok") return;
    setError(result);
    setChecking(false);
  };
  return (
    <form className="spend" onSubmit={submit}>
      <label className="one"><span>Trip passcode</span><input type="password" autoComplete="current-password" required value={passcode} onChange={(e) => setPasscode(e.target.value)} /></label>
      {error && <p className="spend-bad" role="alert">{UNLOCK_ERRORS[error]}</p>}
      <div className="spend-go"><button type="submit" className="btn" disabled={checking}>{checking ? "Checking…" : "Unlock"}</button></div>
    </form>
  );
}
