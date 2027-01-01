import { PLANS } from "./plans";

/** In the order they are shown. */
export const COURSES = ["Tiffin", "Main course", "Snacks", "Sweets", "Drinks", "To take home"] as const;
type Course = (typeof COURSES)[number];
type Diet = "Veg" | "Egg" | "Fish" | "Meat";

export type Dish = {
  course: Course;
  name: string;
  diet: Diet;
  about: string;
  /** A well-known place for it, and what we type into the map. */
  where?: { name: string; q: string };
  /** The ones to have if we only get one meal. */
  first?: true;
};

const dish = (course: Course, name: string, diet: Diet, about: string, where?: string, q?: string): Dish => ({ course, name, diet, about, ...(where && { where: { name: where, q: q! } }) });
const first = (...d: Parameters<typeof dish>): Dish => ({ ...dish(...d), first: true });

/**
 * What each place is known for, for the stops in Plan 1. Other stops simply have no food section yet.
 * `when` is how it fits Plan 1's timetable, so it is only shown there.
 * Looked up in January 2027. Shops move and close, so we name few of them.
 */
export const FOOD: Record<string, { when: string; dishes: Dish[] }> = {
  mysuru: {
    when: "We have breakfast, lunch and evening coffee here. We buy the Mysore pak last, so it stays fresh.",
    dishes: [
      first("Tiffin", "Mylari dosa", "Veg", "Small, very soft dosas with butter, coconut chutney and a little vegetable sagu. We each need two or three. The shop is often reported closed on Wednesdays, so we call before we go.", "Vinayaka Mylari, Nazarbad", "Original Vinayaka Mylari, Nazarbad, Mysuru"),
      dish("Tiffin", "Mysore masala dosa", "Veg", "Crisp, with red garlic chutney spread inside and potato in the middle. Most tiffin hotels make it."),
      dish("Tiffin", "Idli, vada and kesari bath", "Veg", "The usual Karnataka breakfast. Kesari bath is a soft, sweet rava dish, eaten beside the salty ones."),
      dish("Main course", "Mutton pulao", "Meat", "Short-grain rice cooked with mutton and green masala. It sells out, so we go for an early lunch.", "Hotel Hanumanthu", "Hotel Hanumanthu, Mandi Mohalla, Mysuru"),
      dish("Main course", "Bisi bele bath", "Veg", "Rice, dal and vegetables cooked together with a warm spice mix, with crisp boondi on top."),
      dish("Main course", "Ragi mudde with saaru", "Meat", "A soft ragi ball that we dip and swallow without chewing, with country chicken curry. There is also a veg one with greens."),
      dish("Snacks", "Mysore bonda", "Veg", "Round, airy fritters of urad dal with pepper and bits of coconut, eaten hot."),
      dish("Snacks", "Churumuri", "Veg", "Puffed rice tossed with onion, carrot, chilli and lime, sold from carts near the palace."),
      first("Sweets", "Mysore pak", "Veg", "Gram flour, sugar and a lot of ghee, first made in the palace kitchen. The soft kind melts, and the older kind is crumbly.", "Guru Sweet Mart, near Devaraja Market", "Guru Sweet Mart, Sayyaji Rao Road, Mysuru"),
      dish("Sweets", "Holige", "Veg", "A thin, soft flatbread filled with sweet dal or coconut, with ghee on top."),
      dish("Drinks", "Filter coffee", "Veg", "Strong, milky and poured from a height. We have one with every tiffin."),
      dish("To take home", "Nanjangud rasabale", "Veg", "A small, very sweet banana grown south of the city. It is not always there, so we ask at Devaraja Market."),
    ],
  },
  bandipur: {
    when: "We stop at Gundlupet for tea and snacks before the forest. There is nowhere to stop inside it.",
    dishes: [
      first("Snacks", "Maddur vada", "Veg", "A flat, crisp vada full of onion. It comes from Maddur, and keeps well for the drive."),
      dish("Main course", "Karnataka veg meals", "Veg", "Rice, ragi ball or chapati with saaru, palya and curd, in the highway hotels at Gundlupet. Only if we missed lunch."),
      dish("Snacks", "Mirchi bajji", "Veg", "Long chillies fried in gram flour, good with hot tea."),
      dish("Drinks", "Tender coconut", "Veg", "Sold from carts all along the road. We finish it there and do not carry food out in the forest."),
    ],
  },
  ooty: {
    when: "We have two dinners and one full day. We eat varkey with tea, and shop for chocolate on Commercial Road.",
    dishes: [
      first("Snacks", "Ooty varkey", "Veg", "A crisp, layered biscuit made only in these hills, and now with its own GI tag. It is best warm from a bakery, dipped in tea."),
      dish("Tiffin", "Hot pongal and vada", "Veg", "Soft rice and dal with pepper and ghee. It is what we want on a cold morning."),
      dish("Main course", "Badaga meal", "Veg", "Food of the people of these hills: ragi balls or millet rice, with curry made from local beans. Few hotels serve it, so we ask at our stay."),
      dish("Main course", "Parotta with pepper chicken", "Meat", "Flaky parotta with a hot, peppery gravy. It is easy to find in town at dinner."),
      dish("Snacks", "Chilli bajji and hot corn", "Veg", "From the stalls near the lake, the gardens and Pykara."),
      first("Sweets", "Homemade chocolate", "Veg", "Sold by weight, with nuts, raisins or plain and dark. We taste before we buy.", "King Star, Commercial Road", "King Star Confectionery, Commercial Road, Ooty"),
      dish("Drinks", "Nilgiri tea", "Veg", "Light and fragrant. We taste a few kinds at the tea factory."),
      dish("To take home", "Tea, varkey and carrots", "Veg", "We pack varkey in a hard box, because it breaks. Ooty carrots are sweet enough to eat raw in the car."),
    ],
  },
  adiyogi: {
    when: "Breakfast at or near Adiyogi, and lunch in Palani before the ghat road.",
    dishes: [
      first("Tiffin", "Ghee roast with sambar", "Veg", "A tall, crisp dosa cooked in ghee. Coimbatore's own chain, Sree Annapoorna, is known for it and for its sambar. We pick a branch on our way.", "Sree Annapoorna, Coimbatore", "Sree Annapoorna, Coimbatore"),
      dish("Tiffin", "Kambu dosa", "Veg", "A dosa made from pearl millet, common in this part of Tamil Nadu."),
      dish("Main course", "Arisi paruppu sadam", "Veg", "Rice and dal cooked in one pot with garlic and mild spices, and ghee on top. It is the home food of the Kongu region."),
      dish("Main course", "Pallipalayam chicken", "Meat", "Dry chicken with red chillies, small onions and slivers of coconut. We ask for it less hot."),
      dish("Snacks", "Vazhaipoo vadai", "Veg", "A crisp vada made from banana flower."),
      first("Sweets", "Palani panchamirtham", "Veg", "Bananas, jaggery, ghee, honey and cardamom mixed into a thick sweet. It is the offering at the Palani temple and has a GI tag.", "Temple stalls at the foot of the hill, Palani", "Palani Murugan Temple panchamirtham stall, Palani"),
      dish("Drinks", "Pollachi tender coconut", "Veg", "Pollachi is coconut country, and we drive right through it."),
    ],
  },
  kodaikanal: {
    when: "We have one dinner and one breakfast here. Most kitchens close early, so we eat by about 20:30.",
    dishes: [
      first("Sweets", "Homemade chocolate", "Veg", "Fudge, nut clusters and dark chocolate in small shops around the lake and Seven Roads. We compare it with Ooty's."),
      dish("Tiffin", "Butter dosa", "Veg", "Hot, with chutney, before we leave for Munnar."),
      dish("Tiffin", "Bread omelette", "Egg", "Made on the roadside near the viewpoints, with pepper and green chilli."),
      first("Main course", "Momos and thukpa", "Meat", "Tibetan families have lived here for decades. Thukpa is a noodle soup, and just right on a cold night. Both come in veg too.", "Tibetan Brothers", "Tibetan Brothers Restaurant, Kodaikanal"),
      dish("Main course", "Tamil meals on a leaf", "Veg", "Rice with sambar, rasam, poriyal, curd and appalam."),
      dish("Snacks", "Hot corn and sliced mango", "Veg", "With chilli and salt, by the boat house."),
      dish("Drinks", "Masala tea", "Veg", "With ginger and cardamom, at Coaker's Walk in the morning."),
      dish("To take home", "Kodai cheese", "Veg", "Made here in several kinds. It needs to stay cold, so we eat it on the road."),
      dish("To take home", "Hill garlic", "Veg", "Small, strong garlic from the Kodai hills, with its own GI tag."),
    ],
  },
  munnar: {
    when: "We have one dinner here, and pick up breakfast for the 06:30 start. Our first Keralam food is here.",
    dishes: [
      first("Main course", "Kerala parotta with beef or chicken roast", "Meat", "Soft, flaky parotta with a dark, dry roast full of pepper and coconut. In Keralam the usual one is beef, so we say which we want.", "Rapsy, Main Bazaar", "Rapsy Restaurant, Munnar"),
      dish("Tiffin", "Appam with stew", "Veg", "A lacy rice pancake with a soft middle, and a mild coconut milk stew. We ask for vegetable, chicken or mutton."),
      dish("Tiffin", "Puttu and kadala curry", "Veg", "Steamed tubes of rice flour and coconut, broken into black chickpea curry. We add a small banana."),
      dish("Main course", "Kappa and fish curry", "Fish", "Boiled tapioca with a red, sour fish curry."),
      dish("Snacks", "Pazham pori", "Veg", "Ripe banana fried in batter. Every tea stall has it in the evening."),
      dish("Drinks", "Cardamom tea", "Veg", "The tea and the cardamom both grow on these hills."),
      dish("To take home", "Tea, cardamom and pepper", "Veg", "We look for whole green pods and a packing date."),
    ],
  },
  alappuzha: {
    when: "This is our big Keralam lunch, at 13:15 after the boat. We order before we board, because the fish takes time.",
    dishes: [
      first("Main course", "Karimeen pollichathu", "Fish", "Pearl spot fish covered in masala, wrapped in banana leaf and roasted on a pan. It is the dish of the backwaters. We ask the price of each fish first."),
      dish("Main course", "Kuttanad duck roast", "Meat", "Duck cooked slowly with pepper and onions, eaten with appam."),
      dish("Main course", "Kerala meals", "Veg", "Fat red rice with sambar, avial, thoran, pickle and pappadam. We can add a fish fry."),
      dish("Main course", "Prawn roast", "Fish", "Backwater prawns with coconut slices and curry leaves."),
      dish("Tiffin", "Appam with egg roast", "Egg", "Boiled eggs in a thick onion masala, if we are early."),
      dish("Snacks", "Banana chips", "Veg", "Fried in coconut oil in front of us. We buy them warm."),
      dish("Sweets", "Ada pradhaman", "Veg", "A payasam of rice flakes, jaggery and coconut milk."),
      dish("Drinks", "Tender coconut", "Veg", "Sold from the bank and from small boats."),
    ],
  },
  padmanabhaswamy: {
    when: "We have dinner the evening we arrive and breakfast after darshan. We keep that first dinner light, because we queue at 05:45.",
    dishes: [
      first("Sweets", "Boli with paal payasam", "Veg", "A thin yellow flatbread filled with sweet dal, soaked in rice payasam. This pairing belongs to Trivandrum.", "Maha Boli, East Fort", "Maha Boli, East Fort, Thiruvananthapuram"),
      dish("Tiffin", "Puttu with payar and pappadam", "Veg", "Steamed rice puttu with green gram. We crush the pappadam into it."),
      dish("Tiffin", "Idiyappam with curry", "Veg", "Soft nests of rice noodles with vegetable, egg or kadala curry."),
      first("Main course", "Kethel's chicken", "Meat", "Small pieces of chicken fried with crushed chilli, served with soft chapatis and lime. The city is proud of this one.", "Kethel's Chicken, Palayam", "Kethel's Chicken, Palayam, Thiruvananthapuram"),
      dish("Main course", "Trivandrum sadya", "Veg", "A full meal on a banana leaf, with many small curries and two or three payasams. Usually lunch only, so we can have it only if we stay longer.", "Mothers Veg Plaza", "Mothers Veg Plaza, Thiruvananthapuram"),
      dish("Snacks", "Sukhiyan", "Veg", "Green gram and jaggery in a fried ball, from the tea shops."),
      dish("Drinks", "Sambharam", "Veg", "Thin buttermilk with ginger, green chilli and curry leaves."),
      dish("To take home", "Nendran banana chips", "Veg", "The shops in Chalai Market and East Fort fry them all day. We also try the jaggery-coated ones, sharkara varatti."),
    ],
  },
  kovalam: {
    when: "We are here at 08:45, so it is a late breakfast or tea by the sea. The fish grills start later in the day.",
    dishes: [
      first("Tiffin", "Appam or puttu facing the sea", "Veg", "Most beach cafés serve breakfast. We take a table in the shade, with egg or kadala curry."),
      dish("Main course", "Grilled catch of the day", "Fish", "Seer fish, prawns or squid, picked from the table outside. Only if we come for lunch or dinner. We agree on the weight and the price first."),
      dish("Main course", "Mussels", "Fish", "Called chippi here, and picked off the rocks nearby. They come fried or in coconut masala."),
      dish("Snacks", "Pazham pori and chai", "Veg", "Banana fritters with strong tea from the stalls behind the beach."),
      dish("Drinks", "Fresh lime soda", "Veg", "Sweet, salted or both."),
    ],
  },
  kanyakumari: {
    when: "We eat something quick before the ferry at 12:30, snack at sunset, and have dinner before or on the road to Madurai.",
    dishes: [
      first("Main course", "Nanjil fish curry and rice", "Fish", "Fish in ground coconut, chilli and tamarind, the way it is made around Nagercoil."),
      dish("Main course", "Veg meals", "Veg", "Rice with sambar, rasam and avial. Many hotels near the temple serve only veg.", "Hotel Saravana", "Hotel Saravana, Kanyakumari"),
      dish("Main course", "Kothu parotta", "Meat", "Parotta chopped on a hot pan with egg, chicken and gravy. We hear it before we see it. We can ask for a veg one."),
      dish("Snacks", "Rasa vadai", "Veg", "Dal vada soaked in hot rasam, a favourite in Nagercoil."),
      dish("Snacks", "Sundal at sunset", "Veg", "Chickpeas with coconut and raw mango, sold on the beach."),
      first("Sweets", "Munthiri kothu", "Veg", "Balls of green gram, jaggery and coconut in a thin fried shell. They are made in this district and keep for days."),
      dish("Drinks", "Lemon soda", "Veg", "Sharp, salty and good after the hot rock."),
      dish("To take home", "Nagercoil banana chips", "Veg", "Thin, and fried in coconut oil."),
      dish("To take home", "Palm jaggery", "Veg", "Dark and smoky, called karupatti. We buy whole blocks."),
    ],
  },
  madurai: {
    when: "We arrive at about 23:00, and most places in the old city shut by about midnight. If we want this food, someone has to go straight there, or we stay the morning.",
    dishes: [
      first("Drinks", "Jigarthanda", "Veg", "Cold milk, almond gum, syrup and ice cream in one glass. Madurai invented it.", "Famous Jigarthanda, East Marret Street", "Famous Jigarthanda, East Marret Street, Madurai"),
      dish("Tiffin", "Idli with four chutneys", "Veg", "Idlis so soft they barely hold together, on a banana leaf.", "Murugan Idli Shop", "Murugan Idli Shop, Madurai"),
      dish("Main course", "Kari dosai", "Meat", "A thick dosa with omelette and minced mutton in layers.", "Simmakkal Konar Mess", "Simmakkal Konar Mess, Madurai"),
      dish("Main course", "Bun parotta", "Meat", "Thick, round and soft inside, with mutton or chicken gravy poured over. Some stalls serve it late."),
      dish("Snacks", "Kola urundai", "Meat", "Small fried balls of minced mutton, crisp outside."),
      dish("Drinks", "Paruthi paal", "Veg", "Warm cotton-seed milk with jaggery and ginger, sold from carts late at night and early in the morning."),
      dish("Sweets", "Kalkandu sadam", "Veg", "Rice cooked with sugar candy, milk and ghee, from Madurai's Saurashtrian families."),
    ],
  },
};

for (const s of PLANS[0].stops) if (s.kind !== "home" && !FOOD[s.id]) throw new Error(`Add food for the stop "${s.id}" in src/data/food.ts`);
