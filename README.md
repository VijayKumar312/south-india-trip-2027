# South India by road, 2027

An interactive plan for a drive from Wanaparthy to Kanyakumari and home. Scroll to drive the route over a satellite map, then set nights, costs and the pre-trip checklist.

```bash
npm install
npm run dev     # http://localhost:3000
npm run build && npm start
```

## Where to change things

- `src/data/plans.ts`: the plans in the header dropdown. Add one to `PLANS` and it appears there
- `src/data/stops.ts`: every stop, its text, suggested nights and camera view
- `src/data/photos.json`: photos and their credits (keep the credits, the licences need them)
- `src/lib/trip.ts`: default budget and the 20% drive-time margin
- `src/data/route.json`: road geometry, one leg per pair of places. Add a missing one with `scripts/add-leg.mjs`
- `public/map/`: `base.webp` and `strip.webp` are shaded satellite pictures, rebuilt with `scripts/bake-map.mjs`. `car.webp` is the car from 48 directions, rendered from the 3D model in commit `f7684ee`.
- `src/lib/car.ts`: the car

## Shared choices, phone layout and offline use

- The group's plan, nights, start date, checklist, estimates and distances are rows in `trip_settings`, one per choice. `src/data/settings.ts` lists the keys, and `src/lib/sync.ts` keeps them and the expenses in step.
- Every visit opens on the group's plan. Looking at another plan stays on that screen until someone chooses to follow it.
- Up to 760px wide, each section is its own tab (`src/components/AppShell.tsx`). Wider screens show one long page.
- `src/app/manifest.ts` makes the site installable. `public/sw.js` keeps the page, map and photos for use without a signal. It runs only in a production build. Raise `CACHE` in it to drop old copies.

## Expenses

Expenses are kept in Neon Postgres, so everyone on the trip sees the same list. The table is created the first time the server needs it.

| Variable | What it is |
|---|---|
| `DATABASE_URL` | Added by the Neon integration on Vercel. For local work, run `npx vercel env pull .env.local`. |
| `TRIP_PASSCODE` | The passcode for seeing and adding expenses. Without it, expenses are off on the deployed site and open in `next dev`. |
| `ADMIN_PASSCODE` | The passcode for `/admin`. It must differ from the trip passcode. Without it, the admin page is off on the deployed site. |

Entries made without a signal wait on the phone and upload later. Deleted expenses stay in the table with `deleted_at` set.

`expense_log` has a row for every expense added, changed or deleted, with the device it came from. Devices describe themselves, so this helps to spot mix-ups but proves nothing.

Shared notes are in `trip_notes`. They are saved and sent the same way as expenses, so they also work without a signal.

## Admin page

`/places` shows a card for each stop in the plan on screen, with search, filters and sorting, and `/places/ooty` shows everything we want to see at one of them. Each of those has a page too, like `/places/ooty/doddabetta-peak`, written in `src/data/sights.ts`. Tickets, gates, permits, parking, clothes and phone rules for both are in `src/data/facts.ts`. What to eat at each stop in Plan 1 is in `src/data/food.ts`. Days, times and notes come from the plan. The list itself is `SIGHTS` in `src/data/places.ts`, and the build stops if a plan's timetable has a place that is not in it.

`/admin` manages the lists under "Paid by", "For" and "Paid with", says whose phone is whose, and shows the expense history with a way to restore deleted expenses. Renaming someone also renames them on their expenses. Removing someone hides the name, and their expenses stay in the totals. It also has a to-do list that only admins see, and all the notes. A note made there is private unless we untick that. Private notes are in their own table, `notes`, which the trip page never reads, and changing a note between private and shared moves it.
