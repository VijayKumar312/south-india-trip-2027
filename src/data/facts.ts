import { SIGHTS } from "./places";
import { PLANS } from "./plans";

export type Fact = {
  label: string;
  text: string;
  link?: { href: string; label: string };
  /** Something we do before the trip, so it is marked on the page. */
  ahead?: true;
};

const fact = (label: string, text: string, href?: string, name?: string): Fact => ({ label, text, ...(href && { link: { href, label: name! } }) });
const ahead = (label: string, text: string, href?: string, name?: string): Fact => ({ ...fact(label, text, href, name), ahead: true });

const EPASS = "https://epass.tnega.org";
const KODAI = "https://kodaikanalwildlifesanctuary.com/";
const FERRY = "https://psckfs.tn.gov.in";
const PALACE = "https://mysorepalace.karnataka.gov.in/book-tickets.php";

/**
 * What we need to know at each stop and place: gates, tickets, permits, parking, clothes and phones.
 * Hours, prices and permits were looked up on 1 January 2027. Parking and packing tips are general advice. Where sources disagree we say "about" or "usually", and where we found nothing we leave it out.
 * Opening hours of the places themselves are in sights.ts.
 */
export const STOP_FACTS: Record<string, Fact[]> = {
  mysuru: [
    ahead("Palace tickets", "Sold online and at the gate. About ₹100 each, and ₹50 for ages 10 to 18.", PALACE, "Mysore Palace tickets"),
    fact("Opening hours", "The temple opens at about 07:30 and the palace at 10:00, so we go to the temple first."),
    fact("Palace lights", "Lit up on Sundays and public holidays, from about 19:00 to 20:00."),
    fact("Chamundi Hill by car", "There is a plan to stop private cars going up and run buses from the foot of the hill. We could not confirm that it has started, so we ask that morning."),
    fact("Parking", "We use the paid car parks at the palace and on the hill, and leave nothing in sight on the seats."),
    fact("When to leave", "By 16:00, to be in the Bandipur forest before dark and at the gate long before 21:00."),
  ],
  bandipur: [
    fact("Road hours", "06:00 to 21:00, every day. The gates are shut to cars from 21:00 to 06:00."),
    fact("When we enter", "We aim to be at the Karnataka check post, Melukamanahalli, before 18:00. That leaves light for the animals and time to spare if we are late."),
    fact("If we miss it", "Nobody is let through. We sleep in Gundlupet and enter at 06:00."),
    fact("Our road", "NH181 through Theppakadu and Gudalur. We do not turn off for Masinagudi: that ghat lets in only about 200 tourist cars a day, usually gone by 11:00."),
    fact("Inside the forest", "No stopping, getting out, feeding animals or honking. Fines are reported from ₹1,000. The limit is usually 30 km/h, and we follow the signs."),
    fact("If elephants cross", "We stop well back, keep the engine running, stay quiet and let them go."),
    fact("At the check posts", "We keep the e-pass, the car papers, a licence and some cash ready. Tamil Nadu also checks for banned plastic here."),
    fact("Fuel and toilets", "We do both in Gundlupet, before the forest. Phone signal comes and goes after that, so we download the map first."),
    fact("Safari", "Not in our plan. It usually runs from about 06:30 to 09:00 and 15:30 to 18:00, and is booked on the reserve's site. Reported prices start at about ₹1,000 each by bus.", "https://bandipurtr.in", "Bandipur Tiger Reserve"),
  ],
  ooty: [
    ahead("E-pass", "Needed for our car, and free. We apply with the car's exact number and keep the QR code on two phones. Anyone asking for money is not the official site.", EPASS, "Apply for the Ooty e-pass"),
    fact("Green tax", "Paid at the check post, in cash. Reports differ, from ₹20 to ₹100 for a car."),
    ahead("Plastic ban", "No plastic bags, cups or plates, and no 1 or 2 litre water bottles. Cars are checked and fined. We carry steel bottles and fill them at the water ATMs.", "https://nilgiris.nic.in/plastic-free-nilgiris/", "The Nilgiris plastic ban"),
    fact("The road up", "Through Gudalur and Naduvattam. We use low gear on the bends and keep the headlights on."),
    fact("The road down", "Through Kotagiri to Mettupalayam. We go down in the same gear we would use to climb, to spare the brakes."),
    fact("Weather", "January nights can fall close to 0°C, and the mornings can have frost. We need jackets, caps and socks."),
    fact("Order of the day", "Doddabetta and the tea factory are in town. The pine forest, the downs and Pykara are all on the Gudalur road."),
    fact("Parking", "Hard to find in the centre. We choose a stay with its own parking."),
  ],
  adiyogi: [
    fact("Entry", "Free."),
    fact("Hours", "The grounds are open 06:00 to 20:00. The light show is at 19:00, and is called off in rain.", "https://isha.sadhguru.org/in/en/center/consecrated-spaces/112-feet-adiyogi/visitor-info", "Visitor information"),
    fact("Clothes", "Shoulders and knees covered."),
    fact("Phones", "Allowed around the statue. We hand them in, with our bags, before the Dhyanalinga."),
    fact("Linga Bhairavi", "This temple is closed from about 13:20 to 16:20."),
    fact("Parking", "A large car park, then a walk to the statue."),
    fact("The road", "About 30 km west of Coimbatore. We return the same way before turning south for Pollachi."),
  ],
  kodaikanal: [
    ahead("E-pass", "Separate from Ooty's, and also free. We need both.", EPASS, "Apply for the Kodaikanal e-pass"),
    ahead("Forest ticket", "Pillar Rocks, Guna Caves, Pine Forest and Moir Point are sold online now. It was about ₹30 each and ₹50 for the car. Signal is poor at the gates, so we buy it before we go up.", KODAI, "Forest department tickets"),
    fact("Plastic", "No plastic bags or bottles in the forest areas. The steel bottles do for both hills."),
    fact("The road up", "From Palani, about 65 km of ghat road. We start the climb by 14:00, to finish in daylight."),
    fact("The road to Munnar", "Down to Theni, then up through Bodinayakanur and Bodimettu. We fill the tank in Theni and finish before dark, because elephants use that road."),
    fact("Weather", "Cold at night, about 8 to 10°C. Mist can hide every view by late morning."),
    fact("Parking", "Roadside near the viewpoints. It fills quickly on weekends."),
  ],
  munnar: [
    fact("The road in", "Through Bodimettu and the Gap Road. It has had landslides, so we ask at Bodinayakanur if it is open, and drive it in daylight."),
    fact("The road out", "The highway to Adimali was shut by a landslide at the end of October 2026, with cars sent through Anachal. We check the evening before, and allow an extra hour."),
    ahead("Eravikulam tickets", "Only if we add the park. We book online, and cars are let in until about 14:00. It shuts on 1 February for the calving season.", "https://www.eravikulamnationalpark.in", "Eravikulam National Park tickets"),
    fact("Weather", "About 5 to 10°C in the early morning. We keep the jackets out."),
    fact("Fuel", "We fill up in town before leaving."),
    fact("Parking", "We stop only where there is room off the road. Stays in town often have few spaces, so we ask first."),
  ],
  athirappilly: [
    fact("Hours", "08:00 to 18:00. Tickets stop at about 17:00."),
    fact("Tickets", "About ₹50 for adults and ₹10 for children. Parking is separate. We keep the ticket, because it usually covers Vazhachal too."),
    fact("The walk", "A stone path goes down to the foot of the falls. It is steep coming back, and slippery when wet."),
    fact("Water", "No swimming near the falls. The current is strong and people have drowned here."),
    fact("The road", "We do not go on past Vazhachal into the forest, where elephants are common and there are check posts."),
    fact("Monkeys", "They take food and bags, so we leave snacks in the car."),
  ],
  "fort-kochi": [
    fact("Closed days", "The Dutch Palace is closed on Fridays. The synagogue is closed on Fridays and Saturdays."),
    fact("Parking", "We leave the car near the beach and walk. Mattancherry is 2 km away, and an auto is easier than parking there."),
    fact("Ferry", "The boat to Ernakulam costs only a few rupees and misses the traffic."),
    fact("Clothes", "Shoulders and knees covered in the church and the synagogue."),
    fact("Autos", "Some drivers offer a cheap tour and then stop at shops. We fix the price and the places first."),
  ],
  kumbalangi: [
    ahead("Stay", "Homestays are few, so we book one and ask about meals and parking."),
    ahead("Canoe", "We book through the homestay and agree on a price for the whole boat."),
    fact("Best time", "Early morning, or the last two hours before sunset."),
    fact("The road", "Narrow village lanes. We ask the homestay for its exact location on the map."),
    fact("Bring", "Mosquito repellent, and cash for the village stalls."),
  ],
  alappuzha: [
    ahead("Shikara", "We book ahead for an hour and a half. Small boats are about ₹400 to ₹1,000 an hour for the whole boat, and more on holidays.", "https://alappuzha.nic.in/en/tourist-packages/", "Alappuzha district boat prices"),
    fact("Before we pay", "We agree on the time, the route through the narrow canals, and the price for all of us."),
    fact("Houseboat", "Boarding is usually at about 12:00 and leaving at about 09:00. Boats tie up before dark, so we do not travel at night."),
    fact("Life jackets", "We ask for six before we set off."),
    fact("Parking", "Paid parking near the Finishing Point and the jetties. We ask the boat owner where to leave the car."),
    fact("The road", "The coast highway has long roadworks, so we trust the live map and not the distance."),
  ],
  jatayu: [
    fact("Hours", "Usually about 10:00 to 17:00."),
    fact("Tickets", "The center says they are sold only at its counter, not online. Listings say about ₹400 to ₹555 each, with the cable car.", "https://jatayuearthscenter.in/working-status/", "Jatayu's ticket notice"),
    ahead("Call first", "We ask if the cable car is running that day: +91 97784 14178."),
    fact("Going up", "By cable car, or on foot up the long walkway. We go in the morning, because the rock is hot by noon."),
    fact("Bring", "Hats, water and shoes with grip."),
  ],
  varkala: [
    fact("Parking", "Cars cannot drive along the cliff. We park near the helipad and walk, so we ask our stay how close we can get."),
    fact("Swimming", "Only between the flags, with lifeguards on duty. The currents are strong."),
    fact("The cliff", "No fence in places. We carry a torch at night."),
    fact("Temple", "Janardanaswamy is shut from about 12:00 to 17:00."),
    fact("Papanasam", "Families pray here for their dead. We keep our distance and take no photos of them."),
  ],
  padmanabhaswamy: [
    fact("Darshan times", "Short slots: 03:30 to 04:45, 06:30 to 07:00, 08:30 to 10:00, sometimes 10:30 to 11:10, and 11:45 to 12:00. In the evening, 17:00 to 18:15 and 18:45 to 19:20."),
    ahead("Check the day before", "The slots change on festival days, so we call the temple or ask our hotel."),
    fact("When to come", "At least 45 minutes before the slot. The queue is long on weekends and holidays."),
    fact("Tickets", "General darshan is free. A special darshan is about ₹150, or ₹180 with prasadam, and is a shorter queue. We buy it at the temple."),
    fact("Who can enter", "Hindus only."),
    fact("Men wear", "A mundu, with no shirt. They can be rented or bought beside the temple."),
    fact("Women wear", "A saree, or a long skirt with a blouse. Jeans and leggings are not allowed on their own, but a mundu can be tied over them."),
    fact("Phones and bags", "Not allowed inside, and neither are cameras or smart watches. We leave them at the hotel, or at the paid counter."),
    fact("Parking", "None at the gate. We use the paid car parks around East Fort and walk."),
  ],
  kovalam: [
    fact("Swimming", "Only between the flags, with lifeguards on duty. The currents are strong."),
    fact("Lighthouse", "Usually 10:00 to 12:45 and 14:00 to 17:45, about ₹10 to ₹20. It may be closed on Mondays. In the early morning we see it only from below."),
    fact("Parking", "Paid parking above Lighthouse Beach, then a short walk down."),
    fact("Changing", "We bring towels and dry clothes, because the next drive is over two hours."),
  ],
  kanyakumari: [
    ahead("Ferry tickets", "We book now, because slots sell out. About ₹100 each, or ₹300 for the special queue. Online slots run every 30 minutes from 08:00 until about 15:00.", FERRY, "Official ferry tickets"),
    fact("For the ferry", "We carry the ID we booked with, and get there 30 minutes early. Booking shuts 30 minutes before the slot."),
    fact("On the rock", "Entry to the memorial is separate, about ₹20 to ₹50. We carry cash."),
    fact("Glass bridge", "It joins the rock to the statue. Listings disagree on whether it costs extra."),
    fact("If the sea is rough", "The ferries stop, sometimes without notice. Then we see the rock from the shore and give the time to the temple."),
    fact("Temple", "Bhagavathy Amman is open in the morning and again from 16:00 to about 20:00. Men go in without shirts. No phones."),
    fact("Sun", "It rises at about 06:40 and sets at about 18:15."),
    fact("Parking", "Paid parking near the beach and the ferry. It fills before sunset."),
  ],
  madurai: [
    ahead("Hotel", "On the ring road by NH44, with parking. We tell them we arrive at about 23:00."),
    fact("Before we sleep", "We fill the tank and check the tyres, so we can leave at 06:00."),
    fact("Meenakshi Temple", "Only if we stay longer. Usually 05:00 to 12:30 and 16:00 to 21:30, with no phones and no shorts."),
  ],
  salem: [
    ahead("Hotel", "Close to NH44, with parking. We tell them we arrive at about 20:00 or later."),
    fact("Before we sleep", "We fill the tank, so we can leave by 06:00."),
    fact("The road", "NH44 all the way, with toll gates. We check the FASTag balance."),
  ],
  krishnagiri: [
    ahead("Hotel", "Close to NH44, with parking."),
    fact("Before we sleep", "We fill the tank, so we can leave early."),
    fact("The road", "We pass Bengaluru before the morning traffic, on the ring road. We check the FASTag balance."),
  ],
};

/** Hours and closed days are not repeated here. */
export const SIGHT_FACTS: Record<string, Fact[]> = {
  "chamundeshwari-temple": [
    fact("Darshan times", "About 07:30 to 14:00, 15:30 to 18:00 and 19:30 to 21:00."),
    fact("Tickets", "General darshan is free. The special queue is ₹50."),
    fact("Getting up", "By car, or up about 1,000 steps. We ask that morning if private cars are allowed, because a ban has been planned."),
    fact("Clothes", "Modest, with shoulders and knees covered."),
    fact("Parking", "Paid car park near the top, then a short walk past the shops."),
  ],
  "mysore-palace": [
    ahead("Tickets", "About ₹100 each, and ₹50 for ages 10 to 18. Buying online saves a queue.", PALACE, "Buy palace tickets"),
    fact("Photos", "Allowed in the grounds. Rules inside change, so we follow the signs."),
    fact("Lights", "Sundays and public holidays, from about 19:00 to 20:00."),
    fact("Parking", "Paid car park near the visitors' gate."),
  ],
  "brindavan-gardens": [
    fact("Tickets", "About ₹100 for adults and ₹50 for ages 3 to 6."),
    fact("The car", "About ₹100 for parking and ₹100 for the bridge toll."),
    fact("Cameras", "About ₹100 for a camera. We use our phones."),
  ],
  "devaraja-market": [
    fact("Entry", "Free."),
    fact("Best time", "In the morning, when the flowers are fresh. Some stalls are shut on Sundays."),
    fact("Payment", "Most stalls take UPI, but we keep small notes."),
    fact("Parking", "None beside it. We walk over from the palace car park, or take an auto."),
  ],
  "lovedale-tea-estates": [
    fact("Entry", "Free from the road. The estates themselves are private."),
    fact("Sunrise", "About 06:40. The light is best for the next hour."),
    fact("Wear", "Jackets, caps and shoes that can get wet from the dew."),
  ],
  "doddabetta-peak": [
    fact("Tickets", "About ₹10 each. Parking and the telescope are separate. We carry cash."),
    fact("Getting there", "About 9 km from Ooty, on the Kotagiri road."),
    fact("Best time", "As soon as it opens, before the cloud and the queue of cars."),
  ],
  "tea-factory-and-chocolate-factory": [
    fact("Hours", "We found no official hours, so we check the map that morning."),
    fact("Tickets", "A small entry fee, paid at the door."),
    fact("Getting there", "On the Doddabetta road, so we do it on the way down from the peak."),
  ],
  "ooty-pine-forest": [
    fact("Tickets", "A small fee, paid in cash."),
    fact("Getting there", "On the road to Pykara, about 8 km from town."),
    fact("Parking", "Beside the road. We watch for traffic when we cross."),
    fact("Plastic", "None here. The ban covers the whole district."),
  ],
  "wenlock-downs": [
    fact("Tickets", "Free in places, with a small fee at the shooting point."),
    fact("Getting there", "On both sides of the Pykara road, about 10 km from town."),
    fact("Wear", "A windproof jacket and sunscreen."),
  ],
  "pykara-waterfalls": [
    fact("Tickets", "About ₹10 each. Parking is separate."),
    fact("The walk", "Some minutes downhill from the car park, and uphill on the way back."),
    fact("Getting there", "About 20 km from Ooty on the Gudalur road."),
  ],
  "pykara-lake": [
    fact("Boat prices", "Listings say about ₹1,300 for ten minutes in a speedboat, for the whole boat. We check the board at the counter."),
    fact("Waiting", "Up to an hour on a busy day, so we buy the tickets before we eat."),
    fact("Life jackets", "Worn by all of us, for the whole ride."),
    fact("Parking", "Paid car park at the boat house."),
  ],
  "commercial-road": [
    fact("Shops", "Most close by about 21:00."),
    fact("Chocolate", "Sold by weight. We ask the price for 100 g, not for the box."),
    fact("Bags", "No plastic bags in Ooty, so we bring a cloth one."),
  ],
  "nilgiri-mountain-railway": [
    ahead("Tickets", "We book on IRCTC from Udagamandalam (UAM) to Coonoor (ONR). Seats go weeks ahead. Some unreserved tickets are sold at the station.", "https://www.irctc.co.in", "IRCTC"),
    fact("Trains", "A few a day, with one leaving Ooty at about 14:00 and special trains until March. We check the times for our date."),
    fact("At the station", "30 minutes early, with the ID we booked with."),
    fact("The car", "One of us drives to Coonoor, about 20 km, and meets the train."),
  ],
  "botanical-garden": [
    fact("Hours", "Usually about 07:00 to 18:30."),
    fact("Tickets", "About ₹30 to ₹50 for adults, and about ₹50 for a camera."),
    fact("Parking", "Paid, and a short walk from the gate."),
  ],
  dhyanalinga: [
    fact("Entry", "Free."),
    fact("Phones and bags", "Handed in at the counter before the gate. We leave most things in the car."),
    fact("Clothes", "Shoulders and knees covered. No shoes."),
    fact("Silence", "No talking inside. The helpers tell us when we can go in and come out."),
  ],
  "coakers-walk": [
    fact("Tickets", "About ₹10 each, in cash."),
    fact("Getting there", "In town, near the bus stand, so we may be able to walk from our stay."),
    fact("Parking", "A few spaces at each end."),
    fact("Wear", "A jacket. It is open to the wind."),
  ],
  "pillar-rocks": [
    ahead("Tickets", "The forest ticket, bought online. It was about ₹30 each and ₹50 for the car, for all the forest places.", KODAI, "Forest department tickets"),
    fact("Getting there", "About 8 km from the lake. The Pine Forest and Guna Caves are on the same road."),
    fact("Monkeys", "They take food from hands. We eat in the car."),
  ],
  "kodaikanal-pine-forest": [
    ahead("Tickets", "On the same forest ticket as Pillar Rocks.", KODAI, "Forest department tickets"),
    fact("Parking", "Beside the road, and slow when buses are there."),
    fact("Plastic", "No bags or bottles in the forest."),
  ],
  "kodaikanal-lake": [
    fact("Entry", "Free. We only pay for boats and cycles."),
    fact("Boats", "Usually from about 09:00 to 17:30. We check the prices on the board."),
    fact("Cycles", "Hired by the hour. We agree on the price and the deposit first."),
    fact("Parking", "Paid, near the boat house."),
  ],
  "munnar-tea-gardens": [
    fact("Entry", "Free from the road. The estates are private, so we do not walk in without asking."),
    fact("Light", "The sun rises at about 06:45 and sets at about 18:20."),
    fact("On the way in", "The Gap Road between Bodimettu and Munnar has the widest views. We stop there only in daylight."),
  ],
  "mattupetty-dam": [
    fact("Boats", "Paid for by the boat. We look at the queue before buying."),
    fact("Photos", "Not on some parts of the dam. We follow the signs."),
    fact("Parking", "Beside the road, and tight after about 10:00."),
  ],
  "eravikulam-national-park": [
    ahead("Tickets", "Booked online for a time slot. Reported prices are ₹125 to ₹200 each.", "https://www.eravikulamnationalpark.in", "Book Eravikulam tickets"),
    fact("Getting in", "Our car stays at the gate, 13 km from Munnar. A park bus takes us up."),
    fact("Not allowed", "Food, plastic, music and leaving the path. We carry the ID we booked with."),
    fact("Closed season", "1 February to 1 April."),
  ],
  "tea-museum": [
    fact("Tickets", "About ₹75 for adults and ₹35 for children. A camera is about ₹20."),
    fact("Getting there", "About 2 km from town, at Nallathanni."),
  ],
  "top-station": [
    fact("The road", "32 km, and more than an hour each way past Mattupetty and Kundala."),
    fact("Entry", "A small fee at the viewpoint, in cash."),
    fact("Food and fuel", "Only tea stalls up there, so we fill up in Munnar."),
    fact("Elephants", "They cross this road. We do not drive it in the dark without asking at our stay."),
  ],
  "vazhachal-falls": [
    fact("Tickets", "The Athirappilly ticket usually covers it. Parking may be separate."),
    fact("Getting there", "About 5 km past Athirappilly on the same road."),
    fact("Turn back here", "The forest check post is next, and the road beyond has its own hours and limits."),
  ],
  "chinese-fishing-nets": [
    fact("Entry", "Free."),
    fact("Best time", "An hour before sunset. They are also worked in the early morning."),
    fact("Fish", "We can buy it at the stalls and have it cooked next door. We agree on the cooking price too."),
  ],
  "st-francis-church": [
    fact("Entry", "Free. There is a box for donations."),
    fact("Sundays", "Services in the morning, so we come later."),
    fact("Clothes", "Shoulders and knees covered."),
  ],
  "jew-town": [
    fact("Synagogue ticket", "A few rupees each, in cash."),
    fact("Clothes", "Shoulders and knees covered, and no shoes inside the synagogue."),
    fact("Photos", "Rules inside the synagogue change, so we ask."),
    fact("Shopping", "The first price is high. We bargain, and compare spices at two shops."),
  ],
  "dutch-palace": [
    fact("Tickets", "A few rupees each, in cash."),
    fact("Photos", "Not allowed near the murals."),
    fact("Getting there", "In Mattancherry, a minute's walk from Jew Town."),
  ],
  "kumbalangi-canals-by-canoe": [
    ahead("Booking", "Through our homestay, at least a day before."),
    fact("Price", "For the whole boat. We ask what it includes, such as the coir and crab farm stops."),
    fact("Bring", "Hats, water and repellent. Phones go in a dry bag."),
  ],
  "alappuzha-backwaters": [
    ahead("Booking", "We book a shikara for an hour and a half, and get the jetty's location on the map.", "https://alappuzha.nic.in/en/tourist-packages/", "Alappuzha district boat prices"),
    fact("Price", "About ₹400 to ₹1,000 an hour for the whole boat. More on weekends and holidays."),
    fact("Last boats", "They come in by sunset, at about 18:20."),
    fact("Touts", "People near the bus stand and the jetties offer boats. We go only with the one we booked."),
  ],
  "alappuzha-beach": [
    fact("Entry", "Free. Parking is paid."),
    fact("Best time", "After 16:30, when the sand has cooled."),
    fact("Swimming", "Not safe here."),
  ],
  "north-cliff": [
    fact("Getting there", "On foot from the helipad car park."),
    fact("Food", "Most cafés stay open late. We ask the price of fish by weight before they cook it."),
    fact("At night", "We carry a torch and walk on the shop side of the path."),
  ],
  "janardanaswamy-temple": [
    fact("Entry", "Free."),
    fact("Clothes", "Men go in without shirts, in a mundu if possible. Women wear a saree or a long skirt."),
    fact("Phones", "Not inside the temple."),
  ],
  "papanasam-beach": [
    fact("Entry", "Free."),
    fact("Swimming", "Only between the flags, with lifeguards on duty."),
    fact("Getting there", "By road from the temple, or down the steps from the cliff."),
  ],
  "kuthira-malika-palace": [
    fact("Tickets", "Paid at the gate. We carry cash."),
    fact("Call first", "+91 471 247 3952"),
    fact("Inside", "We go around with a guide and leave our shoes outside. Photos are not allowed in the rooms."),
    fact("With the temple", "We go right after darshan, still in temple clothes. Our phones may still be at the hotel."),
  ],
  "lighthouse-beach": [
    fact("Entry", "Free."),
    fact("Swimming", "Only between the flags. Lifeguards are usually there from morning to evening."),
    fact("Parking", "Paid, above the beach. The last part is a short walk down."),
  ],
  "kovalam-lighthouse": [
    fact("Tickets", "About ₹10 to ₹20 each, and about ₹20 for a camera."),
    fact("The climb", "Steep stairs, and narrow at the top. Anyone who would rather not can wait on the beach."),
  ],
  "vizhinjam-harbour": [
    fact("Entry", "Free around the fishing harbour. The new port is closed to visitors."),
    fact("Photos", "Not of the port or its gates. We ask the fishermen before we photograph them."),
    fact("Getting there", "About 3 km south of Lighthouse Beach."),
  ],
  "vivekananda-rock-memorial": [
    ahead("Ferry tickets", "We book now, because slots sell out. About ₹100 each, or ₹300 for the special queue.", FERRY, "Official ferry tickets"),
    fact("Slots", "Every 30 minutes from 08:00. The last one sold online is about 15:00."),
    fact("What to carry", "The ID we booked with. We get to the jetty 30 minutes early."),
    fact("On the rock", "Memorial entry is about ₹20 to ₹50 each, in cash."),
    fact("Phones", "Fine outside. No photos or talking in the meditation hall."),
    fact("If it is rough", "The boats stop, and we see it from the shore."),
  ],
  "thiruvalluvar-statue": [
    fact("Getting there", "On the same ferry as the rock, then over the glass bridge."),
    fact("Glass bridge", "77 metres long. Listings disagree on whether it costs extra, so we ask at the ferry counter."),
    fact("Shoes", "Off at the statue. The stone is hot after about 11:00, so we wear socks."),
  ],
  "bhagavathy-amman-temple": [
    fact("Entry", "Free. A special queue is sold on busy days."),
    fact("Clothes", "Men take off their shirts and wear a mundu or full trousers. Women wear a saree or a salwar."),
    fact("Phones", "Not allowed. We leave them in the car or the cloakroom."),
  ],
  "sunset-point": [
    fact("Entry", "Free. Parking is paid."),
    fact("Arrive by", "17:30. The car park fills before the sun goes down."),
    fact("The water", "Rocks and strong waves, so we do not swim."),
  ],
  "sunrise-view-point": [
    fact("Entry", "Free."),
    fact("Arrive by", "06:00, for a place at the front."),
    fact("Parking", "We walk from our stay if we can."),
  ],
  "gandhi-memorial": [
    fact("Entry", "Free."),
    fact("Shoes", "Left at the door, for a small tip."),
  ],
  "meenakshi-temple": [
    fact("Tickets", "General darshan is free. A special queue is about ₹50 for one shrine and ₹100 for both."),
    fact("Phones", "Left in the lockers at the gates."),
    fact("Clothes", "No shorts or sleeveless tops. Full trousers, a dhoti, a saree or a salwar."),
    fact("Parking", "No cars around the temple. We use a city car park and take an auto."),
  ],
};

for (const s of PLANS.flatMap((p) => p.stops)) if (s.kind !== "home" && !STOP_FACTS[s.id]) throw new Error(`Add facts for the stop "${s.id}" in src/data/facts.ts`);
for (const s of SIGHTS) if (!SIGHT_FACTS[s.id]) throw new Error(`Add facts for "${s.id}" in src/data/facts.ts`);
