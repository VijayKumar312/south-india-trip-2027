import { PLANS } from "./plans";

export const TYPES = [
  { id: "town", many: "Towns", one: "Town" },
  { id: "temple", many: "Temples and churches", one: "Temple or church" },
  { id: "history", many: "Palaces and landmarks", one: "Palace or landmark" },
  { id: "hills", many: "Hills and viewpoints", one: "Hill or viewpoint" },
  { id: "forest", many: "Forests and gardens", one: "Forest or garden" },
  { id: "water", many: "Lakes, falls and boats", one: "Lake, falls or boats" },
  { id: "beach", many: "Beaches", one: "Beach" },
  { id: "shop", many: "Markets and shops", one: "Market or shop" },
] as const;
export type PlaceType = (typeof TYPES)[number]["id"];

/** What kind of place each stop is. The rest are towns, with their own places below. */
export const STOP_TYPES: Record<string, PlaceType> = {
  bandipur: "forest", adiyogi: "temple", athirappilly: "water", jatayu: "history", varkala: "beach", padmanabhaswamy: "temple", kovalam: "beach",
};
/** Stops that are themselves in the timetable, by their Maps search there. */
export const STOP_SEARCHES: Record<string, string> = {
  adiyogi: "Adiyogi Shiva Statue, Coimbatore",
  padmanabhaswamy: "Sree Padmanabhaswamy Temple, Thiruvananthapuram",
};

export type Sight = {
  /** From the name. It is also the address of the place's page. */
  id: string;
  name: string;
  stop: string;
  type: PlaceType;
  /** Its Maps search. The same search in a plan's timetable gives the day, time and note. */
  q: string;
  /** Other searches in the timetables that mean this place. */
  also?: string[];
  /** Words from the plan's list of ideas that mean this place. */
  idea?: string[];
};

/** Every place inside our stops. A plan shows the ones its timetable or ideas mention. */
const ALL: Omit<Sight, "id">[] = [
  { name: "Chamundeshwari Temple", stop: "mysuru", type: "temple", q: "Chamundeshwari Temple, Mysuru" },
  { name: "Mysore Palace", stop: "mysuru", type: "history", q: "Mysore Palace, Mysuru" },
  { name: "Brindavan Gardens", stop: "mysuru", type: "forest", q: "Brindavan Gardens, Mysuru" },
  { name: "Devaraja Market", stop: "mysuru", type: "shop", q: "Devaraja Market, Mysuru", idea: ["Devaraja Market"] },
  { name: "Lovedale tea estates", stop: "ooty", type: "hills", q: "Tea Estate, Lovedale Road, Ooty" },
  { name: "Doddabetta Peak", stop: "ooty", type: "hills", q: "Doddabetta Peak, Ooty" },
  { name: "Tea factory and chocolate factory", stop: "ooty", type: "shop", q: "Tea Factory and Chocolate Factory, Ooty" },
  { name: "Ooty Pine Forest", stop: "ooty", type: "forest", q: "Pine Forest, Ooty" },
  { name: "Wenlock Downs", stop: "ooty", type: "hills", q: "Wenlock Downs, Ooty" },
  { name: "Pykara Waterfalls", stop: "ooty", type: "water", q: "Pykara Waterfalls, Ooty" },
  { name: "Pykara Lake", stop: "ooty", type: "water", q: "Pykara Lake Boat House, Ooty" },
  { name: "Commercial Road", stop: "ooty", type: "shop", q: "Commercial Road, Ooty" },
  { name: "Nilgiri Mountain Railway", stop: "ooty", type: "history", q: "Ooty Railway Station", idea: ["Nilgiri Mountain Railway"] },
  { name: "Botanical Garden", stop: "ooty", type: "forest", q: "Government Botanical Garden, Ooty", idea: ["Botanical Garden"] },
  { name: "Dhyanalinga", stop: "adiyogi", type: "temple", q: "Dhyanalinga, Isha Yoga Center, Coimbatore", also: ["Adiyogi Shiva Statue, Coimbatore"], idea: ["Dhyanalinga"] },
  { name: "Coaker's Walk", stop: "kodaikanal", type: "hills", q: "Coaker's Walk, Kodaikanal", idea: ["Coaker's Walk"] },
  { name: "Pillar Rocks", stop: "kodaikanal", type: "hills", q: "Pillar Rocks, Kodaikanal", idea: ["Pillar Rocks"] },
  { name: "Kodaikanal Pine Forest", stop: "kodaikanal", type: "forest", q: "Pine Forest, Kodaikanal", idea: ["pine forest"] },
  { name: "Kodaikanal Lake", stop: "kodaikanal", type: "water", q: "Kodaikanal Lake", idea: ["around the lake"] },
  { name: "Munnar tea gardens", stop: "munnar", type: "hills", q: "Tea plantation viewpoint, Munnar" },
  { name: "Mattupetty Dam", stop: "munnar", type: "water", q: "Mattupetty Dam, Munnar", idea: ["Mattupetty Dam"] },
  { name: "Eravikulam National Park", stop: "munnar", type: "forest", q: "Eravikulam National Park, Munnar", idea: ["Eravikulam"] },
  { name: "Tea museum", stop: "munnar", type: "history", q: "Tea Museum, Munnar", idea: ["tea museum"] },
  { name: "Top Station", stop: "munnar", type: "hills", q: "Top Station, Munnar", idea: ["Top Station"] },
  { name: "Vazhachal Falls", stop: "athirappilly", type: "water", q: "Vazhachal Falls", idea: ["Vazhachal"] },
  { name: "Chinese fishing nets", stop: "fort-kochi", type: "history", q: "Chinese Fishing Nets, Fort Kochi", idea: ["nets at sunset"] },
  { name: "St Francis Church", stop: "fort-kochi", type: "temple", q: "St Francis Church, Fort Kochi", idea: ["St Francis Church"] },
  { name: "Jew Town", stop: "fort-kochi", type: "shop", q: "Jew Town, Mattancherry, Kochi", idea: ["Jew Town"] },
  { name: "Dutch Palace", stop: "fort-kochi", type: "history", q: "Mattancherry Palace, Kochi", idea: ["Dutch Palace"] },
  { name: "Kumbalangi canals by canoe", stop: "kumbalangi", type: "water", q: "Kumbalangi village tour, Kochi", idea: ["canoe"] },
  { name: "Alappuzha backwaters", stop: "alappuzha", type: "water", q: "Shikara boat ride, Alappuzha", idea: ["shikara"] },
  { name: "Alappuzha Beach", stop: "alappuzha", type: "beach", q: "Alappuzha Beach", idea: ["Alappuzha beach"] },
  { name: "North Cliff", stop: "varkala", type: "hills", q: "North Cliff, Varkala", idea: ["North Cliff"] },
  { name: "Janardanaswamy Temple", stop: "varkala", type: "temple", q: "Janardanaswamy Temple, Varkala", idea: ["Janardanaswamy"] },
  { name: "Papanasam Beach", stop: "varkala", type: "beach", q: "Papanasam Beach, Varkala", idea: ["Papanasam"] },
  { name: "Kuthira Malika palace", stop: "padmanabhaswamy", type: "history", q: "Kuthira Malika Palace, Thiruvananthapuram", idea: ["Kuthira Malika"] },
  { name: "Lighthouse Beach", stop: "kovalam", type: "beach", q: "Lighthouse Beach, Kovalam", idea: ["Lighthouse Beach"] },
  { name: "Kovalam lighthouse", stop: "kovalam", type: "history", q: "Vizhinjam Lighthouse, Kovalam", idea: ["Climb the lighthouse"] },
  { name: "Vizhinjam harbour", stop: "kovalam", type: "water", q: "Vizhinjam Harbour", idea: ["Vizhinjam"] },
  { name: "Vivekananda Rock Memorial", stop: "kanyakumari", type: "history", q: "Vivekananda Rock Memorial, Kanyakumari", also: ["Vivekananda Rock Memorial ferry, Kanyakumari"], idea: ["Vivekananda Rock"] },
  { name: "Thiruvalluvar Statue", stop: "kanyakumari", type: "history", q: "Thiruvalluvar Statue, Kanyakumari", also: ["Vivekananda Rock Memorial, Kanyakumari"], idea: ["Thiruvalluvar"] },
  { name: "Bhagavathy Amman Temple", stop: "kanyakumari", type: "temple", q: "Bhagavathy Amman Temple, Kanyakumari" },
  { name: "Sunset Point", stop: "kanyakumari", type: "beach", q: "Sunset Point, Kanyakumari", idea: ["sunset a second time", "sun set and rise"] },
  { name: "Sunrise View Point", stop: "kanyakumari", type: "beach", q: "Sunrise View Point, Kanyakumari", idea: ["sunrise from the shore", "sun set and rise"] },
  { name: "Gandhi Memorial", stop: "kanyakumari", type: "history", q: "Gandhi Memorial, Kanyakumari", idea: ["Gandhi Memorial"] },
  { name: "Meenakshi Temple", stop: "madurai", type: "temple", q: "Meenakshi Amman Temple, Madurai", idea: ["Meenakshi"] },
];

export const SIGHTS: Sight[] = ALL.map((s) => ({ ...s, id: s.name.toLowerCase().replace(/'/g, "").replace(/[^a-z]+/g, "-") }));

// A place added to a timetable but not here would be missing from the page without anyone noticing
const known = new Set([...SIGHTS.flatMap((s) => [s.q, ...(s.also ?? [])]), ...Object.values(STOP_SEARCHES)]);
for (const p of PLANS) for (const s of p.stops) for (const i of s.plan?.items ?? []) if (i.q && !known.has(i.q)) throw new Error(`Add "${i.q}" to SIGHTS in src/data/places.ts`);
