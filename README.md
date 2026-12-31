# South India by road, 2027

An interactive plan for a drive from Wanaparthy to Kanyakumari and home. Scroll to drive the route over a 3D terrain map, then set nights, costs and the pre-trip checklist.

```bash
npm install
npm run dev     # http://localhost:3000
npm run build && npm start
```

## Where to change things

- `src/data/stops.ts`: every stop, its text, suggested nights and camera view
- `src/data/photos.json`: photos and their credits (keep the credits, the licences need them)
- `src/lib/trip.ts`: default budget and the 20% drive-time margin
- `src/data/route.json`, `public/terrain/`: baked road geometry and elevation. `scripts/bake-terrain.mjs` rebuilds the terrain

If you add or reorder stops, `route.json` must have one leg between each pair of neighbours.
