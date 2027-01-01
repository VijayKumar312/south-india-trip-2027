import { SIGHTS } from "./places";

export type SightDetail = {
  about: string;
  /** What we do there. */
  todo: string[];
  know: string;
  /** How long we give it. */
  time: string;
  /** Left out where we could not confirm them. Sources often differ, so these are never promises. */
  hours?: string;
  /** Days it is usually closed, counted from Sunday as 0. */
  closed?: number[];
  /** Which of the stop's photos show this very place. */
  photos?: number[];
};

/** One entry for each place in SIGHTS, by its id. Hours were looked up in January 2027. */
export const DETAILS: Record<string, SightDetail> = {
  "chamundeshwari-temple": {
    about: "The goddess Chamundeshwari watches over Mysuru from the top of Chamundi Hill. The temple has a tall carved gopuram, and the road up opens out over the whole city.",
    todo: ["See the painted Mahishasura statue near the temple", "Stop at the great stone Nandi on the way down", "Look for the palace from the viewpoint"],
    time: "About an hour and a half", hours: "Usually closed from 14:00 to 15:30",
    know: "We go early, before the queue builds. We leave our shoes at the counter.",
  },
  "mysore-palace": {
    about: "This was the seat of the Wadiyar kings. The old wooden palace burned down in 1897, and this one was finished in 1912, with stained glass, carved doors and a painted durbar hall.",
    todo: ["Walk through the durbar hall and the peacock-glass wedding hall", "See the front from the far end of the courtyard", "Visit the small temples inside the walls"],
    time: "About two hours", hours: "Usually 10:00 to 17:30", photos: [0, 1],
    know: "We take off our shoes before going in, so socks help. We carry small change for the shoe counter.",
  },
  "brindavan-gardens": {
    about: "Terraced gardens with channels and fountains, laid out below the Krishna Raja Sagara dam on the Kaveri.",
    todo: ["Walk down the terraces beside the water", "See the dam wall from below"],
    time: "About an hour, plus 45 minutes of driving each way", hours: "Open through the day. The musical fountain starts at about 18:30",
    know: "We miss the fountain, because we have to be on the Bandipur road by then. If we are tired, this is the first thing we drop.",
  },
  "devaraja-market": {
    about: "A market more than a hundred years old in the middle of Mysuru, with long rows of flowers, fruit, spices and bright heaps of kumkum.",
    todo: ["Buy Mysore jasmine and sandalwood", "See the flower sellers stringing garlands", "Pick up bananas for the drive"],
    time: "30 to 45 minutes",
    know: "It is busy and narrow, so we keep our phones and wallets close. We agree on a price before buying.",
  },
  "lovedale-tea-estates": {
    about: "Tea covers the slopes on both sides of the Lovedale road, just outside Ooty. At first light there is often mist between the rows.",
    todo: ["Stop where there is room to park off the road", "Take our photos before the traffic starts"],
    time: "About an hour",
    know: "It is very cold at 06:00 in January. These are working estates, so we stay on the road or ask before stepping in.",
  },
  "doddabetta-peak": {
    about: "At 2,637 metres this is the highest point in the Nilgiris. On a clear morning we can see ridge after ridge, and the plains beyond.",
    todo: ["Walk to the edge of the viewpoint", "Try the telescope house if the sky is clear"],
    time: "About an hour", hours: "Most listings say 07:00 to 18:00",
    know: "Cloud usually comes in later in the day. There is a small entry fee, and it is windy at the top.",
  },
  "tea-factory-and-chocolate-factory": {
    about: "We follow the leaf from fresh to dried and sorted, then taste the tea. The chocolate is made and sold in the same place.",
    todo: ["Watch the leaf being rolled and dried", "Taste before we buy", "Buy tea and chocolate to take home"],
    time: "About an hour and a half",
    know: "We get there at opening, because tour buses fill it by late morning.",
  },
  "ooty-pine-forest": {
    about: "A slope of tall pines planted in straight rows beside the road towards Pykara. It is quiet under the trees, and the light comes through in stripes.",
    todo: ["Walk down between the trees", "Take our group photo here"],
    time: "30 to 45 minutes",
    know: "The needles are slippery on the slope, so we wear shoes with grip.",
  },
  "wenlock-downs": {
    about: "Open grassland that rolls away on both sides of the Pykara road. Many film songs were shot here.",
    todo: ["Walk up the nearest rise for the view", "Take photos without any buildings in them"],
    time: "About 45 minutes",
    know: "There is little shade and a lot of wind. We take our rubbish back with us.",
  },
  "pykara-waterfalls": {
    about: "The Pykara river comes down over broad rocks in steps. A short path leads from the road to the viewing point.",
    todo: ["Walk down to the falls", "Sit on the rocks where it is allowed"],
    time: "About an hour",
    know: "The river is lower in January than after the rains. The wet rock is slippery, and we do not go into the water.",
  },
  "pykara-lake": {
    about: "A long, still reservoir with forest down to the water. It is quieter than the lake in Ooty town.",
    todo: ["Take a speedboat or motor boat", "Have hot tea at the boat house"],
    time: "About an hour and a half", hours: "Boats usually run until 17:00 or 17:30",
    know: "We buy tickets as soon as we arrive, since the last ride depends on the day and the weather.",
  },
  "commercial-road": {
    about: "Ooty's main shopping street. This is where we look for homemade chocolate, tea, woollens and varkey, the flaky local biscuit.",
    todo: ["Compare chocolate at two or three shops", "Try fresh varkey with tea", "Have a hot dinner"],
    time: "An hour or two",
    know: "Parking is hard in the evening. We leave the car at our stay if we can walk.",
  },
  "nilgiri-mountain-railway": {
    about: "The blue toy train has climbed these hills for more than a century and is a UNESCO World Heritage railway. Between Ooty and Coonoor it runs past tea, tunnels and bridges.",
    todo: ["Ride from Ooty to Coonoor", "Sit on the valley side if we can", "Have one of us drive down and meet the train"],
    time: "About an hour each way, plus waiting", photos: [0, 1],
    know: "There are only a few trains a day, and seats go early. Our Ooty day is already full, so we would have to give up Pykara for it.",
  },
  "botanical-garden": {
    about: "Lawns, old trees and glasshouses on the slopes below Doddabetta, first laid out in 1848. There is also a fossil tree trunk said to be 20 million years old.",
    todo: ["Walk up through the lawns", "See the fossil tree and the glasshouse", "Look at the Toda houses at the top"],
    time: "An hour to an hour and a half",
    know: "It is all uphill from the gate. Weekends and holidays are crowded.",
  },
  "dhyanalinga": {
    about: "A large brick dome with the Dhyanalinga at its centre. There is no ritual here. People come in, sit and keep silent.",
    todo: ["Sit quietly for 15 minutes", "Walk through the grounds afterwards"],
    time: "About 45 minutes", hours: "Isha lists 06:00 to 20:00",
    know: "We hand in our phones and bags before going in. We wear clothes that cover our shoulders and knees.",
  },
  "coakers-walk": {
    about: "A paved path of about a kilometre along the edge of a steep slope. On a clear morning the whole valley is below us.",
    todo: ["Walk the full length and back", "Look for our shadows on the mist below"],
    time: "30 to 45 minutes", hours: "Most listings say 07:00 to 19:00",
    know: "Our plan has us here at 06:30, so the gate may still be shut. We ask at our stay the night before.",
  },
  "pillar-rocks": {
    about: "Three granite columns stand side by side, about 120 metres high, with the valley falling away in front of them.",
    todo: ["See them from the viewing garden", "Wait a few minutes if the mist is moving"],
    time: "About 45 minutes", hours: "Tamil Nadu Tourism lists 09:00 to 16:00",
    know: "Our plan has us here at 08:00, before the listed opening. We check the evening before, and have breakfast first if we need to.",
  },
  "kodaikanal-pine-forest": {
    about: "Pines planted more than a century ago on a slope by the Pillar Rocks road. The trunks rise straight up, and the ground is soft with needles.",
    todo: ["Walk in far enough to lose the road noise"],
    time: "About 30 minutes", hours: "Listings differ. Some say it opens at 10:00",
    know: "We already have a pine forest in Ooty, so this is the easy one to skip.",
  },
  "kodaikanal-lake": {
    about: "A star-shaped lake in the middle of town, made in the 1860s. A road of about 5 km goes all the way around it.",
    todo: ["Cycle the loop", "Take a pedal boat or a row boat", "Eat hot corn by the boat house"],
    time: "One to two hours", photos: [0],
    know: "Cycles are for hire near the boat house. We check the brakes before paying.",
  },
  "munnar-tea-gardens": {
    about: "The hills around Munnar are covered in tea, clipped so evenly that the slopes look combed. The best views are from the road itself.",
    todo: ["Stop at a viewpoint with space to park", "Watch the pickers at work, and ask before taking photos"],
    time: "As long as the light lasts", photos: [0, 1],
    know: "The bends are tight and buses are wide, so we only stop where the car is fully off the road.",
  },
  "mattupetty-dam": {
    about: "A dam and a long lake between tea and forest, on the road to Top Station, 10 to 13 km from Munnar. Wild elephants sometimes come to the far bank.",
    todo: ["Walk along the dam", "Take a boat if the queue is short", "Look for elephants across the water"],
    time: "About an hour", hours: "Boats usually run from about 09:00 to 17:00 or 17:30",
    know: "The road past the dam gets slow on weekends, so we go early or not at all.",
  },
  "eravikulam-national-park": {
    about: "High grassland below Anamudi, the tallest peak in South India. It is home to the Nilgiri tahr, a stocky mountain goat that is often calm near people.",
    todo: ["Take the park bus up to Rajamalai", "Walk the paved path and look for tahr"],
    time: "About three hours with the bus", hours: "The park lists entry from 08:00 to 14:00",
    know: "We book tickets online, because few are left at the gate. The park shuts for the calving season, usually February and March.",
  },
  "tea-museum": {
    about: "A small museum in an old estate, with early machines, photographs and a short film on how Munnar became tea country.",
    todo: ["See the tea being processed", "Taste a few kinds side by side", "Buy tea at the counter"],
    time: "About an hour and a half", hours: "Listings start at 09:00 or 10:00 and end between 16:00 and 18:00", closed: [1],
    know: "We confirm the hours on the phone, since every listing says something different.",
  },
  "top-station": {
    about: "A viewpoint about 32 km from Munnar, right on the Tamil Nadu border. It was once the top of a ropeway that carried tea down to the plains.",
    todo: ["Be there for sunrise over the Theni valley", "Look for cloud lying below us"],
    time: "Half a day with the drive",
    know: "For sunrise we would have to leave Munnar at about 04:30. It needs an extra night to be worth it.",
  },
  "vazhachal-falls": {
    about: "Around 5 km up the road from Athirappilly, the same river slides over a long slope of rock under tall forest. It is wide and gentle where Athirappilly is steep.",
    todo: ["Sit by the river in the shade", "Look for hornbills in the trees"],
    time: "About 45 minutes", hours: "Usually 08:00 to about 17:00",
    know: "The Athirappilly ticket usually covers this too, so we keep it. We do not swim, because the current is strong.",
  },
  "chinese-fishing-nets": {
    about: "Huge nets hang from wooden frames along the harbour mouth. Each is lowered and lifted by a few people, with stones as weights.",
    todo: ["Watch them being lifted at sunset", "Look at the day's catch on the stalls beside them"],
    time: "About an hour", photos: [0, 1],
    know: "If the fishermen invite us to help pull, they will expect a tip.",
  },
  "st-francis-church": {
    about: "One of the oldest European churches in India. Vasco da Gama was buried here in 1524, before his remains were taken to Portugal.",
    todo: ["Find his gravestone, set in the floor", "See the old cloth fans hanging from the ceiling"],
    time: "About 30 minutes",
    know: "It is still a working church, so we go in quietly and stay away during services.",
  },
  "jew-town": {
    about: "A narrow street of antique shops and spice stores in Mattancherry. At the end is the Paradesi Synagogue of 1568, with its hand-painted tile floor.",
    todo: ["Visit the synagogue", "Smell and buy spices", "Look through the antique shops"],
    time: "An hour and a half", hours: "The synagogue usually opens 10:00 to 12:00 and 15:00 to 17:00", closed: [5, 6],
    know: "The street stays open when the synagogue is closed. It also closes on Jewish holidays.",
  },
  "dutch-palace": {
    about: "The Portuguese built it for the Raja of Kochi in the 1550s, and the Dutch repaired it later. The bedrooms are covered in murals of the Ramayana.",
    todo: ["Take our time with the Ramayana murals", "See the royal robes and palanquins"],
    time: "About an hour", hours: "Usually 10:00 to about 16:45", closed: [5],
    know: "It stands next to the synagogue, so we see both together.",
  },
  "kumbalangi-canals-by-canoe": {
    about: "A country boat takes us through channels too narrow for anything else, past fish farms, mangroves and back gardens.",
    todo: ["Go in the early morning or just before sunset", "See how coir rope is made", "Ask to try a cast net"],
    time: "About two hours", photos: [1],
    know: "We book through our homestay. We ask for life jackets.",
  },
  "alappuzha-backwaters": {
    about: "A web of lakes, rivers and canals where boats do the work of roads. A shikara is small enough for the side canals, where people wash, cook and fish by the water.",
    todo: ["Ask for the narrow canals, not just the open lake", "Stop for tender coconut or tea on the bank"],
    time: "An hour and a half to two hours", photos: [0, 1],
    know: "We agree on the route, time and price for the whole boat first, and ask for life jackets.",
  },
  "alappuzha-beach": {
    about: "A long, wide beach with the remains of a pier more than 150 years old running out into the sea.",
    todo: ["Walk out to the old pier", "Have a snack from the stalls"],
    time: "About an hour",
    know: "The sea is rough here, so we only get our feet wet.",
  },
  "north-cliff": {
    about: "A path along the top of a red cliff, with cafés on one side and the sea far below on the other.",
    todo: ["Find a table facing west before sunset", "Take the steps down to the beach"],
    time: "An evening", photos: [0, 1],
    know: "The edge has no fence in places. We stay well back, above all after dark.",
  },
  "janardanaswamy-temple": {
    about: "An old Vishnu temple on a rise close to the sea, reached by a long flight of steps, with a great banyan tree in its grounds.",
    todo: ["Climb the steps for darshan", "See the old ship's bell"],
    time: "About an hour", hours: "Usually 04:00 to 12:00 and 17:00 to 20:00",
    know: "The inner shrine is for Hindus only. We dress as we do for the other Kerala temples.",
  },
  "papanasam-beach": {
    about: "The name means the washing away of sins. Families come here to bathe and to pray for those who have died.",
    todo: ["Swim when the flags allow", "Look for the springs that run out of the cliff"],
    time: "An hour or two",
    know: "We give the families at their prayers some space, and do not photograph them.",
  },
  "kuthira-malika-palace": {
    about: "The palace of horses, named after the carved wooden horses under its eaves. Swathi Thirunal, the king who composed music, had it built in the 1840s beside the temple.",
    todo: ["Count the horses from the courtyard", "See the crystal and ivory thrones"],
    time: "About an hour", hours: "Usually about 08:30 to 12:30, and again from about 15:30", closed: [1],
    know: "It is right next to the temple. We call ahead, because listings differ on the hours.",
  },
  "lighthouse-beach": {
    about: "The main bay at Kovalam, a curve of sand that ends below a red and white lighthouse.",
    todo: ["Walk from one end of the bay to the other", "Have breakfast or tea facing the sea"],
    time: "About an hour", photos: [0],
    know: "Currents are strong. We swim only between the flags, with lifeguards on duty.",
  },
  "kovalam-lighthouse": {
    about: "The red and white lighthouse on the rocks at the south end of the bay. From the top we can see the whole coast.",
    todo: ["Climb to the gallery", "Look for Vizhinjam harbour to the south"],
    time: "About 45 minutes", hours: "Listings differ. One gives 10:00 to 12:45 and 14:00 to 17:45", closed: [1], photos: [1],
    know: "We do not all have to go up. The stairs are steep near the top.",
  },
  "vizhinjam-harbour": {
    about: "A working fishing harbour just south of Kovalam, full of painted boats. India's new deep-water port is beside it.",
    todo: ["Watch the boats come in", "See the small rock-cut cave temple nearby"],
    time: "About an hour",
    know: "It smells of fish and is at its best early in the morning.",
  },
  "vivekananda-rock-memorial": {
    about: "Swami Vivekananda meditated on this rock in December 1892, before he travelled to Chicago. The memorial opened in 1970 and is reached by a short ferry ride.",
    todo: ["Sit in the meditation hall", "See all three seas from the rock", "Cross the glass bridge to the statue"],
    time: "About two and a half hours with the ferry", hours: "Ferries usually run from about 08:00 to 16:00", photos: [0, 1],
    know: "We take off our shoes on the rock, and it gets hot. Ferries stop in rough weather. We look for online tickets first.",
  },
  "thiruvalluvar-statue": {
    about: "A stone statue of the Tamil poet Thiruvalluvar. It is 133 feet tall, one foot for each chapter of the Tirukkural.",
    todo: ["Walk over from the rock on the glass bridge", "Look up from the foot of the statue"],
    time: "Included in our time at the rock", hours: "The same ferries, from about 08:00 to 16:00", photos: [1],
    know: "The glass bridge opened at the end of 2024. It closes in strong wind.",
  },
  "bhagavathy-amman-temple": {
    about: "The temple of Devi Kanya Kumari, the goddess who gave the town its name. Her nose ring is said to shine so brightly that ships once steered by it.",
    todo: ["Join the queue as soon as it opens", "Walk to the shore where the three seas meet"],
    time: "About an hour", hours: "Mornings until between 11:00 and 12:30, then from 16:00 to about 20:00",
    know: "Men take off their shirts inside. No phones or cameras.",
  },
  "sunset-point": {
    about: "The open shore west of town. In January the sun goes down over the sea, with the coast running north beside it.",
    todo: ["Arrive half an hour early for a good spot", "Stay for the colours after the sun has gone"],
    time: "About an hour", hours: "The sun sets at about 18:15",
    know: "We park facing out, so we can leave easily. Everyone goes at the same moment.",
  },
  "sunrise-view-point": {
    about: "The eastern shore, where the sun comes up beside the rock memorial and the statue.",
    todo: ["Find a place on the steps before the crowd", "Have hot tea from the stalls"],
    time: "About an hour", hours: "The sun rises at about 06:40",
    know: "Rooms facing east can see it too, so we ask for one if we stay the night.",
  },
  "gandhi-memorial": {
    about: "Gandhi's ashes were kept here in 1948 before some were given to the sea. The roof is built so that on 2 October sunlight falls on the spot where the urn stood.",
    todo: ["Find the spot where the urn stood", "Climb up for the view over the sea"],
    time: "About 30 minutes", hours: "Usually 07:00 to 19:00",
    know: "It is a short walk from the Bhagavathy Amman Temple, so we can fit it in between.",
  },
  "meenakshi-temple": {
    about: "One of the great temples of the south, with towers covered in painted figures around the shrines of Meenakshi and Sundareswarar.",
    todo: ["Walk around the golden lotus tank", "See the thousand-pillar hall", "Look up at the south tower, the tallest"],
    time: "Two to three hours", hours: "Usually 05:00 to 12:30 and 16:00 to 21:30",
    know: "No phones inside, and we hand them in at the gate. Going here means we leave for home hours later, so we would need another day.",
  },
};

for (const s of SIGHTS) if (!DETAILS[s.id]) throw new Error(`Add details for "${s.id}" in src/data/sights.ts`);
