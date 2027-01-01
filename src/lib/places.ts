import type { Plan } from "@/data/plans";
import { SIGHTS, STOP_SEARCHES, STOP_TYPES, TYPES, type PlaceType } from "@/data/places";
import type { Stop } from "@/data/stops";
import { hasWords, wordsIn } from "@/data/search";
import { dateFor, fmtDate, type Row } from "./trip";

/** How sure we are to go, in this plan. */
export const CHANCES = [
  { id: "planned", name: "We plan to go" },
  { id: "optional", name: "Optional" },
  { id: "spare", name: "If we have time" },
] as const;
type Chance = (typeof CHANCES)[number]["id"];

export type Place = {
  /** Names its page, together with the stop. */
  id: string;
  key: string;
  name: string;
  stop: Stop;
  /** True for the stop itself, false for a place inside it. */
  main: boolean;
  type: PlaceType;
  chance: Chance;
  day: number;
  time: string;
  note: string;
  q: string;
};

/** Every place a plan covers, in the order we reach them. Days and times follow the nights we have chosen. */
export function placesIn(plan: Plan, rows: Row[], nights: Record<string, number>): Place[] {
  const fits = (s: Stop) => !!s.plan && (nights[s.id] ?? 0) >= s.plan.minNights;
  const timed = plan.stops.flatMap((s, i) => (s.plan?.items ?? []).map((item) => ({ item, fits: fits(s), day: rows[i].arrive + (fits(s) ? s.plan!.offset : 0) })));
  const find = (searches: string[]) => searches.map((q) => timed.find((t) => t.item.q === q)).find((t) => t !== undefined);

  const order = new Map(plan.stops.map((s, i) => [s.id, i]));
  return plan.stops
    .flatMap((stop, i): Place[] => {
      if (stop.kind === "home") return [];
      const arrive = rows[i].arrive, at = find([STOP_SEARCHES[stop.id] ?? ""]);
      const main: Place = {
        id: stop.id, key: stop.id, name: stop.name, stop, main: true, type: STOP_TYPES[stop.id] ?? "town", chance: "planned",
        day: at?.fits ? at.day : arrive, time: at?.fits ? at.item.time : "", note: stop.line, q: STOP_SEARCHES[stop.id] ?? `${stop.name}, ${stop.state}`,
      };
      const inside = SIGHTS.filter((s) => s.stop === stop.id).flatMap((s): Place[] => {
        const place = { id: s.id, key: `${stop.id} ${s.name}`, name: s.name, stop, main: false, type: s.type, q: s.q };
        const t = find([s.q, ...(s.also ?? [])]);
        // Without enough nights the timetable does not happen, so its places are only a maybe
        if (t) return [{ ...place, chance: !t.fits ? "spare" : t.item.optional ? "optional" : "planned", day: t.day, time: t.fits ? t.item.time : "", note: t.item.note }];
        const idea = stop.todo.find((x) => s.idea?.some((w) => x.includes(w)));
        if (!idea) return [];
        // Next to a timetable the ideas are for spare time. Without one, they are what we do there.
        return [{ ...place, chance: stop.plan ? "spare" : "planned", day: arrive + (fits(stop) ? stop.plan!.offset : 0), time: "", note: idea }];
      });
      return [main, ...inside];
    })
    .sort((a, b) => a.day - b.day || order.get(a.stop.id)! - order.get(b.stop.id)! || +b.main - +a.main || (a.time || "99").localeCompare(b.time || "99"));
}

export const pageOf = (p: Place) => (p.main ? `/places/${p.stop.id}` : `/places/${p.stop.id}/${p.id}`);

export const SORTS = [
  { id: "stop", name: "Place by place" },
  { id: "trip", name: "Day by day" },
  { id: "late", name: "Last day first" },
  { id: "name", name: "Name, A to Z" },
  { id: "type", name: "Type of place" },
] as const;
export type Sort = (typeof SORTS)[number]["id"];
/** An empty choice lets everything through. */
export type Filters = { type: string; chance: string; state: string };

export const typeOf = (p: Place) => TYPES.find((t) => t.id === p.type)!;
export const chanceOf = (p: Place) => CHANCES.find((c) => c.id === p.chance)!;
export function dayName(start: string, day: number) {
  const date = dateFor(start, day);
  return `Day ${day}${date ? `, ${fmtDate(date)}` : ""}`;
}

export function searchPlaces(all: Place[], q: string, start: string) {
  const words = wordsIn(q);
  // "day 3" means that day, not 13:15 or day 13
  const number = (w: string) => /^\d+$/.test(w), numbers = words.filter(number), rest = words.filter((w) => !number(w));
  return all.filter((p) => {
    const day = dayName(start, p.day), its: string[] = day.match(/\d+/g) ?? [];
    return numbers.every((n) => its.includes(n)) && hasWords([p.name, p.stop.name, p.stop.native, p.stop.state, typeOf(p).many, typeOf(p).one, chanceOf(p).name, p.note, day, p.time].join(" "), rest);
  });
}
/** The stops that still have something to show, in trip order. Each comes with the matching places inside it. */
export const stopsOf = (all: Place[]) => [...new Set(all.map((p) => p.stop))].map((stop) => ({ stop, inside: all.filter((p) => p.stop === stop && !p.main) }));
const valueOf = { type: (p: Place) => p.type, chance: (p: Place) => p.chance, state: (p: Place) => p.stop.state } satisfies Record<keyof Filters, (p: Place) => string>;
/** The places that pass the filters, leaving one filter out to count what it could show. */
export const filterPlaces = (all: Place[], f: Filters, except?: keyof Filters) =>
  all.filter((p) => (Object.keys(valueOf) as (keyof Filters)[]).every((k) => k === except || !f[k] || valueOf[k](p) === f[k]));
export const countBy = (all: Place[], k: keyof Filters, value: string) => all.filter((p) => valueOf[k](p) === value).length;

/** The list under its headings. Sorted by name there is only one group, without a heading. */
export function groupPlaces(all: Place[], sort: Exclude<Sort, "stop">, start: string): { title: string; places: Place[] }[] {
  const byName = (a: Place, b: Place) => a.name.localeCompare(b.name, "en");
  if (sort === "name") return all.length ? [{ title: "", places: [...all].sort(byName) }] : [];
  if (sort === "type") return TYPES.map((t) => ({ title: t.many as string, places: all.filter((p) => p.type === t.id) })).filter((g) => g.places.length);
  const days = [...new Set(all.map((p) => p.day))];
  if (sort === "late") days.reverse();
  return days.map((d) => ({ title: dayName(start, d), places: all.filter((p) => p.day === d) }));
}
