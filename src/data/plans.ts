import legsJson from "./route.json";
import { MAPS_URL, STOPS, type Stop } from "./stops";

export type Leg = { from: string; to: string; km: number; h: number; pts: number[][] };
export type Plan = {
  id: string;
  label: string;
  name: string;
  /** Opening line on the first screen. */
  intro: string;
  /** Short note at the top of the day planner. */
  about: string;
  leftOut?: string;
  mapsUrl: string;
  stops: Stop[];
  legs: Leg[];
};

/** Hours in route.json are OSRM times, raised on ghat and Keralam roads to agree with mapped estimates. */
const LEGS = legsJson as Leg[];
const key = (id: string) => (id === "home" ? "wanaparthy" : id === "home-again" ? "wanaparthy2" : id);

function legsFor(stops: Stop[]): Leg[] {
  return stops.slice(1).map((s, i) => {
    const from = key(stops[i].id), to = key(s.id);
    const leg = LEGS.find((l) => l.from === from && l.to === to);
    if (!leg) throw new Error(`No road data for ${from} to ${to}. Add it with scripts/add-leg.mjs`);
    return leg;
  });
}

const pick = (id: string, changes: Partial<Stop> = {}): Stop => ({ ...STOPS.find((s) => s.id === id)!, ...changes });

const escape: Stop[] = [
  pick("home"),
  pick("mysuru"),
  pick("bandipur"),
  pick("ooty"),
  pick("adiyogi", {
    nights: 0,
    line: "The longest driving day, broken by Adiyogi",
    body: "We leave Ooty in the dark and come down through Kotagiri and Mettupalayam. We stop at Adiyogi in the cool of the morning, then cross the plains and climb to Kodaikanal before evening.",
    plan: {
      title: "Ooty to Kodaikanal", offset: 0, minNights: 0, more: "If we have time to spare",
      items: [
        { time: "05:00", name: "We leave Ooty", note: "Hairpins in the dark, so we take the first hour slowly" },
        { time: "08:30", name: "Adiyogi and Dhyanalinga", note: "About an hour and a half", q: "Adiyogi Shiva Statue, Coimbatore" },
        { time: "10:00", name: "We leave for Kodaikanal", note: "Through Pollachi and Palani. If we are running late or tired, we skip Adiyogi" },
        { time: "13:00", name: "Lunch near Palani", note: "We eat before the ghat road" },
        { time: "16:30", name: "We reach Kodaikanal", note: "We finish the climb in daylight" },
      ],
    },
    todo: ["Sit quietly in the Dhyanalinga"],
    know: "Isha lists the grounds as open 06:00 to 20:00. The light show is at 19:00, too late for this plan.",
  }),
  pick("kodaikanal", {
    nights: 1,
    body: "We arrive late in the afternoon after the climb from Palani. We rest, walk by the lake if there is light, and see the viewpoints early next morning while the sky is clear.",
    plan: {
      title: "morning views, then Munnar", offset: 1, minNights: 1, more: "If we stay longer",
      items: [
        { time: "06:30", name: "Coaker's Walk", note: "We go before the mist comes up", q: "Coaker's Walk, Kodaikanal" },
        { time: "08:00", name: "Pillar Rocks", note: "Three granite towers above the valley", q: "Pillar Rocks, Kodaikanal" },
        { time: "09:15", name: "Pine Forest", note: "On the same road, if we want another", q: "Pine Forest, Kodaikanal", optional: true },
        { time: "10:30", name: "Breakfast and check out", note: "We buy homemade chocolate for the road" },
        { time: "12:00", name: "We leave for Munnar", note: "Down through Theni, then up the bends at Bodimettu" },
        { time: "17:00", name: "We reach Munnar", note: "Before dark" },
      ],
    },
    todo: ["Cycle the loop around the lake"],
  }),
  pick("munnar", {
    nights: 1,
    plan: {
      title: "tea hills, then down to the water", offset: 1, minNights: 1, more: "If we stay longer",
      items: [
        { time: "06:30", name: "Tea plantations and viewpoints", note: "Best light of the day, and empty roads", q: "Tea plantation viewpoint, Munnar" },
        { time: "08:30", name: "Mattupetty Dam", note: "Only if our morning is going to plan", q: "Mattupetty Dam, Munnar", optional: true },
        { time: "10:30", name: "Breakfast and check out", note: "We pick up tea to take home" },
        { time: "11:30", name: "We leave for Alappuzha", note: "Nearly five hours, much of it downhill bends" },
        { time: "16:45", name: "We reach Alappuzha", note: "In time for the backwaters before sunset" },
      ],
    },
    todo: ["Look for Nilgiri tahr at Eravikulam National Park", "Visit the tea museum", "Watch sunrise from Top Station"],
  }),
  pick("alappuzha", {
    houseboat: false,
    line: "One golden hour on the backwaters",
    body: "We come straight from the hills to the water. We take a small shikara before sunset and sleep in a homestay by a canal. We leave too early the next day for a houseboat to be worth it.",
    plan: {
      title: "the evening we arrive", offset: 0, minNights: 1, more: "If we stay longer",
      items: [
        { time: "16:45", name: "Shikara ride", note: "We book ahead. The sun sets at about 18:20", q: "Shikara boat ride, Alappuzha" },
        { time: "19:00", name: "Dinner by the canal", note: "Karimeen, for those of us who eat fish" },
        { time: "21:00", name: "We sleep early", note: "Tomorrow starts at 05:00, to reach the temple before it closes" },
      ],
    },
    todo: ["Spend a night on a houseboat", "Walk Alappuzha beach"],
    know: "We choose a stay with road access and parking, so we can leave before dawn.",
  }),
  pick("padmanabhaswamy", {
    body: "The reclining deity is so long that we see him in three parts, one doorway at a time. Our whole day turns on reaching him before noon. Kovalam and Kanyakumari follow.",
    plan: {
      title: "Alappuzha to Kanyakumari", offset: 0, minNights: 0, more: "If we have time to spare",
      items: [
        { time: "05:00", name: "We leave Alappuzha", note: "We expect slow stretches and possible roadworks on the highway" },
        { time: "09:30", name: "Padmanabhaswamy Temple", note: "We change into temple clothes first, and spend about two hours", q: "Sree Padmanabhaswamy Temple, Thiruvananthapuram" },
        { time: "12:00", name: "Lunch in the city", note: "A Kerala meal on a banana leaf" },
        { time: "13:15", name: "Kovalam Beach", note: "A short stop by the lighthouse", q: "Lighthouse Beach, Kovalam" },
        { time: "15:00", name: "We leave for Kanyakumari", note: "A little over two hours" },
        { time: "17:15", name: "We reach Kanyakumari", note: "In time for sunset at about 18:15" },
      ],
    },
    todo: ["Visit the Kuthira Malika palace next door"],
  }),
  pick("kovalam", {
    nights: 0,
    line: "A short stop by the lighthouse",
    body: "Kovalam is only 13 km from the temple. We stop for an hour or two, put our feet in the sea, and leave by 15:00 to catch the sunset at Kanyakumari.",
    todo: ["Climb the lighthouse if the queue is short", "Walk along Lighthouse Beach"],
  }),
  pick("kanyakumari", {
    body: "The Bay of Bengal, the Arabian Sea and the Indian Ocean meet at the last town on the mainland. We arrive for sunset, sleep, and are at the shore again for sunrise.",
    plan: {
      title: "sunrise, then we turn for home", offset: 1, minNights: 1, more: "If we stay longer",
      items: [
        { time: "06:15", name: "Sunrise at the shore", note: "The sun comes up at about 06:40", q: "Sunrise View Point, Kanyakumari" },
        { time: "08:00", name: "Vivekananda Rock and Thiruvalluvar Statue", note: "We take the first ferry we can, since queues build quickly", q: "Vivekananda Rock Memorial, Kanyakumari" },
        { time: "10:30", name: "Bhagavathy Amman Temple", note: "Morning darshan usually ends at 12:30", q: "Bhagavathy Amman Temple, Kanyakumari" },
        { time: "11:30", name: "We start the drive home", note: "We stop overnight at Salem. Home is over 1,000 km away" },
      ],
    },
    todo: ["Visit the Gandhi Memorial", "See the sunset a second time"],
  }),
  {
    id: "salem", name: "Salem", native: "சேலம்", lang: "ta", state: "Tamil Nadu", lat: 11.6643, lng: 78.146,
    nights: 1, kind: "halt", rank: 1,
    line: "We sleep here, not at the wheel",
    body: "We leave Kanyakumari only at midday, so Salem is as far as makes sense. It is highway through Madurai the whole way, and we should arrive at about 20:00.",
    todo: ["Break for an hour near Madurai", "Pick a hotel close to NH44", "Leave by 06:00 to be home by evening"],
    know: "If we feel tired, we stop at Madurai or Dindigul instead and take an extra day.",
    span: 3.3,
  },
  pick("home-again"),
];

/** The Sunset Run follows the Soul Journey as far as Kodaikanal, then goes faster to be home on the 12th. */
const same = (id: string, changes: Partial<Stop> = {}): Stop => ({ ...escape.find((s) => s.id === id)!, ...changes });

const sunset: Stop[] = [
  ...["home", "mysuru", "bandipur", "ooty", "adiyogi", "kodaikanal"].map((id) => same(id)),
  same("munnar", {
    line: "One evening among the tea",
    body: "We go down from Kodaikanal through Theni and Bodinayakanur, then up the bends at Bodimettu. We have the last of the light here and leave early, so the road in and the road out are our tea-garden drives.",
    plan: {
      title: "the evening we arrive", offset: 0, minNights: 1, more: "If we stay longer",
      items: [
        { time: "17:00", name: "Tea gardens before dark", note: "We stop on the way in. The sun sets at about 18:20", q: "Tea plantation viewpoint, Munnar" },
        { time: "19:00", name: "Dinner in town", note: "We buy tea, and pick up breakfast for the road" },
        { time: "21:00", name: "We sleep early", note: "We leave at 06:30, and tomorrow is over nine hours of driving" },
      ],
    },
    todo: ["Look for Nilgiri tahr at Eravikulam National Park", "Visit Mattupetty Dam and the tea museum", "Watch sunrise from Top Station"],
  }),
  same("alappuzha", {
    nights: 0,
    line: "Three hours on the backwaters",
    body: "We break the long run south with a boat ride and a Keralam lunch. We leave on time, because Trivandrum is still more than four hours away.",
    plan: {
      title: "Munnar to Trivandrum", offset: 0, minNights: 0, more: "If we stay longer",
      items: [
        { time: "06:30", name: "We leave Munnar", note: "We eat breakfast on the way, with the tea gardens in morning light" },
        { time: "11:30", name: "Shikara ride", note: "We book ahead for an hour and a half", q: "Shikara boat ride, Alappuzha" },
        { time: "13:15", name: "Lunch by the water", note: "Karimeen, for those of us who eat fish" },
        { time: "14:30", name: "We leave for Trivandrum", note: "We expect slow stretches on the highway" },
        { time: "19:00", name: "We reach Trivandrum", note: "We check in close to the temple" },
      ],
    },
    know: "To make this day easier, we can skip Alappuzha and drive straight from Munnar to Trivandrum.",
  }),
  same("padmanabhaswamy", {
    nights: 1,
    body: "We sleep near the temple in Trivandrum so we can be in the queue before sunrise. The reclining deity is so long that we see him in three parts, one doorway at a time.",
    plan: {
      title: "temple, then the coast", offset: 1, minNights: 1, more: "If we have time to spare",
      items: [
        { time: "05:45", name: "We join the queue", note: "We go in temple clothes, and leave our phones at the hotel" },
        { time: "06:30", name: "Darshan", note: "A short slot. If we miss it, the next is usually 08:30, and then we skip Kovalam", q: "Sree Padmanabhaswamy Temple, Thiruvananthapuram" },
        { time: "07:30", name: "Breakfast and check out", note: "Kovalam is only half an hour away" },
      ],
    },
  }),
  same("kovalam", {
    body: "Kovalam is only 13 km from the temple. We spend an hour by the lighthouse in the cool of the morning, and leave by 10:00 to have the afternoon at Kanyakumari.",
    plan: {
      title: "a morning stop", offset: 0, minNights: 0, more: "If we have time to spare",
      items: [
        { time: "08:45", name: "Lighthouse Beach", note: "Quiet at this hour", q: "Lighthouse Beach, Kovalam" },
        { time: "10:00", name: "We leave for Kanyakumari", note: "A little over two hours" },
      ],
    },
    todo: ["Climb the lighthouse if it is open"],
  }),
  same("kanyakumari", {
    nights: 0,
    line: "Sunset where the land runs out",
    body: "The Bay of Bengal, the Arabian Sea and the Indian Ocean meet at the last town on the mainland. We have one full afternoon. We take the ferry first, end on the beach at sunset, then turn for home.",
    plan: {
      title: "afternoon to sunset", offset: 0, minNights: 0, more: "If we stay the night",
      items: [
        { time: "12:30", name: "We go straight to the ferry", note: "The last boat is usually at 16:00 and queues are long, so we eat something quick", q: "Vivekananda Rock Memorial ferry, Kanyakumari" },
        { time: "13:15", name: "Vivekananda Rock and Thiruvalluvar Statue", note: "About two and a half hours, with the glass bridge", q: "Vivekananda Rock Memorial, Kanyakumari" },
        { time: "16:15", name: "Bhagavathy Amman Temple", note: "It usually reopens at 16:00", q: "Bhagavathy Amman Temple, Kanyakumari" },
        { time: "17:30", name: "Sunset on the beach", note: "The sun goes down at about 18:15", q: "Sunset Point, Kanyakumari" },
        { time: "18:45", name: "We leave for Madurai", note: "Over four hours on the highway, with our most rested driver at the wheel" },
      ],
    },
    todo: ["See the sunrise from the shore", "Visit the Gandhi Memorial"],
  }),
  {
    id: "madurai", name: "Madurai", native: "மதுரை", lang: "ta", state: "Tamil Nadu", lat: 9.9252, lng: 78.1198,
    nights: 1, kind: "halt", rank: 6,
    line: "We sleep now, so tomorrow ends at home",
    body: "Stopping here takes four hours off the last day. We choose a hotel on the ring road by NH44, not in the old city, so we can leave quickly in the morning.",
    plan: {
      title: "the drive home", offset: 1, minNights: 1, more: "If we change our minds",
      items: [
        { time: "06:00", name: "We leave Madurai", note: "We fill the tank the night before" },
        { time: "09:30", name: "Breakfast near Salem", note: "We swap drivers here and every two hours after" },
        { time: "13:00", name: "Lunch near Bengaluru", note: "We use the ring road and stay out of the city" },
        { time: "17:30", name: "Tea near Anantapur", note: "If any of us is sleepy, we stop here for the night" },
        { time: "21:45", name: "We reach Wanaparthy", note: "Earlier if the roads are kind" },
      ],
    },
    todo: ["Stay the morning for Meenakshi Temple, and get home a day later"],
    know: "We arrive at about 23:00, so we tell the hotel to expect us late.",
    span: 3,
  },
  same("home-again"),
];

function mapsLink(stops: Stop[]) {
  const at = (s: Stop) => `${s.lat},${s.lng}`, visits = stops.filter((s) => s.kind === "stop");
  const via = encodeURIComponent(visits.slice(0, -1).map(at).join("|"));
  return `https://www.google.com/maps/dir/?api=1&origin=${at(stops[0])}&destination=${at(visits[visits.length - 1])}&waypoints=${via}&travelmode=driving`;
}

/** Add a plan here and it appears in the header. The first one is shown on every load. */
export const PLANS: Plan[] = [
  {
    id: "sunset",
    label: "Plan 1",
    name: "The Southern Sunset Run",
    intro: "Hills, tea, backwaters and one last sunset at Kanyakumari before the drive home.",
    about: "Ten stops in eight days, and we are home on the 12th. We see the sunset at Kanyakumari, and three of our days have long drives.",
    leftOut: "We save Athirappilly, Fort Kochi, Kumbalangi, Jatayu and Varkala for a separate Keralam trip.",
    mapsUrl: mapsLink(sunset),
    stops: sunset,
    legs: legsFor(sunset),
  },
  {
    id: "trail",
    label: "Plan 2",
    name: "The Great Southern Trail",
    intro: "Over the Nilgiris, down the whole Keralam coast and on to Kanyakumari.",
    about: "We make all fifteen stops, with time to slow down in the hills and on the coast.",
    mapsUrl: MAPS_URL,
    stops: STOPS,
    legs: legsFor(STOPS),
  },
  {
    id: "soul",
    label: "Plan 3",
    name: "The Southern Soul Journey",
    intro: "Ooty, Kodaikanal, Munnar, the backwaters and Kanyakumari, without the detours.",
    about: "The same ten stops as Plan 1 with one more day. We also get the Kanyakumari sunrise and a night in Alappuzha.",
    leftOut: "We save Athirappilly, Fort Kochi, Kumbalangi, Jatayu and Varkala for a separate Keralam trip.",
    mapsUrl: mapsLink(escape),
    stops: escape,
    legs: legsFor(escape),
  },
];
