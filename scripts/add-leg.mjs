// Adds or replaces one leg in src/data/route.json using OSRM and AWS elevation tiles.
// node scripts/add-leg.mjs <from> <to> "lon,lat;[via...;]lon,lat"
import fs from "node:fs";
import sharp from "sharp";
const [from, to, path] = process.argv.slice(2);
const FILE = "src/data/route.json";
const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${path}?overview=full&geometries=geojson`);
const r = (await res.json()).routes[0];
const Z = 10, N = 2 ** Z * 256, tiles = new Map();
async function elevation(lon, lat) {
  const rad = (lat * Math.PI) / 180;
  const x = ((lon + 180) / 360) * N, y = ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * N;
  const k = `${Math.floor(x / 256)}/${Math.floor(y / 256)}`;
  if (!tiles.has(k)) {
    const t = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${k}.png`);
    tiles.set(k, await sharp(Buffer.from(await t.arrayBuffer())).removeAlpha().raw().toBuffer());
  }
  const d = tiles.get(k), o = (Math.floor(y % 256) * 256 + Math.floor(x % 256)) * 3;
  return Math.max(0, Math.round(d[o] * 256 + d[o + 1] + d[o + 2] / 256 - 32768));
}
const K = Math.PI / 180;
const hav = (a, b) => 6371 * K * Math.hypot((a[0] - b[0]) * Math.cos(((a[1] + b[1]) / 2) * K), a[1] - b[1]);
const km = r.distance / 1000, step = Math.max(0.5, km / 260), pts = [], c = r.geometry.coordinates;
let acc = 0, last = -1e9;
for (let i = 0; i < c.length; i++) {
  if (i) acc += hav(c[i - 1], c[i]);
  if (acc - last >= step || i === c.length - 1) { pts.push([+c[i][0].toFixed(4), +c[i][1].toFixed(4), await elevation(c[i][0], c[i][1])]); last = acc; }
}
const all = JSON.parse(fs.readFileSync(FILE)).filter((l) => l.from !== from || l.to !== to);
all.push({ from, to, km: Math.round(km), h: +(r.duration / 3600).toFixed(2), pts });
fs.writeFileSync(FILE, JSON.stringify(all));
console.log(from, to, Math.round(km), "km", (r.duration / 3600).toFixed(2), "h", pts.length, "max", Math.max(...pts.map((p) => p[2])));
