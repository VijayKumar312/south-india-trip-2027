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

## Expenses

Expenses are kept in Neon Postgres, so everyone on the trip sees the same list. The table is created the first time the server needs it.

| Variable | What it is |
|---|---|
| `DATABASE_URL` | Added by the Neon integration on Vercel. For local work, run `npx vercel env pull .env.local`. |
| `TRIP_PASSCODE` | The passcode for seeing and adding expenses. Without it, expenses are off on the deployed site and open in `next dev`. |

Entries made without a signal wait on the phone and upload later. Deleted expenses stay in the table with `deleted_at` set.
