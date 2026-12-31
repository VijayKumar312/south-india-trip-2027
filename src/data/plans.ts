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
    body: "Leave Ooty in the dark and come down through Kotagiri and Mettupalayam. Stop at Adiyogi in the cool of the morning, then cross the plains and climb to Kodaikanal before evening.",
    plan: {
      title: "Ooty to Kodaikanal", offset: 0, minNights: 0, more: "If you have time to spare",
      items: [
        { time: "05:00", name: "Leave Ooty", note: "Hairpins in the dark, so take the first hour slowly" },
        { time: "08:30", name: "Adiyogi and Dhyanalinga", note: "About an hour and a half", q: "Adiyogi Shiva Statue, Coimbatore" },
        { time: "10:00", name: "Leave for Kodaikanal", note: "Through Pollachi and Palani. If you are running late or tired, skip Adiyogi" },
        { time: "13:00", name: "Lunch near Palani", note: "Eat before the ghat road" },
        { time: "16:30", name: "Reach Kodaikanal", note: "Finish the climb in daylight" },
      ],
    },
    todo: ["Sit quietly in the Dhyanalinga"],
    know: "Isha lists the grounds as open 06:00 to 20:00. The light show is at 19:00, too late for this plan.",
  }),
  pick("kodaikanal", {
    nights: 1,
    body: "You arrive late in the afternoon after the climb from Palani. Rest, walk by the lake if there is light, and see the viewpoints early next morning while the sky is clear.",
    plan: {
      title: "morning views, then Munnar", offset: 1, minNights: 1, more: "If you stay longer",
      items: [
        { time: "06:30", name: "Coaker's Walk", note: "Go before the mist comes up", q: "Coaker's Walk, Kodaikanal" },
        { time: "08:00", name: "Pillar Rocks", note: "Three granite towers above the valley", q: "Pillar Rocks, Kodaikanal" },
        { time: "09:15", name: "Pine Forest", note: "On the same road, if you want another", q: "Pine Forest, Kodaikanal", optional: true },
        { time: "10:30", name: "Breakfast and check out", note: "Buy homemade chocolate for the road" },
        { time: "12:00", name: "Leave for Munnar", note: "Down through Theni, then up the bends at Bodimettu" },
        { time: "17:00", name: "Reach Munnar", note: "Arrive before dark" },
      ],
    },
    todo: ["Cycle the loop around the lake"],
  }),
  pick("munnar", {
    nights: 1,
    plan: {
      title: "tea hills, then down to the water", offset: 1, minNights: 1, more: "If you stay longer",
      items: [
        { time: "06:30", name: "Tea plantations and viewpoints", note: "Best light of the day, and empty roads", q: "Tea plantation viewpoint, Munnar" },
        { time: "08:30", name: "Mattupetty Dam", note: "Only if the morning is going to plan", q: "Mattupetty Dam, Munnar", optional: true },
        { time: "10:30", name: "Breakfast and check out", note: "Pick up tea to take home" },
        { time: "11:30", name: "Leave for Alappuzha", note: "Nearly five hours, much of it downhill bends" },
        { time: "16:45", name: "Reach Alappuzha", note: "In time for the backwaters before sunset" },
      ],
    },
    todo: ["Look for Nilgiri tahr at Eravikulam National Park", "Visit the tea museum", "Watch sunrise from Top Station"],
  }),
  pick("alappuzha", {
    houseboat: false,
    line: "One golden hour on the backwaters",
    body: "Come straight from the hills to the water. Take a small shikara before sunset and sleep in a homestay by a canal. You leave too early the next day for a houseboat to be worth it.",
    plan: {
      title: "the evening you arrive", offset: 0, minNights: 1, more: "If you stay longer",
      items: [
        { time: "16:45", name: "Shikara ride", note: "Book ahead. The sun sets at about 18:20", q: "Shikara boat ride, Alappuzha" },
        { time: "19:00", name: "Dinner by the canal", note: "Karimeen, if you eat fish" },
        { time: "21:00", name: "Sleep early", note: "Tomorrow starts at 05:00, to reach the temple before it closes" },
      ],
    },
    todo: ["Spend a night on a houseboat", "Walk Alappuzha beach"],
    know: "Choose a stay with road access and parking, so you can leave before dawn.",
  }),
  pick("padmanabhaswamy", {
    body: "The reclining deity is so long that you see him in three parts, one doorway at a time. This day turns on reaching him before noon. Kovalam and Kanyakumari follow.",
    plan: {
      title: "Alappuzha to Kanyakumari", offset: 0, minNights: 0, more: "If you have time to spare",
      items: [
        { time: "05:00", name: "Leave Alappuzha", note: "Expect slow stretches and possible roadworks on the highway" },
        { time: "09:30", name: "Padmanabhaswamy Temple", note: "Change into temple clothes first. Allow two hours", q: "Sree Padmanabhaswamy Temple, Thiruvananthapuram" },
        { time: "12:00", name: "Lunch in the city", note: "A Kerala meal on a banana leaf" },
        { time: "13:15", name: "Kovalam Beach", note: "A short stop by the lighthouse", q: "Lighthouse Beach, Kovalam" },
        { time: "15:00", name: "Leave for Kanyakumari", note: "A little over two hours" },
        { time: "17:15", name: "Reach Kanyakumari", note: "In time for sunset at about 18:15" },
      ],
    },
    todo: ["Visit the Kuthira Malika palace next door"],
  }),
  pick("kovalam", {
    nights: 0,
    line: "A short stop by the lighthouse",
    body: "Kovalam is only 13 km from the temple. Stop for an hour or two, put your feet in the sea, and leave by 15:00 to catch the sunset at Kanyakumari.",
    todo: ["Climb the lighthouse if the queue is short", "Walk along Lighthouse Beach"],
  }),
  pick("kanyakumari", {
    body: "The Bay of Bengal, the Arabian Sea and the Indian Ocean meet at the last town on the mainland. Arrive for sunset, sleep, and be at the shore again for sunrise.",
    plan: {
      title: "sunrise, then turn for home", offset: 1, minNights: 1, more: "If you stay longer",
      items: [
        { time: "06:15", name: "Sunrise at the shore", note: "The sun comes up at about 06:40", q: "Sunrise View Point, Kanyakumari" },
        { time: "08:00", name: "Vivekananda Rock and Thiruvalluvar Statue", note: "Take the first ferry you can, since queues build quickly", q: "Vivekananda Rock Memorial, Kanyakumari" },
        { time: "10:30", name: "Bhagavathy Amman Temple", note: "Morning darshan usually ends at 12:30", q: "Bhagavathy Amman Temple, Kanyakumari" },
        { time: "11:30", name: "Start the drive home", note: "Stop overnight at Salem. Home is over 1,000 km away" },
      ],
    },
    todo: ["Visit the Gandhi Memorial", "See the sunset a second time"],
  }),
  {
    id: "salem", name: "Salem", native: "சேலம்", lang: "ta", state: "Tamil Nadu", lat: 11.6643, lng: 78.146,
    nights: 1, kind: "halt", rank: 1,
    line: "Sleep here, not at the wheel",
    body: "You leave Kanyakumari only at midday, so Salem is as far as makes sense. It is highway through Madurai the whole way, and you should arrive at about 20:00.",
    todo: ["Break for an hour near Madurai", "Pick a hotel close to NH44", "Leave by 06:00 to be home by evening"],
    know: "If you feel tired, stop at Madurai or Dindigul instead and take an extra day.",
    view: { mood: "dry", dist: 22, pitch: 40, az: 10 },
  },
  pick("home-again"),
];

/** The Sunset Run follows the Soul Journey as far as Kodaikanal, then goes faster to be home on the 12th. */
const same = (id: string, changes: Partial<Stop> = {}): Stop => ({ ...escape.find((s) => s.id === id)!, ...changes });

const sunset: Stop[] = [
  ...["home", "mysuru", "bandipur", "ooty", "adiyogi", "kodaikanal"].map((id) => same(id)),
  same("munnar", {
    line: "One evening among the tea",
    body: "Go down from Kodaikanal through Theni and Bodinayakanur, then up the bends at Bodimettu. You have the last of the light here and leave early, so the road in and the road out are your tea-garden drives.",
    plan: {
      title: "the evening you arrive", offset: 0, minNights: 1, more: "If you stay longer",
      items: [
        { time: "17:00", name: "Tea gardens before dark", note: "Stop on the way in. The sun sets at about 18:20", q: "Tea plantation viewpoint, Munnar" },
        { time: "19:00", name: "Dinner in town", note: "Buy tea, and pick up breakfast for the road" },
        { time: "21:00", name: "Sleep early", note: "You leave at 06:30, and tomorrow is over nine hours of driving" },
      ],
    },
    todo: ["Look for Nilgiri tahr at Eravikulam National Park", "Visit Mattupetty Dam and the tea museum", "Watch sunrise from Top Station"],
  }),
  same("alappuzha", {
    nights: 0,
    line: "Three hours on the backwaters",
    body: "Break the long run south with a boat ride and a Keralam lunch. Leave on time, because Trivandrum is still more than four hours away.",
    plan: {
      title: "Munnar to Trivandrum", offset: 0, minNights: 0, more: "If you stay longer",
      items: [
        { time: "06:30", name: "Leave Munnar", note: "Eat breakfast on the way, with the tea gardens in morning light" },
        { time: "11:30", name: "Shikara ride", note: "Book ahead for an hour and a half", q: "Shikara boat ride, Alappuzha" },
        { time: "13:15", name: "Lunch by the water", note: "Karimeen, if you eat fish" },
        { time: "14:30", name: "Leave for Trivandrum", note: "Expect slow stretches on the highway" },
        { time: "19:00", name: "Reach Trivandrum", note: "Check in close to the temple" },
      ],
    },
    know: "To make this day easier, skip Alappuzha and drive straight from Munnar to Trivandrum.",
  }),
  same("padmanabhaswamy", {
    nights: 1,
    body: "Sleep near the temple in Trivandrum so you can be in the queue before sunrise. The reclining deity is so long that you see him in three parts, one doorway at a time.",
    plan: {
      title: "temple, then the coast", offset: 1, minNights: 1, more: "If you have time to spare",
      items: [
        { time: "05:45", name: "Join the queue", note: "Go in temple clothes, and leave phones at the hotel" },
        { time: "06:30", name: "Darshan", note: "A short slot. If you miss it, the next is usually 08:30, and you should then skip Kovalam", q: "Sree Padmanabhaswamy Temple, Thiruvananthapuram" },
        { time: "07:30", name: "Breakfast and check out", note: "Kovalam is only half an hour away" },
      ],
    },
  }),
  same("kovalam", {
    body: "Kovalam is only 13 km from the temple. Spend an hour by the lighthouse in the cool of the morning, and leave by 10:00 to have the afternoon at Kanyakumari.",
    plan: {
      title: "a morning stop", offset: 0, minNights: 0, more: "If you have time to spare",
      items: [
        { time: "08:45", name: "Lighthouse Beach", note: "Quiet at this hour", q: "Lighthouse Beach, Kovalam" },
        { time: "10:00", name: "Leave for Kanyakumari", note: "A little over two hours" },
      ],
    },
    todo: ["Climb the lighthouse if it is open"],
  }),
  same("kanyakumari", {
    nights: 0,
    line: "Sunset where the land runs out",
    body: "The Bay of Bengal, the Arabian Sea and the Indian Ocean meet at the last town on the mainland. You have one full afternoon. Take the ferry first, end on the beach at sunset, then turn for home.",
    plan: {
      title: "afternoon to sunset", offset: 0, minNights: 0, more: "If you stay the night",
      items: [
        { time: "12:30", name: "Straight to the ferry", note: "The last boat is usually at 16:00 and queues are long. Eat something quick", q: "Vivekananda Rock Memorial ferry, Kanyakumari" },
        { time: "13:15", name: "Vivekananda Rock and Thiruvalluvar Statue", note: "Allow two and a half hours with the glass bridge", q: "Vivekananda Rock Memorial, Kanyakumari" },
        { time: "16:15", name: "Bhagavathy Amman Temple", note: "It usually reopens at 16:00", q: "Bhagavathy Amman Temple, Kanyakumari" },
        { time: "17:30", name: "Sunset on the beach", note: "The sun goes down at about 18:15", q: "Sunset Point, Kanyakumari" },
        { time: "18:45", name: "Leave for Madurai", note: "Over four hours on the highway. Put your most rested driver at the wheel" },
      ],
    },
    todo: ["See the sunrise from the shore", "Visit the Gandhi Memorial"],
  }),
  {
    id: "madurai", name: "Madurai", native: "மதுரை", lang: "ta", state: "Tamil Nadu", lat: 9.9252, lng: 78.1198,
    nights: 1, kind: "halt", rank: 6,
    line: "Sleep now, so tomorrow ends at home",
    body: "Stopping here takes four hours off the last day. Choose a hotel on the ring road by NH44, not in the old city, so you can leave quickly in the morning.",
    plan: {
      title: "the drive home", offset: 1, minNights: 1, more: "If you change your mind",
      items: [
        { time: "06:00", name: "Leave Madurai", note: "Fill the tank the night before" },
        { time: "09:30", name: "Breakfast near Salem", note: "Swap drivers here and every two hours after" },
        { time: "13:00", name: "Lunch near Bengaluru", note: "Use the ring road and stay out of the city" },
        { time: "17:30", name: "Tea near Anantapur", note: "If anyone is sleepy, stop here for the night" },
        { time: "21:45", name: "Reach Wanaparthy", note: "Earlier if the roads are kind" },
      ],
    },
    todo: ["Stay the morning for Meenakshi Temple, and get home a day later"],
    know: "You will arrive at about 23:00, so tell the hotel to expect you late.",
    view: { mood: "dry", dist: 20, pitch: 40, az: 8 },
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
    about: "Ten stops in eight days, home on the 12th. You see the sunset at Kanyakumari, and three days have long drives.",
    leftOut: "Athirappilly, Fort Kochi, Kumbalangi, Jatayu and Varkala are left for a separate Keralam trip.",
    mapsUrl: mapsLink(sunset),
    stops: sunset,
    legs: legsFor(sunset),
  },
  {
    id: "trail",
    label: "Plan 2",
    name: "The Great Southern Trail",
    intro: "Over the Nilgiris, down the whole Keralam coast and on to Kanyakumari.",
    about: "All fifteen stops, with time to slow down in the hills and on the coast.",
    mapsUrl: MAPS_URL,
    stops: STOPS,
    legs: legsFor(STOPS),
  },
  {
    id: "soul",
    label: "Plan 3",
    name: "The Southern Soul Journey",
    intro: "Ooty, Kodaikanal, Munnar, the backwaters and Kanyakumari, without the detours.",
    about: "The same ten stops as Plan 1 with one more day. You also get the Kanyakumari sunrise and a night in Alappuzha.",
    leftOut: "Athirappilly, Fort Kochi, Kumbalangi, Jatayu and Varkala are left for a separate Keralam trip.",
    mapsUrl: mapsLink(escape),
    stops: escape,
    legs: legsFor(escape),
  },
];
