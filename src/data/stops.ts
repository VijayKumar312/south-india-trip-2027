export type Lang = "te" | "kn" | "ta" | "ml";
export type Stop = {
  id: string;
  name: string;
  native: string;
  lang: Lang;
  state: string;
  lat: number;
  lng: number;
  /** Suggested nights. 0 means you visit and keep driving. */
  nights: number;
  kind: "home" | "stop" | "halt";
  line: string;
  body: string;
  todo: string[];
  know: string;
  /** A timed day. `offset` is days after arrival. Items with `q` link to a Maps search. */
  plan?: {
    title: string;
    offset: number;
    minNights: number;
    more: string;
    items: { time: string; name: string; note: string; q?: string; optional?: boolean }[];
  };
  link?: { href: string; label: string };
  /** Nights here are on a houseboat, which is priced separately. */
  houseboat?: boolean;
  /** Label priority in the full-route view. */
  rank: number;
  /** Degrees of latitude the map shows while you are here. */
  span: number;
};

/** Coordinates come from the shared Google Maps route. */
export const STOPS: Stop[] = [
  {
    id: "home", name: "Wanaparthy", native: "వనపర్తి", lang: "te", state: "Telangana", lat: 16.3622, lng: 78.0665,
    nights: 0, kind: "home", line: "", body: "", todo: [], know: "", rank: 10,
    span: 3.9,
  },
  {
    id: "mysuru", name: "Mysuru", native: "ಮೈಸೂರು", lang: "kn", state: "Karnataka", lat: 12.2958, lng: 76.6394,
    nights: 0, kind: "stop", rank: 9,
    line: "Through the night to the city of palaces",
    body: "We leave Wanaparthy at about 21:00 and drive through the night, down NH44 and around Bengaluru. We reach Mysuru around 06:45, spend the day here and leave for Ooty in the afternoon.",
    plan: {
      title: "we arrive at dawn and leave by 16:00", offset: 0, minNights: 0, more: "If we stay longer",
      items: [
        { time: "06:45", name: "We reach Mysuru", note: "We take a room for a few hours to wash, rest and have breakfast" },
        { time: "08:00", name: "Chamundeshwari Temple", note: "On Chamundi Hill, with a view over the city", q: "Chamundeshwari Temple, Mysuru", optional: true },
        { time: "10:00", name: "Mysore Palace", note: "We get there at opening and spend about two hours", q: "Mysore Palace, Mysuru" },
        { time: "12:30", name: "Lunch", note: "Our night drivers nap after this" },
        { time: "14:00", name: "Brindavan Gardens", note: "About 45 minutes each way, so we skip it if we are tired. The fountain show is after dark, too late for this plan", q: "Brindavan Gardens, Mysuru", optional: true },
        { time: "16:00", name: "We leave for Ooty", note: "We can't leave after 18:00, because the Bandipur forest road shuts at 21:00" },
        { time: "19:30", name: "We reach Ooty", note: "The last stretch is a dark ghat road, so we take it slowly" },
      ],
    },
    todo: ["Buy jasmine and sandalwood at Devaraja Market", "See the palace lit up, from about 19:00 on Sundays and public holidays"],
    know: "The palace is usually open 10:00 to 17:30. The temple usually closes from 14:00 to 15:30.",
    span: 3,
  },
  {
    id: "bandipur", name: "Bandipur National Park", native: "ಬಂಡೀಪುರ", lang: "kn", state: "Karnataka", lat: 11.6659, lng: 76.6298,
    nights: 0, kind: "stop", rank: 3,
    line: "The highway runs through tiger country",
    body: "NH181 goes straight through the reserve, so the drive is the visit. We go slowly with the windows up. Chital and langur are common beside the road, and elephants cross when they feel like it.",
    todo: ["Reach the forest by about 17:30, while there is still light", "Stay in the car and don't stop inside the forest", "Save the safari for another trip, since there is no time for it this evening"],
    know: "The forest road is shut from 21:00 to 06:00, with no practical way around it to Ooty.",
    link: { href: "https://bandipurtr.in", label: "Bandipur Tiger Reserve" },
    span: 1.95,
  },
  {
    id: "ooty", name: "Ooty", native: "உதகமண்டலம்", lang: "ta", state: "Tamil Nadu", lat: 11.4102, lng: 76.695,
    nights: 2, kind: "stop", rank: 8,
    line: "We climb 1,200 metres by nightfall",
    body: "The road leaves the forest and winds up through Gudalur into eucalyptus and tea. We keep our jackets within reach. Then we check in, rest and sleep early, because our next day starts at six.",
    plan: {
      title: "early morning to night", offset: 1, minNights: 2, more: "If we stay longer",
      items: [
      { time: "06:00", name: "Tea estates, Lovedale Road", note: "First light and mist over the bushes, before the traffic", q: "Tea Estate, Lovedale Road, Ooty" },
      { time: "07:30", name: "Doddabetta Peak", note: "The highest point in the Nilgiris, clearest in the morning", q: "Doddabetta Peak, Ooty" },
      { time: "09:00", name: "Government tea factory and chocolate factory", note: "We get there at opening, then taste and shop", q: "Tea Factory and Chocolate Factory, Ooty" },
      { time: "11:00", name: "Pine Forest", note: "We walk between tall, straight rows of trees", q: "Pine Forest, Ooty" },
      { time: "12:00", name: "Wenlock Downs", note: "Open rolling grassland, good for photos", q: "Wenlock Downs, Ooty" },
      { time: "13:00", name: "Lunch", note: "We eat on the Pykara road, or carry a packed lunch" },
      { time: "14:00", name: "Pykara Waterfalls", note: "A short walk down to the cascades", q: "Pykara Waterfalls, Ooty" },
      { time: "15:30", name: "Pykara Lake", note: "We take the boat ride. Counters close around 17:00", q: "Pykara Lake Boat House, Ooty" },
      { time: "17:30", name: "We drive back to Ooty", note: "About 20 km, so we are back before dark" },
      { time: "19:00", name: "Dinner and Commercial Road", note: "Warm food, homemade chocolate, then an early night", q: "Commercial Road, Ooty" },
      ],
    },
    todo: ["Ride the Nilgiri Mountain Railway to Coonoor", "Spend an hour in the Botanical Garden"],
    know: "We come up through Gudalur, not the steep Masinagudi road. Vehicles registered outside the Nilgiris have needed a free e-pass. We apply before the trip and keep it on our phones.",
    link: { href: "https://epass.tnega.org", label: "Apply for the e-pass" },
    span: 1.65,
  },
  {
    id: "adiyogi", name: "Adiyogi, Isha Yoga Center", native: "ஆதியோகி", lang: "ta", state: "Tamil Nadu", lat: 10.9722, lng: 76.7406,
    nights: 1, kind: "stop", rank: 4,
    line: "A 112-foot face below the Velliangiri hills",
    body: "We drop back to the plains through Kotagiri and Mettupalayam, then head west of Coimbatore. We arrive by late afternoon, so we see Adiyogi in daylight and stay on for the evening projection.",
    todo: ["Sit quietly in the Dhyanalinga", "Watch the light show on the statue", "Stay near Coimbatore for an easy start tomorrow"],
    know: "Isha lists the grounds as open 06:00 to 20:00 and the show at 19:00. It is cancelled when it rains.",
    link: { href: "https://isha.sadhguru.org/in/en/center/consecrated-spaces/112-feet-adiyogi/visitor-info", label: "Visitor information" },
    span: 1.8,
  },
  {
    id: "kodaikanal", name: "Kodaikanal", native: "கொடைக்கானல்", lang: "ta", state: "Tamil Nadu", lat: 10.2391, lng: 77.4977,
    nights: 2, kind: "stop", rank: 6,
    line: "Clouds come up to meet us",
    body: "From Palani the ghat road climbs to a lake town at 2,000 metres. Mornings are clear. By afternoon the mist often fills the valley and takes the view with it.",
    todo: ["Cycle the loop around the lake", "Be on Coaker's Walk early, before the mist", "Stop at Pillar Rocks and the pine forest"],
    know: "Kodaikanal has its own e-pass, separate from Ooty's. We finish the ghat climb before dark.",
    link: { href: "https://epass.tnega.org", label: "Apply for the e-pass" },
    span: 1.8,
  },
  {
    id: "munnar", name: "Munnar", native: "മൂന്നാർ", lang: "ml", state: "Keralam", lat: 10.0889, lng: 77.0595,
    nights: 2, kind: "stop", rank: 7,
    line: "Tea on every slope we can see",
    body: "The old forest road from Kodaikanal is closed, so we go down through Theni and Bodinayakanur, then up the bends at Bodimettu. We cross into Keralam near the top, and the tea begins.",
    todo: ["Look for Nilgiri tahr at Eravikulam National Park", "Visit the tea museum and taste the difference", "Watch sunrise from Top Station"],
    know: "Eravikulam closes for the tahr calving season, usually February and March.",
    span: 1.65,
  },
  {
    id: "athirappilly", name: "Athirappilly Falls", native: "അതിരപ്പിള്ളി", lang: "ml", state: "Keralam", lat: 10.2851, lng: 76.5698,
    nights: 0, kind: "stop", rank: 3,
    line: "The river drops 80 feet at once",
    body: "We leave Munnar after breakfast and come down out of the hills to the Chalakudy river. We see the falls from the top, then take the steep path to the bottom, where the spray soaks everyone.",
    todo: ["Walk down to the foot of the falls", "Continue to Vazhachal, a few minutes up the road", "Carry a towel and shoes that grip"],
    know: "Entry is usually 08:00 to 18:00, and tickets stop at about 17:00.",
    span: 1.65,
  },
  {
    id: "fort-kochi", name: "Fort Kochi", native: "ഫോർട്ട് കൊച്ചി", lang: "ml", state: "Keralam", lat: 9.9658, lng: 76.2421,
    nights: 1, kind: "stop", rank: 8,
    line: "We reach the sea",
    body: "Chinese fishing nets dip at the harbour mouth while ships pass behind them. The old quarter is small, so we park once and walk from the nets to the spice streets of Mattancherry.",
    todo: ["Watch the nets at sunset", "See St Francis Church, where Vasco da Gama was first buried", "Browse Jew Town and the Dutch Palace"],
    know: "The synagogue closes on Fridays and Saturdays, so we check which day we are there.",
    span: 1.65,
  },
  {
    id: "kumbalangi", name: "Kumbalangi", native: "കുമ്പളങ്ങി", lang: "ml", state: "Keralam", lat: 9.8761, lng: 76.2871,
    nights: 1, kind: "stop", rank: 2,
    line: "A fishing village with water on every side",
    body: "It is only 14 km from Fort Kochi, and far quieter. We stay with a family, go out in a country boat and eat what came in that morning. If we have seen Kumbalangi Nights, we will know the light.",
    todo: ["Take a canoe through the narrow canals", "Try cast-net fishing and crab catching", "Have karimeen for lunch"],
    know: "Homestays are few, so we book ahead and ask them to arrange the boat.",
    span: 1.35,
  },
  {
    houseboat: true,
    id: "alappuzha", name: "Alappuzha", native: "ആലപ്പുഴ", lang: "ml", state: "Keralam", lat: 9.4981, lng: 76.3388,
    nights: 1, kind: "stop", rank: 5,
    line: "We leave the car and sleep on the water",
    body: "We board a kettuvallam around noon and drift past paddy fields that sit below the level of the lake. Lunch, dinner and breakfast are cooked on board.",
    todo: ["Spend a night on a houseboat", "Take a small shikara into canals the big boats can't enter", "Walk Alappuzha beach before we board"],
    know: "Houseboats moor by evening. We confirm the route, meals and overnight parking before paying.",
    span: 1.65,
  },
  {
    id: "jatayu", name: "Jatayu Earth's Center", native: "ജടായുപ്പാറ", lang: "ml", state: "Keralam", lat: 8.861, lng: 76.8664,
    nights: 0, kind: "stop", rank: 2,
    line: "The bird that fought Ravana, 200 feet long",
    body: "An enormous sculpture of Jatayu lies on a rock hill at Chadayamangalam, where the story says he fell defending Sita. A cable car takes us up.",
    todo: ["Ride the cable car to the summit", "Walk around the sculpture", "Go in the morning, since the rock gets hot later"],
    know: "Usually open from about 10:00 to 17:00. We check tickets and maintenance closures first.",
    link: { href: "https://jatayuearthscenter.in", label: "Jatayu Earth's Center" },
    span: 1.65,
  },
  {
    id: "varkala", name: "Varkala Beach", native: "വർക്കല", lang: "ml", state: "Keralam", lat: 8.7356, lng: 76.7032,
    nights: 1, kind: "stop", rank: 4,
    line: "Red cliffs, then nothing but sea",
    body: "Cafés and guesthouses line the edge of a laterite cliff, with the beach at its foot. We get here by late afternoon and walk the cliff path as the sun goes down.",
    todo: ["Watch sunset from North Cliff", "Visit Janardanaswamy Temple", "Swim at Papanasam Beach when the flags allow"],
    know: "The cliff edge is unfenced in places. We carry a torch at night.",
    span: 1.5,
  },
  {
    id: "padmanabhaswamy", name: "Padmanabhaswamy Temple", native: "ശ്രീ പത്മനാഭസ്വാമി ക്ഷേത്രം", lang: "ml", state: "Keralam", lat: 8.4828, lng: 76.9436,
    nights: 0, kind: "stop", rank: 3,
    line: "Vishnu asleep, seen through three doors",
    body: "The reclining deity is so long that we see him in three parts, one doorway at a time. We leave Varkala early and come straight here, before the midday closing.",
    todo: ["Reach the east gate by about 09:00", "See the seven-storey gopuram reflected in the tank", "Visit the Kuthira Malika palace next door"],
    know: "Closed from noon to about 17:00. Morning darshan runs in short slots, commonly 06:30 to 07:00, 08:30 to 10:00 and 10:30 to 11:10. We confirm them the day before. Men wear a mundu with no shirt, women a saree or long skirt. Hindus only, and no phones inside.",
    span: 1.35,
  },
  {
    id: "kovalam", name: "Kovalam Beach", native: "കോവളം", lang: "ml", state: "Keralam", lat: 8.3838, lng: 76.9804,
    nights: 1, kind: "stop", rank: 5,
    line: "One easy afternoon",
    body: "Only 13 km from the temple. By now we have earned a slow day: a bay under a striped lighthouse, a plate of fish, and nowhere to be until morning.",
    todo: ["Climb the lighthouse for the view down the coast", "Eat by the water on Lighthouse Beach", "Walk over to Vizhinjam harbour"],
    know: "Currents are strong. We swim only where lifeguards are on duty.",
    span: 1.35,
  },
  {
    id: "kanyakumari", name: "Kanyakumari", native: "கன்னியாகுமரி", lang: "ta", state: "Tamil Nadu", lat: 8.0844, lng: 77.5495,
    nights: 1, kind: "stop", rank: 9,
    line: "This is where the land runs out",
    body: "The Bay of Bengal, the Arabian Sea and the Indian Ocean meet at the last town on the mainland. We arrive for sunset, sleep, and are at the shore again for sunrise.",
    todo: ["See the sun set and rise over the sea", "Take the ferry to the Vivekananda Rock Memorial", "Walk the glass bridge to the Thiruvalluvar statue"],
    know: "Ferries usually run from about 08:00 to 16:00 and stop in rough weather.",
    span: 1.95,
  },
  {
    id: "krishnagiri", name: "Krishnagiri", native: "கிருஷ்ணகிரி", lang: "ta", state: "Tamil Nadu", lat: 12.5186, lng: 78.2137,
    nights: 1, kind: "halt", rank: 1,
    line: "Halfway home",
    body: "Home is nearly 1,100 km from Kanyakumari, too far for one safe day. Krishnagiri splits it almost evenly, and it is highway for most of the way.",
    todo: ["Start straight after sunrise at the cape", "Break for lunch around Madurai", "Pick a hotel close to NH44"],
    know: "We can halt at Salem or Hosur instead. They work just as well.",
    span: 3.3,
  },
  {
    id: "home-again", name: "Wanaparthy", native: "వనపర్తి", lang: "te", state: "Telangana", lat: 16.3622, lng: 78.0665,
    nights: 0, kind: "home", line: "", body: "", todo: [], know: "", rank: 0,
    span: 3.9,
  },
];

export const MAPS_URL = "https://maps.app.goo.gl/HXiwY64ieDz4G8ud7";
